# 模型连接、目录和会话设置

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

管理员已添加连接，用户发送时仍被要求选择模型。请分别验证连接是否可用、当前用户的模型目录是否包含目标，以及线程设置能否按最新版本保存。

## 管理连接

`/workspace/models` 的 [`models/page.tsx`](../../../../frontend/src/app/workspace/models/page.tsx) 直接导出 [`connections-page.tsx`](../../../../frontend/src/components/workspace/model-connections/connections-page.tsx)。new 页同样直接导出 [`new-connection-page.tsx`](../../../../frontend/src/components/workspace/model-connections/new-connection-page.tsx)，详情页传 connection_id 给 [`connection-detail-page.tsx`](../../../../frontend/src/components/workspace/model-connections/connection-detail-page.tsx)。页面没有 JSX 时要继续看默认导出。

|动作|请求与结果|
|---|---|
|创建|[`提交点`](../../../../frontend/src/components/workspace/model-connections/new-connection-page.tsx#L209) → [`model-connections/api.ts · connectionsApi`](../../../../frontend/src/core/model-connections/api.ts#L68)，`POST /api/aiwp/v1/connections`。观察返回的 id、状态与 revision，勿查看密钥正文|
|验证和发现|同一 API 对象的 verify 和 discover 发送当前版本。[`router.py · create`](../../../../backend/app/aiwp/router.py#L90) 还会排入验证工作。验证作业可另查 job 或取消|
|查看可用目录|[`models/hooks.ts · useModels`](../../../../frontend/src/core/models/hooks.ts#L10) → [`models/api.ts · loadModels`](../../../../frontend/src/core/models/api.ts#L14) → [`models.py · list_models`](../../../../backend/app/gateway/routers/models.py#L112)。检查 name、source、owner_scope、推理与视觉能力。界面上的显示名不能作为稳定引用|
|收藏和分组|[`favorites-store.ts`](../../../../frontend/src/core/models/favorites-store.ts) 与 [`grouping.ts`](../../../../frontend/src/core/models/grouping.ts) 控制呈现，不能改变服务端访问权。旧的 [`management.ts`](../../../../frontend/src/core/models/management.ts) 按自身 managed-models 路径读，不能套用连接 API 的数据结构|

## 本轮发送究竟用哪个模型

1. 断点放 [`conversation-settings.ts · useConversationModelSettings`](../../../../frontend/src/core/model-connections/conversation-settings.ts#L24)。新会话先看 agentModel，再看 lastUsed.data。已有会话从 saved.data.model_ref 读，当前 scope 的 draft 可覆盖。模型能力会影响 mode、thinking_enabled 和 reasoning_effort，见 [`reasoning.ts`](../../../../frontend/src/core/models/reasoning.ts) 和 [`execution-modes.ts`](../../../../frontend/src/core/execution-modes.ts)。
2. [`发送准备`](../../../../frontend/src/core/threads/hooks.ts#L2827) 再次 loadModels。加载不到目标 name 时不会用列表第一个模型冒充用户选择。线程设置缓存未命中时可能先调用 createThread。
3. [`thread-settings.ts · prepareModelRun`](../../../../frontend/src/core/model-connections/thread-settings.ts#L45) 按 userId 和 threadId 获取 `GET /api/threads/{thread_id}/model-settings`。[`thread-settings.ts · sameModelSettings`](../../../../frontend/src/core/model-connections/thread-settings.ts#L31) 比较规范化设置。相同直接使用服务器结果。值不同且缓存修订已落后时拒绝，错误为 revision_conflict。
4. 确有变化且版本符合，[`model-connections/api.ts · threadModelSettingsApi`](../../../../frontend/src/core/model-connections/api.ts#L272) 执行 PUT，带 expected_revision。成功后更新 `["thread-model-settings",userId,threadId]`。最终运行选择还要经过 [`gateway.py · prepare_run_model`](../../../../backend/app/aiwp/gateway.py#L169) 的授权与参数验证。

例如，标签页甲保存修订 8，乙仍编辑修订 7。先核对目标值是否已经相同。相同则可以直接沿用，不同才有旧修订覆盖风险。冲突时先重取现值，并保留尚未发出的提问。

定向测试 [`api.test.ts`](../../../../frontend/tests/unit/core/model-connections/api.test.ts)、[`conversation-settings.dom.test.tsx`](../../../../frontend/tests/unit/core/model-connections/conversation-settings.dom.test.tsx)、[`model-settings-sync.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/model-settings-sync.dom.test.tsx)、[`reasoning.test.ts`](../../../../frontend/tests/unit/core/models/reasoning.test.ts)。改推理开关时检查助手、普通聊天、旁聊和重新生成是否复用同一准备逻辑。

**要点**　连接是资源，模型引用是选择，线程 revision 是并发写入依据。

**自测**　缓存里已有目标模型，为什么仍发 GET？用于比较远端最新绑定和本次意图。
