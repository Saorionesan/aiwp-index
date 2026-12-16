# 用 IDE 和 Network 跟完一条消息

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

目标是能解释一个看似矛盾的现象。新会话的第一个气泡已经出现，地址仍然是 /new，Network 里也可能还没有 runs/stream。下面用 u-demo、th-demo、run-1 和 local-human-h1 表示同一轮里的不同对象。工具数据、时间和响应均为虚构，未对真实服务发请求。

## 先准备两个调试窗口

- 在 IDE 打开 frontend，使用支持 TSX 与 Source Map 的浏览器调试。想调 SSR，另附加到执行 Next 的 Node 进程。浏览器断点看不到 [`server.ts · getServerSideUser`](../../../../frontend/src/core/auth/server.ts#L22) 的服务端请求。
- 从仓库根的本地统一入口进入 `/workspace/chats/new`。先打开 Network 并保留导航前记录。依次筛选 threads、models、model-settings、runs/stream、messages/page。检查请求路径、状态与 ID，避免复制真实 Cookie、凭据或业务数据。
- 使用隔离环境和本地模型，或只读 [`optimistic-upload.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/optimistic-upload.dom.test.tsx)、[`active-run-rejoin.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/active-run-rejoin.dom.test.tsx) 中的替身。下例输入“请列出工作区文件”，无文件和项目，选择一个当前可用的模型。

```mermaid
sequenceDiagram
 participant U as 输入框
 participant P as ChatPage
 participant H as useThreadStream
 participant S as SDK 与兼容层
 participant G as Gateway
 participant M as MessageList
 U->>P: message 与 submitOptions
 P->>H: sendMessage
 H-->>M: 乐观输入
 H->>G: 复核模型和线程设置
 H->>S: submit
 S->>G: 按需创建线程并发起流
 G-->>S: Content-Location
 S-->>H: onCreated
 H-->>P: onStart 并规范地址
 loop 增量到达
 G-->>S: 消息 更新 自定义事件
 S-->>H: 片段与回调
 H-->>M: 合并后的消息与状态
 end
 H-->>P: 完成时处理已读和提示
```

图中发送前准备可能包含额外请求。没有选择知识库、数据源或附件时，相应步骤可以直接跳过。响应头和第一条模型消息通常不在同一时刻出现。

## 十个断点

|停靠点|观察什么|为何去下一处|
|---|---|---|
|1　[`use-thread-chat.ts · useThreadChat`](../../../../frontend/src/components/workspace/chats/use-thread-chat.ts#L32)|threadIdFromPath 为 new，newThreadIdRef 持有新 UUID，简称 th-demo|比较显示身份和 SDK 身份|
|2　[`输入框`](../../../../frontend/src/components/workspace/input-box.tsx#L1779)|message.text、files、submissionRef 及是否被未完成提及阻止|按回调属性定位父组件|
|3　[`页面提交`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L431)|knowledge.snapshot、projectParam、submissionEpochRef、发送选项|若项目预建失败，后续不会触发|
|4　[`发送`](../../../../frontend/src/core/threads/hooks.ts#L2896)|sendInFlightRef、humanMessageId、localTurnAnchorRef，乐观行 ID 同样为 local-human-h1|在 React 面板确认气泡，暂时不要以此判断网络成功|
|5　[`模型复核`](../../../../frontend/src/core/threads/hooks.ts#L2827)|模型列表含所选 name，缓存是否已有线程设置|进入 [`thread-settings.ts · prepareModelRun`](../../../../frontend/src/core/model-connections/thread-settings.ts#L45) 看 GET 与是否需要 PUT|
|6　[`SDK 前`](../../../../frontend/src/core/threads/hooks.ts#L3132)|messages、threadId、context、signal 的来源。分析预检若未通过应停在这里之前|进入客户端包装与 Network|
|7　[`流包装`](../../../../frontend/src/core/api/api-client.ts#L486)|对照 payload 和 sanitizedPayload，查看 onDisconnect 与 streamMode。实际请求不再有 streamResumable|响应头回调会提前拿到运行 ID|
|8　[`创建回调`](../../../../frontend/src/core/threads/hooks.ts#L2229)|meta.thread_id 与 meta.run_id。[`onStart`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L322) 通过 replaceState 更新 URL|确认后不会因 SDK ID 从空变为 th-demo 清掉输入顺序|
|9　[`更新`](../../../../frontend/src/core/threads/hooks.ts#L2301) 和 [`自定义事件`](../../../../frontend/src/core/threads/hooks.ts#L2348)|updates、事件 type、当前显示线程。消息由 SDK 管理|在 [`message-order.ts · mergeMessages`](../../../../frontend/src/core/threads/message-order.ts#L211) 比较历史、流、乐观三份输入|
|10　[`message-list.tsx · MessageList`](../../../../frontend/src/components/workspace/messages/message-list.tsx#L385) 和 [`完成回调`](../../../../frontend/src/core/threads/hooks.ts#L2512)|groupedMessages、最后一条可见消息、run_id、终态查询和已读|刷新页面，核对同一消息能否从服务端恢复|

## 对照两份快照

以下省略其他配置，结构来自 [`threads/hooks.ts · buildThreadSubmitMessages`](../../../../frontend/src/core/threads/hooks.ts#L260) 和 [`threads/hooks.ts · buildRunContext`](../../../../frontend/src/core/threads/hooks.ts#L306)。SDK 的请求使用 snake_case 字段。

```json
{
  "assistant_id":"lead_agent",
  "input":{"messages":[{"type":"human","id":"local-human-h1","content":[{"type":"text","text":"请列出工作区文件"}],"additional_kwargs":{}}]},
  "context":{"thread_id":"th-demo","mode":"auto","is_plan_mode":true,"subagent_enabled":false},
  "stream_mode":["messages-tuple","updates","custom"],
  "on_disconnect":"continue"
}
```

网络示意，浏览器请求 `POST /api/langgraph/threads/th-demo/runs/stream`。响应可在 EventStream 中看到以下格式，实际会有更多帧。

```text
event: metadata
data: {"run_id":"run-1","thread_id":"th-demo"}
id: 1797408000000-0

event: updates
data: {"agent":{"title":"工作区文件"}}
id: 1797408000000-1

event: end
data: null

```

若正式人类消息变成 local-human-h1__user，[`message-order.ts · messageIdentity`](../../../../frontend/src/core/threads/message-order.ts#L41) 仍应得到与原输入相同的身份。若出现两条，先排查是否来自两次提交，随后看 anchor、临时历史与分组。

## 三个故障演练

1. **刷新时有活动 Run**。同标签页查 lg:stream:th-demo。若新标签页没有指针，观察 useThreadRuns 是否选择最新活动记录和 joinStream。[`active-run-rejoin.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/active-run-rejoin.dom.test.tsx) 对“有匹配指针不重复 join”和延迟旧响应都有用例。
2. **重放窗口缺失**。查 [`gap 分支`](../../../../frontend/src/core/api/api-client.ts#L360)。先验证 run_id，再观察 threads.getState、重建的 values 和带 Last-Event-ID 的 GET。若窗口在模型首帧前就缺失，检查重建输入的条件。借助 [`api-client.test.ts`](../../../../frontend/tests/unit/core/api/api-client.test.ts) 的模拟流验证，不必真的断开网络。
3. **点停止时已经结束**。确认 [`api-client.ts · isRunNotCancellableError`](../../../../frontend/src/core/api/api-client.ts#L280) 是否识别为终态冲突，查看旧重连键是否与当前 Run 匹配。其他 Worker 上的冲突不能当成已成功取消。最后以 [`thread_runs.py · get_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1246) 的状态为准。

学完后应能指出“第一条消息在哪里生成”“哪个响应能确定 run_id”“为什么页面恢复时另发 GET”。需要深入时返回 [运行流](../core/stream.md) 和 [历史合并](../core/messages.md)。
