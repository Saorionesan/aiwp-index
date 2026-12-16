# 业务系统管理、员工活动与聊天确认

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

管理员发布了查询工具，员工能在活动页看见一次读取，随后聊天出现一张转派确认卡。要追清这个过程，需要同时保留系统、连接、工具、版本、执行和写操作六种标识。不要把 HTTP 接口定义的 operation_id 与一次待确认变更的 operation_id 都拿到同一个详情端点。

## 哪个页面在控制可用性

[`business-systems/layout.tsx`](../../../../frontend/src/app/workspace/admin/business-systems/layout.tsx) 进入 [`business-systems-layout.tsx`](../../../../frontend/src/components/workspace/business-center/business-systems-layout.tsx)。[`business-center/hooks.ts · useBusinessGate`](../../../../frontend/src/core/business-center/hooks.ts#L166) 从 meta 读取 status。ready 后还要分别判断 can_manage、can_approve、read_available、write_available、reports_available、契约版本、连接器功能和运行环境。编辑者能访问工作台，员工的 [`business-activity-page.tsx`](../../../../frontend/src/components/workspace/business-center/business-activity-page.tsx) 则按可见资源读执行和报表。

[`routes.ts`](../../../../frontend/src/core/business-center/routes.ts) 区分模块路径与系统内子路由。系统根重定向至 overview，旧 capabilities 路由转到 tools。[`business-systems-board.tsx`](../../../../frontend/src/components/workspace/business-center/business-systems-board.tsx)、[`system-overview-view.tsx`](../../../../frontend/src/components/workspace/business-center/system-overview-view.tsx) 和 [`business-systems-shell.tsx`](../../../../frontend/src/components/workspace/business-center/business-systems-shell.tsx) 分别从入口、单一系统和导航容器观察。看不到某个标签时先判断是否发生了路由跳转。

## 管理者如何让一项能力可用

|用户动作|首个组件与数据层|要核对的变化|
|---|---|---|
|建立系统与连接|[`system-dialog.tsx`](../../../../frontend/src/components/workspace/business-center/system-dialog.tsx)、[`connections-view.tsx`](../../../../frontend/src/components/workspace/business-center/connections-view.tsx) → [`business-center/api.ts · businessCenterApi`](../../../../frontend/src/core/business-center/api.ts#L389)|分清 system_id、connection_id 与 config_version，连接健康状态独立于发布状态|
|录入 HTTP 或导入 OpenAPI|[`http-operations-view.tsx`](../../../../frontend/src/components/workspace/business-center/http-operations-view.tsx)、[`apifox-operation-studio.tsx`](../../../../frontend/src/components/workspace/business-center/apifox-operation-studio.tsx)、[`openapi-import-studio.tsx`](../../../../frontend/src/components/workspace/business-center/openapi-import-studio.tsx)|检查预览、参数位置、测试结果和所选版本。导入描述还需派生业务工具|
|配置 MCP 或自定义连接器|[`mcp-connection-studio.tsx`](../../../../frontend/src/components/workspace/business-center/mcp-connection-studio.tsx)、[`mcp-bridge.ts`](../../../../frontend/src/core/business-center/mcp-bridge.ts)、[`connectors-view.tsx`](../../../../frontend/src/components/workspace/business-center/connectors-view.tsx)|查看同步结果、包审核安装与运行时健康。普通 MCP 配置另见 [能力中心](capabilities.md)|
|发布工具|[`tools-view.tsx`](../../../../frontend/src/components/workspace/business-center/tools-view.tsx) → [`business-center/hooks.ts · usePublishTool`](../../../../frontend/src/core/business-center/hooks.ts#L2247) 或 useBatchPublishTools|核对 revision、draft_version、影响范围和服务端发布结果。修改草稿不等于已替换员工可见版本|
|授权|[`grants-view.tsx`](../../../../frontend/src/components/workspace/business-center/grants-view.tsx) → [`business-center/hooks.ts · useToolGrants`](../../../../frontend/src/core/business-center/hooks.ts#L2315)、useBatchToolGrants|选择时展示可识别姓名和允许的辅助信息，提交稳定 ID。[`business-center/api.ts · directoryProjection`](../../../../frontend/src/core/business-center/api.ts#L104) 只保留 active 且未要求改密的条目|
|员工绑定个人凭据|[`personal-credential-dialog.tsx`](../../../../frontend/src/components/workspace/business-center/personal-credential-dialog.tsx) 或 [`authorization-action.tsx`](../../../../frontend/src/components/workspace/business-center/authorization-action.tsx)|当前用户能看到工具仍可能缺少访问源系统所需的连接授权|

请求统一以 `/api/aiwp/v1/business` 为根。[`business-center/api.ts · identityHeaders`](../../../../frontend/src/core/business-center/api.ts#L140) 构造 X-Expected-User-Id，contractHeaders 对相应请求还带契约版本。[`business-center/api.ts · request`](../../../../frontend/src/core/business-center/api.ts#L151) 先判断 HTTP，成功后仍对 unknown 做 schema.safeParse。不匹配抛 BusinessSchemaError。若刚升级后只有某一种卡片报错，要比对响应字段与 [`business-center/types.ts`](../../../../frontend/src/core/business-center/types.ts)，避免用类型断言掩盖错误。

**静态核对发现**　[`系统图片上传`](../../../../frontend/src/components/workspace/business-center/system-dialog.tsx#L136) → [`uploadImage`](../../../../frontend/src/core/business-center/api.ts#L501) 通过 [`business-center/api.ts · sendMultipart`](../../../../frontend/src/core/business-center/api.ts#L293) 发 POST，但 [`router.py · system_image_upload`](../../../../backend/app/aiwp/business/router.py#L178) 声明同路径 PUT。若只在图片上传时报方法错误，优先查 Network。详见 [请求差异](../appendices/requests.md)。本文未实际上传或改动接口。

## 聊天卡片从哪里取得数据

1. [`tool-artifact.ts · businessArtifactOf`](../../../../frontend/src/core/business-center/tool-artifact.ts#L21) 解析工具消息中的业务定位信息。读取卡 [`business-cards.tsx · BusinessReadCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L237) 使用 executionId 调 [`business-center/hooks.ts · useBusinessExecution`](../../../../frontend/src/core/business-center/hooks.ts#L829)。展示预览、完整性和来源。CSV 走 [`export.ts`](../../../../frontend/src/core/business-center/export.ts)，不能把屏幕前几行当完整数据。
2. 确认卡有实时及恢复两条线。[`流事件`](../../../../frontend/src/core/threads/hooks.ts#L2384) 解析 schema 并核对 viewer 和显示线程。刷新页面后，[`business-center/hooks.ts · useThreadBusinessOperations`](../../../../frontend/src/core/business-center/hooks.ts#L128) 调 [`pendingInThread`](../../../../frontend/src/core/business-center/api.ts#L1035)，从 `GET /api/threads/{id}/state` 的 interrupts 恢复待办。之后再查询 operation 详情。
3. [`business-cards.tsx · BusinessOperationCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 发现 threadMismatch 时提前只显示身份异常。V2、thread_id 与当前线程相同且存在 run_id 时形成 binding。按钮来自 allowed_actions 过滤。缺少绑定时不可直接确认，reconcile 和 resolve_unknown 有单独判定。
4. 点击后把 action 与 data.revision 传给 [`business-center/hooks.ts · useOperationDecision`](../../../../frontend/src/core/business-center/hooks.ts#L1004)。该 Mutation 禁止自动重试。confirm、cancel 进入 decideInThread，只有显式 legacy 分支使用旧接口。其他动作中的 approval、reconcile 和 [`business-center/hooks.ts · useResolveUnknownOperation`](../../../../frontend/src/core/business-center/hooks.ts#L968) 各有请求。
5. [`线程决定`](../../../../frontend/src/core/business-center/api.ts#L1181) 将 run_id、revision 发给 [`router.py · thread_decision`](../../../../backend/app/aiwp/business/router.py#L611)，成功后看 [`business-center/hooks.ts · invalidateOperationSettlement`](../../../../frontend/src/core/business-center/hooks.ts#L916) 以及 useBusinessOperation 的重取。UI 在等待时保留上次投影，避免把一次点击直接渲染成写入成功。

## 分清状态、证据和补救

[`status.ts · OPERATION_STATUS`](../../../../frontend/src/core/business-center/status.ts#L46) 控制显示名和颜色，[`business-cards.tsx · operationAlerts`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L129) 同时考虑派发、过期、恢复等条件。pending_confirmation 需要人做决定，queued 或 executing 仍在处理中。pending_verification 与 outcome_unknown 要依据可用动作和源端证据处理，禁止将“结果未知”设计成直接再写一次。冲突卡 [`business-cards.tsx · BusinessWriteConflictCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L657)、[`resolve-unknown-dialog.tsx`](../../../../frontend/src/components/workspace/business-center/resolve-unknown-dialog.tsx) 和 [`operation-evidence-blocks.tsx`](../../../../frontend/src/components/workspace/business-center/operation-evidence-blocks.tsx) 处理相关信息。

固定报告另读 [`report-templates-drawer.tsx`](../../../../frontend/src/components/workspace/business-center/report-templates-drawer.tsx)、[`report-tasks-section.tsx`](../../../../frontend/src/components/workspace/business-center/report-tasks-section.tsx)、[`report-templates.ts`](../../../../frontend/src/core/business-center/report-templates.ts) 和 [`business-center/hooks.ts · useReportRuns`](../../../../frontend/src/core/business-center/hooks.ts#L1405)。模板定义、任务启用、某次运行和实际交付是不同状态，详见 [计划任务](schedules.md)。

[连续两轮调试](../walkthroughs/tickets.md) 使用了一次读和一次转派。回归入口包括 [`approval-api.test.ts`](../../../../frontend/tests/unit/core/business-center/approval-api.test.ts)、[`response-contract.test.ts`](../../../../frontend/tests/unit/core/business-center/response-contract.test.ts)、[`status.test.ts`](../../../../frontend/tests/unit/core/business-center/status.test.ts)、[`business-operation-card.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/business-operation-card.dom.test.tsx)、[`grants-view.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/business-center/grants-view.dom.test.tsx)。

**要点**　定位信息只告诉前端到哪里查询，当前可执行动作来自重新取得的投影。

**自测**　刷新后没有新的 SSE，为什么仍有确认卡？state.interrupts 提供了恢复来源。
