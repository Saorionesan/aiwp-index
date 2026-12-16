# 聊天中的工单查询、转派和刷新恢复

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

假设企业系统配置了员工本人可用的工单查询和单记录转派。以 u-demo、th-demo、工单 T-17 为例。工单、字段和同事均为虚构。前端渲染通用业务投影，工单合同必须由实际连接提供。

## 第一轮，查我负责的未关闭工单

```mermaid
sequenceDiagram
 participant U as 员工
 participant C as ChatPage
 participant G as Gateway
 participant R as 读取卡片
 U->>C: 查未关闭工单
 C->>G: 创建运行
 G-->>C: 工具消息与 business_read 定位
 C->>R: execution_id
 R->>G: 取执行详情
 G-->>R: 预览与完整性
```

箭头概括页面能观察到的调用，源系统网络请求由后台发起。浏览器通常不应直接持有工单系统凭据。

|步骤|关键证据|
|---|---|
|1|[`business-activity-page.tsx`](../../../../frontend/src/components/workspace/business-center/business-activity-page.tsx) 中先确认当前用户能看到相应能力。管理者可从 [`grants-view.tsx`](../../../../frontend/src/components/workspace/business-center/grants-view.tsx) 核对授权。当前操作主体必须与界面一致|
|2|run-2 经 [`threads/hooks.ts · useThreadStream`](../../../../frontend/src/core/threads/hooks.ts#L1947) 发往 Gateway。业务工具发现和输入校验发生在 [`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517)。如果没有调用记录，只能证明模型有回复|
|3|假设消息定位字段包含 kind=business_read 和 execution_id=exec-17。[`tool-artifact.ts · businessArtifactOf`](../../../../frontend/src/core/business-center/tool-artifact.ts#L21) 区分定位类型，[`utils.ts · getMessageGroups`](../../../../frontend/src/core/messages/utils.ts#L137) 决定展示方式|
|4|[`business-cards.tsx · BusinessReadCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L237) → [`business-center/hooks.ts · useBusinessExecution`](../../../../frontend/src/core/business-center/hooks.ts#L829)，`GET /api/aiwp/v1/business/executions/exec-17` 返回预览。示意一行 T-17，检查 completeness 与可用导出后再解释条数|

若连接提示授权，检查 BusinessConnectionCard 和当前授权状态。没有可用版本、凭据缺失和结果为空是三种不同情况。验证 [`tool-artifact.test.ts`](../../../../frontend/tests/unit/core/business-center/tool-artifact.test.ts)、[`response-contract.test.ts`](../../../../frontend/tests/unit/core/business-center/response-contract.test.ts)。

## 第二轮，把刚才那张转给小王

前提是工单唯一、人员稳定 ID 可以确定、写能力可用。若同名有歧义，先明确目标。本文只在测试替身中读 UI 决定，未触发业务写入。

```mermaid
sequenceDiagram
 participant H as 消息流
 participant C as 确认卡
 participant G as Gateway
 participant U as 员工
 H-->>C: business_operation
 C->>G: 读取 operation 详情
 G-->>C: thread_id run_id revision allowed_actions
 C-->>U: 展示冻结变更
 alt 用户取消
  U->>C: cancel
  C->>G: 提交取消决定
 else 用户同意
  U->>C: confirm
  C->>G: 提交线程决定
  G-->>C: 当前操作投影
  C->>G: 刷新状态和证据
 end
```

两条分支共用决定接口。图中省略后台排队与外部核验，操作投影还可能停在进行中。

|步骤|关键证据|
|---|---|
|1|run-3 的事件示意为 `{"type":"business_operation","artifact":{"schema_version":2,"kind":"business_operation","operation_id":"op-17"}}`。[`自定义事件`](../../../../frontend/src/core/threads/hooks.ts#L2384) 检查当前线程和用户|
|2|刷新会丢失临时事件。[`线程中断读取`](../../../../frontend/src/core/business-center/api.ts#L1035) 用 state.interrupts 恢复定位，再按 op-17 重取详情|
|3|[`business-cards.tsx · BusinessOperationCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 检查 threadMismatch、schemaVersion、run_id 与 allowed_actions。确认对象若不属于 th-demo，应只显示不匹配，不能露出完整内容|
|4|假设投影修订为 4，[`business-center/hooks.ts · useOperationDecision`](../../../../frontend/src/core/business-center/hooks.ts#L1004) 到 [`决定接口`](../../../../frontend/src/core/business-center/api.ts#L1181)。`POST /api/aiwp/v1/business/threads/th-demo/operations/op-17/confirm` 的关键正文为 `{"run_id":"run-3","revision":4}`。取消改末段为 cancel。请求还需当前会话与匹配的预期用户|
|5|等待期间禁止重复提交。响应丢失先重查详情，旧修订和相反决定交 [`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 复验。不要把相同工单再提交为新写操作|
|6|[`status.ts · OPERATION_STATUS`](../../../../frontend/src/core/business-center/status.ts#L46) 中 pending_verification 仍需后续检查，outcome_unknown 在该状态映射中已标 terminal。停止常规轮询仍不等于外部结果已知。后续查 allowed_actions、回执和审计|

对照 [`business-operation-card.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/business-operation-card.dom.test.tsx)、[`approval-api.test.ts`](../../../../frontend/tests/unit/core/business-center/approval-api.test.ts)。审批与员工确认是不同动作。前端点击成功、Agent 回复、源系统状态已改变分别检查。
