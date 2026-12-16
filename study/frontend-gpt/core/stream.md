# 一条消息的发送、接纳、消费与恢复

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

先在 [`chat-page.tsx · ChatPage`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L109) 找到传给 useThreadStream 的两个 ID。当路由是 new，真正交给 SDK 的 threadId 可以为空，displayThreadId 已经是客户端生成的目标 ID。把两者混用，可能在第一轮切换 URL 时清空正在展示的问题。

## 三个触发点

|阶段|源码和输入|结果与下一步|
|---|---|---|
|路由选择|[`use-thread-chat.ts · useThreadChat`](../../../../frontend/src/components/workspace/chats/use-thread-chat.ts#L32) 读取 useParams、pathname 和项目范围，new 分配 uuid|显示身份已经存在。浏览器原生改写路径后 useParams 可能暂留 new，注意同步保护|
|输入提交|[`InputBox.handleSubmit`](../../../../frontend/src/components/workspace/input-box.tsx#L1779) 检查流状态、压缩、提及和输入，准备 PromptInputMessage、引用、附件与 onSent|普通提问交给页面，斜杠命令和目标设置有独立分支|
|页面准备|[`ChatPage.handleSubmit`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L431) 先判断 trialBlock、knowledge.guard，捕获知识快照和版本，await ensureProjectThread 后再核验|携带 additionalKwargs、assertCurrent、waitForRunAdmission 等交给 sendMessage。旧提交失效时不应污染当前页|

## sendMessage 内的实际顺序

1. [`发送入口`](../../../../frontend/src/core/threads/hooks.ts#L2896) 用 sendInFlightRef 防重复。创建 local-human- 开头的消息 ID，记录提交前的身份集合、最大序号、原有历史和本轮锚点。乐观消息和正式提交共用人类消息 ID。用户立刻能看到输入，服务端尚未证明运行存在。
2. 如果有附件，把 UI 文件转为 File，检查失败项并查本次线程的 uploadCacheRef。未命中项交 [`uploads/api.ts · uploadFiles`](../../../../frontend/src/core/uploads/api.ts#L126)。成功后使用响应路径更新文件状态，失败走统一 catch。不要用本地 File.name 推断最终存储名。
3. [`ensureModelSettings`](../../../../frontend/src/core/threads/hooks.ts#L2827) 对真实有用户的运行重新载入模型。用户指定模型不可用时中止，线程设置缓存缺失时可先 createThread，再调用 prepareModelRun。revision_conflict 会使对应设置缓存失效。
4. 只有注入了 dataAnalysis.prepareRun 才尝试 [`prepare-run.ts · prepareDataAnalysisRun`](../../../../frontend/src/core/data-agent/prepare-run.ts#L112)。顺序在模型设置之后、onSent 和 submit 之前。失败时不应把尚未派发的文本清掉。
5. 再做 assertCurrent。普通路径此时可调 onSent 清除本次一次性状态。需要等知识范围被接纳的路径建立 pendingKnowledge，[`onCreated`](../../../../frontend/src/core/threads/hooks.ts#L2229) 才结算。SDK submit 的 Promise 可以早于真实 HTTP 接纳返回。
6. [`threads/hooks.ts · buildThreadSubmitMessages`](../../../../frontend/src/core/threads/hooks.ts#L260) 生成 messages，[`threads/hooks.ts · buildRunContext`](../../../../frontend/src/core/threads/hooks.ts#L306) 组装 context，再叠加本轮分析上下文。[`SDK 提交`](../../../../frontend/src/core/threads/hooks.ts#L3132) 还传 threadId、递归限制和重连选项。SDK 按 [`stream-mode.ts · forceChatRunStreamOptions`](../../../../frontend/src/core/api/stream-mode.ts#L88) 的实际结果发出请求。

```mermaid
flowchart TD
  D[本地输入] --> C[范围和项目检查]
  C --> O[乐观人类消息]
  O --> U[上传和模型准备]
  U --> A[可选分析预检]
  A --> Q{等待知识准入吗}
  Q -->|否| S[先调用 onSent]
  S --> P[SDK submit]
  Q -->|是| P
  P --> R[onCreated 获得运行标识]
  R --> H[更新 URL 和列表]
  R --> K[结算待确认输入]
  U -->|失败| X[移除乐观占位并保留重试条件]
  A -->|失败| X
```

分支描述普通发送的关键时刻。onSend 控制欢迎状态，onSent 处理本次输入，onStart 关联运行和页面，onFinish 才是 SDK 完成回调。四者不可互换。

## 为什么删除了 streamResumable，页面关闭后仍会执行

这里按 [`仓库锁定的 SDK 1.6.0`](../../../../frontend/pnpm-lock.yaml#L52) 与本机安装包核对。可在 frontend/node_modules/@langchain/langgraph-sdk/dist 下打开对应文件。三次转换的次序很重要。

1. [`提交点`](../../../../frontend/src/core/threads/hooks.ts#L3132) 传 streamResumable=true。如果 SDK 还没有 usableThreadId，react/stream.lgp.js 的 submit 会先调用 client.threads.create，使用传入的目标 ID。项目预建和模型准备也可能提前创建同一个 ID，所以抓到多个线程相关请求不要直接判断出现了多个会话。
2. 进入 client.runs.stream 前，SDK 先根据 streamResumable 计算 onDisconnect。对于这里没有额外覆盖的提交，得到 continue。[`stream-mode.ts · sanitizeRunStreamOptions`](../../../../frontend/src/core/api/stream-mode.ts#L41) 随后删除不被 Gateway 接受的 streamResumable，但保留已经计算好的 onDisconnect。client.js 中 RunsClient.stream 再把它写成 on_disconnect。
3. SDK 从初始响应解析 Run 元信息，触发 onRunCreated，再写重连指针并调用 onCreated。服务端 [`run_models.py · RunCreateRequest`](../../../../backend/app/gateway/run_models.py#L29) 在字段缺失时的默认值是 cancel。读 UI 行为应核对最终请求体，不能仅根据后端默认值作结论。

[`threads/hooks.ts · buildRunContext`](../../../../frontend/src/core/threads/hooks.ts#L306) 另有三条重要限制。第一，data_analysis 从 settings 和 extraContext 中被剔除，由分析预检在之后补入。第二，显式会话引用通过 conversation_references 传递。第三，该构造器设置 is_plan_mode=true，subagent_enabled 取决于规范化模式是否为 collaborative。这只能说明前端提出什么运行设置，最终是否允许使用具体工具由服务端决定。

## 两条更新通路

[`useStream 配置`](../../../../frontend/src/core/threads/hooks.ts#L2216) 使用 reconnectOnMount、fetchStateHistory.limit=1 和 throttle=true。前者针对已有流，最后一项由 SDK 合并短时间内的更新。[`threads/hooks.ts · useCoalescedStreamMessages`](../../../../frontend/src/core/threads/hooks.ts#L1633) 在展示端还会合并渲染。不要把二者混作一个固定的网络限速。

|回调|读取与副作用|
|---|---|
|[`onCreated`](../../../../frontend/src/core/threads/hooks.ts#L2229)|记录 run_id，取消并失效旧线程读取，标记分析运行已创建，结算知识准入，标记运行中并更新两种线程列表。页面 onStart 用 history.replaceState 替换 new 路径|
|[`onMetadataEvent`](../../../../frontend/src/core/threads/hooks.ts#L2284)|选择当前线程并取消、失效相应快照查询。与创建响应头的 onCreated 来源不同|
|[`onUpdateEvent`](../../../../frontend/src/core/threads/hooks.ts#L2301)|识别需要渲染的状态，调用 [`stream-state.ts · reduceThreadStateUpdates`](../../../../frontend/src/core/threads/stream-state.ts#L103)。摘要与标题另有处理。消息片段合并交给 SDK|
|[`onCustomEvent`](../../../../frontend/src/core/threads/hooks.ts#L2348)|browser_handoff、business_operation、stream_replay_gap、task_running、llm_retry 等分别处理。先检查事件结构与当前线程，再更新卡片或恢复信息|
|[`onError`](../../../../frontend/src/core/threads/hooks.ts#L2460)|区分知识拒绝、尚未创建的分析提交、恢复失败等，按线程回收临时状态并失效缓存|
|[`onFinish`](../../../../frontend/src/core/threads/hooks.ts#L2512)|复查完成线程、更新列表、模型与业务缓存。页面 onFinish 标记已读，并视窗口焦点和设置决定是否提示|

## 断线、重连、主动停止

- 同一标签页可有 `lg:stream:{threadId}` 指针。[`threads/hooks.ts · readReconnectRun`](../../../../frontend/src/core/threads/hooks.ts#L397) 和 SDK 自动重连协作。新标签页没有指针时，通过 [`threads/hooks.ts · useThreadRuns`](../../../../frontend/src/core/threads/hooks.ts#L3847) 查活跃 Run。[`主动续接`](../../../../frontend/src/core/threads/hooks.ts#L2589) 避免与同一指针重复接入。该路径的重试延迟为 1、2 秒，最多三次尝试。
- [`缺口恢复`](../../../../frontend/src/core/api/api-client.ts#L337) 同时包装初始流和 join。发现 gap 时核对 run_id，清理指针，发 stream_replay_gap 自定义控制事件，再读 client.threads.getState。必要时 [`api-client.ts · loadReconnectInputSnapshot`](../../../../frontend/src/core/api/api-client.ts#L119) 从 Run 输入补回尚未反映在检查点的用户消息，产出 values，再从最新保留 ID 续接。该循环另有 MAX_STREAM_GAP_RECOVERIES=5。
- [`threads/hooks.ts · stopThreadAndInvalidateCaches`](../../../../frontend/src/core/threads/hooks.ts#L1873) 负责停止与缓存刷新，另有延时复查。[`SDK 取消包装`](../../../../frontend/src/core/api/api-client.ts#L524) 处理不可再取消的运行。后台到底是否停止要看 [`thread_runs.py · cancel_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1258) 与原 Run 终态。页面切走、SSE 中断和显式停止是三件事。
- 重生成和编辑重生成调用 [`准备端点`](../../../../backend/app/gateway/routers/thread_runs.py#L940) 这一组接口，先拿目标输入与 checkpoint，再提交准备好的输入。勿直接修改历史数组冒充重跑。

继续读 [消息合并](messages.md)、[IDE 断点](../walkthroughs/chat.md)。定向用例有 [`active-run-rejoin.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/active-run-rejoin.dom.test.tsx)、[`native-reconnect-recovery.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/native-reconnect-recovery.dom.test.tsx)、[`local-turn-order.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/local-turn-order.dom.test.tsx)、[`data-analysis-gate.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/data-analysis-gate.dom.test.tsx)。
