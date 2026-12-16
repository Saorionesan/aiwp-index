# 销售库分析、查询卡和证据明细

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

与上传表使用相同的地区与金额，但本次数据来自授权的数据库。假定 u-demo 使用普通聊天，平台已准备分析上下文，线程 th-demo 已有绑定且可访问。只演示请求和 UI 状态，不向真实库执行 SQL。

```mermaid
sequenceDiagram
 participant U as 选择器
 participant C as ChatPage
 participant P as prepareDataAnalysisRun
 participant G as Gateway
 participant O as 查询观察器
 participant V as 卡片和证据
 U-->>C: 当前选择与修订
 C->>P: 提交前快照
 P->>G: 读能力和线程绑定
 P-->>C: expected_binding_revision
 C->>G: 创建运行
 G-->>C: run_id 和工具定位
 O->>G: 按线程与运行读查询列表
 G-->>O: state 与 publication_state
 O-->>V: 已匹配的查询投影
 V->>G: 按需要读详情或导出
```

箭头中执行 SQL 的主体在 Gateway 后方。浏览器主动执行 SQL 的数据源工作台，见 [工作台](../modules/sources.md)。在本例里卡片观察器只发读取请求。

## 先把三个 ID 对齐

|断点|示意输入与判断|
|---|---|
|[`thread-analysis.ts · useThreadAnalysis`](../../../../frontend/src/core/data-agent/thread-analysis.ts#L68)|当前用户和 threadId 与页面一致。记录有效绑定、draft.dirty 与 scene。context_id 简写 ctx-sales|
|[`prepare-run.ts · prepareDataAnalysisRun`](../../../../frontend/src/core/data-agent/prepare-run.ts#L112)|模型设置通过后读取 `GET /api/threads/th-demo/data-sources`。示意 revision=3、analysis_requested=true。若切换了用户或库，检查 isStale|
|[`threads/hooks.ts · buildRunContext`](../../../../frontend/src/core/threads/hooks.ts#L306)|从普通设置中剔除 data_analysis，预检返回后再合入 `{"data_analysis":{"expected_binding_revision":3}}`。不能在输入框自行写入权限|
|[`onStart`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L324) 与 [`observer-context.tsx · DataQueryObserverProvider`](../../../../frontend/src/core/data-agent/observer-context.tsx#L27)|取得真实 Run 的别名 run-6，传播给 observer。检查 enabled 和 discover。旧卡片仍可能只注册历史 ID|
|[`observer.ts · DataQueryObserver`](../../../../frontend/src/core/data-agent/observer.ts#L64) → [`query-projection.ts · matchToolCallToQuery`](../../../../frontend/src/core/data-agent/query-projection.ts#L67)|`GET /api/threads/th-demo/data-queries`，假设 Q6 的 run_id=run-6，tool_call_id=call-6。与当前模型工具消息对齐，冲突时显示 unconfirmed|
|[`query-projection.ts · needsPolling`](../../../../frontend/src/core/data-agent/query-projection.ts#L32)|第一份结果 state=succeeded、publication_state=pending，仍轮询。再看结果发布是否结束与 result_state，不能只看 SQL 状态|
|[`evidence-strip.ts · deriveDataEvidenceStrip`](../../../../frontend/src/core/data-agent/evidence-strip.ts#L481)|确认 Q6 是否出现在本次结论所采用的证据中。检查指标、关联和截断提示。完整数据合计应为 200|
|[`exports.ts · downloadDataQueryExport`](../../../../frontend/src/core/data-agent/exports.ts#L183)|导出时核对 viewerId、queryId、format、响应类型。身份头不能为空，不能把错误 JSON 下载成 xlsx|

## 新线程和编辑重跑的分歧

新线程有选择时，GET 明确返回 revision=0 才能进入初始 PUT。已存在的远端绑定不能按初始草稿无条件覆盖。replay 只复核当前绑定。若有人在另一个页面改了范围，先拿最新状态，再让用户确认需要的分析对象。

## 如何验证

打开 [`prepare-run.test.ts`](../../../../frontend/tests/unit/core/data-agent/prepare-run.test.ts)、[`observer.test.ts`](../../../../frontend/tests/unit/core/data-agent/observer.test.ts) 和 [`v2-evidence-strip.test.ts`](../../../../frontend/tests/unit/core/data-agent/v2-evidence-strip.test.ts)。分别选无分析意图、草稿冲突、晚到的旧线程响应、同名工具调用和提交依据不一致等情况检查。需要真实浏览器时另查 [`data-agent.spec.ts`](../../../../frontend/tests/e2e/data-agent.spec.ts) 的数据来源与测试替身。
