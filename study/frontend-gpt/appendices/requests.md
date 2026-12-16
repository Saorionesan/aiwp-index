# 请求调用点与 Gateway 对照

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

共 509 项前端调用与方法对照，落到 481 个不同的服务端方法和路径组合。按前端文件找调用位置，按右列追 Python 处理器。同一路径可能有多个调用点，一处动态分支也可能生成多条路径。

索引依据 TypeScript 语法树、路径构造函数、明确的方法分支和 FastAPI 路由声明静态核对。包含部分 SDK 和动态路径的人工补充。路径统一采用代理重写后的形式，省略查询参数。表中不含任意插件自行发起的请求、外部站点、框架资源以及无法可靠解析的表达式。匹配只覆盖方法和路径，不保证请求体、响应、授权、可达性和当前部署版本。

## 已发现的方法差异

上传业务系统图片经 [`对话框`](../../../../frontend/src/components/workspace/business-center/system-dialog.tsx#L136) → [`business-center/hooks.ts · useUploadSystemImage`](../../../../frontend/src/core/business-center/hooks.ts#L1740) → [`systems.uploadImage`](../../../../frontend/src/core/business-center/api.ts#L501) → [`business-center/api.ts · sendMultipart`](../../../../frontend/src/core/business-center/api.ts#L293)。前端使用 POST，[`router.py · system_image_upload`](../../../../backend/app/aiwp/business/router.py#L178) 注册 PUT /api/aiwp/v1/business/systems/{system_id}/image。两边都涉及文件和修订号，方法不同。当前静态路由未找到同路径 POST。若遇到 405，先核对 Network、代理和实际服务端版本。此次没有发送图片或修改实现，此项单列，不计入匹配数。

[app/auth/auth/callback/page.tsx](#app-auth-auth-callback-page-tsx) · [app/auth/login/page.tsx](#app-auth-login-page-tsx) · [app/auth/setup/page.tsx](#app-auth-setup-page-tsx) · [components/auth/change-password-form.tsx](#components-auth-change-password-form-tsx) · [components/workspace/browser-view/api.ts](#components-workspace-browser-view-api-ts) · [components/workspace/gateway-offline-banner.tsx](#components-workspace-gateway-offline-banner-tsx) · [components/workspace/input-box.tsx](#components-workspace-input-box-tsx) · [components/workspace/settings/account-settings-page.tsx](#components-workspace-settings-account-settings-page-tsx) · [components/workspace/settings/edit-own-username-dialog.tsx](#components-workspace-settings-edit-own-username-dialog-tsx) · [core/admin/users/api.ts](#core-admin-users-api-ts) · [core/admin/users/hooks.ts](#core-admin-users-hooks-ts) · [core/agents/api.ts](#core-agents-api-ts) · [core/api/api-client.ts](#core-api-api-client-ts) · [core/api/feedback.ts](#core-api-feedback-ts) · [core/artifacts/api.ts](#core-artifacts-api-ts) · [core/artifacts/loader.ts](#core-artifacts-loader-ts) · [core/auth/AuthProvider.tsx](#core-auth-authprovider-tsx) · [core/auth/server.ts](#core-auth-server-ts) · [core/auth/setup.ts](#core-auth-setup-ts) · [core/auth/workspace-presence.tsx](#core-auth-workspace-presence-tsx) · [core/background-tasks/api.ts](#core-background-tasks-api-ts) · [core/browser-governance/api.ts](#core-browser-governance-api-ts) · [core/business-center/api.ts](#core-business-center-api-ts) · [core/capabilities/hooks.ts](#core-capabilities-hooks-ts) · [core/channels/api.ts](#core-channels-api-ts) · [core/conversation-metrics/api.ts](#core-conversation-metrics-api-ts) · [core/conversation-metrics/hooks.ts](#core-conversation-metrics-hooks-ts) · [core/data-agent/api.ts](#core-data-agent-api-ts) · [core/data-agent/exports.ts](#core-data-agent-exports-ts) · [core/data-sources/api.ts](#core-data-sources-api-ts) · [core/extensions/api.ts](#core-extensions-api-ts) · [core/extensions/services.ts](#core-extensions-services-ts) · [core/features/api.ts](#core-features-api-ts) · [core/input-polish/api.ts](#core-input-polish-api-ts) · [core/integrations/lark/api.ts](#core-integrations-lark-api-ts) · [core/knowledge/center-api.ts](#core-knowledge-center-api-ts) · [core/knowledge/scope-api.ts](#core-knowledge-scope-api-ts) · [core/mcp/api.ts](#core-mcp-api-ts) · [core/memory/api.ts](#core-memory-api-ts) · [core/model-connections/api.ts](#core-model-connections-api-ts) · [core/models/api.ts](#core-models-api-ts) · [core/models/management.ts](#core-models-management-ts) · [core/org/api.ts](#core-org-api-ts) · [core/projects/api.ts](#core-projects-api-ts) · [core/scheduled-tasks/api.ts](#core-scheduled-tasks-api-ts) · [core/scheduled-tasks/events.ts](#core-scheduled-tasks-events-ts) · [core/semantic/api.ts](#core-semantic-api-ts) · [core/settings/user-preferences.ts](#core-settings-user-preferences-ts) · [core/sidecar/api.ts](#core-sidecar-api-ts) · [core/skills/api.ts](#core-skills-api-ts) · [core/skills/export.ts](#core-skills-export-ts) · [core/subagent-batches/api.ts](#core-subagent-batches-api-ts) · [core/subagents/api.ts](#core-subagents-api-ts) · [core/suggestions/api.ts](#core-suggestions-api-ts) · [core/tasks/api.ts](#core-tasks-api-ts) · [core/threads/activity.ts](#core-threads-activity-ts) · [core/threads/api.ts](#core-threads-api-ts) · [core/threads/hooks.ts](#core-threads-hooks-ts) · [core/threads/list-hooks.ts](#core-threads-list-hooks-ts) · [core/threads/run-status.ts](#core-threads-run-status-ts) · [core/trash/api.ts](#core-trash-api-ts) · [core/uploads/api.ts](#core-uploads-api-ts) · [core/workspace-changes/api.ts](#core-workspace-changes-api-ts) · [core/workspace-files/api.ts](#core-workspace-files-api-ts)

<a id="app-auth-auth-callback-page-tsx"></a>

## app/(auth)/auth/callback/page.tsx

[`app/(auth)/auth/callback/page.tsx`](../../../../frontend/src/app/%28auth%29/auth/callback/page.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`AuthCallbackPage`](../../../../frontend/src/app/%28auth%29/auth/callback/page.tsx#L27)|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|

<a id="app-auth-login-page-tsx"></a>

## app/(auth)/login/page.tsx

[`app/(auth)/login/page.tsx`](../../../../frontend/src/app/%28auth%29/login/page.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`LoginPage`](../../../../frontend/src/app/%28auth%29/login/page.tsx#L159)|GET `/api/v1/auth/providers`|[`list_auth_providers`](../../../../backend/app/gateway/routers/auth.py#L928)|
|[`"/api/v1/auth/login/local"`](../../../../frontend/src/app/%28auth%29/login/page.tsx#L206)|POST `/api/v1/auth/login/local`|[`login_local`](../../../../backend/app/gateway/routers/auth.py#L395)|
|[`"/api/v1/auth/register"`](../../../../frontend/src/app/%28auth%29/login/page.tsx#L207)|POST `/api/v1/auth/register`|[`register`](../../../../backend/app/gateway/routers/auth.py#L453)|
|[`OAuth`](../../../../frontend/src/app/%28auth%29/login/page.tsx#L462)|GET `/api/v1/auth/oauth/{provider}`|[`oauth_login`](../../../../backend/app/gateway/routers/auth.py#L955)|

<a id="app-auth-setup-page-tsx"></a>

## app/(auth)/setup/page.tsx

[`app/(auth)/setup/page.tsx`](../../../../frontend/src/app/%28auth%29/setup/page.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`handleInitAdmin`](../../../../frontend/src/app/%28auth%29/setup/page.tsx#L91)|POST `/api/v1/auth/initialize`|[`initialize_admin`](../../../../backend/app/gateway/routers/auth.py#L834)|
|[`handleChangePassword`](../../../../frontend/src/app/%28auth%29/setup/page.tsx#L137)|POST `/api/v1/auth/change-password`|[`change_password`](../../../../backend/app/gateway/routers/auth.py#L511)|

<a id="components-auth-change-password-form-tsx"></a>

## components/auth/change-password-form.tsx

[`components/auth/change-password-form.tsx`](../../../../frontend/src/components/auth/change-password-form.tsx) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`verifyIdentity`](../../../../frontend/src/components/auth/change-password-form.tsx#L59)|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|
|[`handleSubmit`](../../../../frontend/src/components/auth/change-password-form.tsx#L100)|POST `/api/v1/auth/change-password`|[`change_password`](../../../../backend/app/gateway/routers/auth.py#L511)|

<a id="components-workspace-browser-view-api-ts"></a>

## components/workspace/browser-view/api.ts

[`components/workspace/browser-view/api.ts`](../../../../frontend/src/components/workspace/browser-view/api.ts)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`navigateBrowser`](../../../../frontend/src/components/workspace/browser-view/api.ts#L57)|POST `/api/threads/{thread_id}/browser/navigate`|[`navigate_browser`](../../../../backend/app/gateway/routers/browser.py#L99)|
|[`browserStreamURL`](../../../../frontend/src/components/workspace/browser-view/api.ts#L91)|WEBSOCKET `/api/threads/{thread_id}/browser/stream`|[`browser_stream`](../../../../backend/app/gateway/routers/browser.py#L252)|

<a id="components-workspace-gateway-offline-banner-tsx"></a>

## components/workspace/gateway-offline-banner.tsx

[`components/workspace/gateway-offline-banner.tsx`](../../../../frontend/src/components/workspace/gateway-offline-banner.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`probe`](../../../../frontend/src/components/workspace/gateway-offline-banner.tsx#L51)|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|

<a id="components-workspace-input-box-tsx"></a>

## components/workspace/input-box.tsx

[`components/workspace/input-box.tsx`](../../../../frontend/src/components/workspace/input-box.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`InputBox`](../../../../frontend/src/components/workspace/input-box.tsx#L1311)|GET `/api/threads/{thread_id}/goal`|[`get_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1492)|
|[`InputBox`](../../../../frontend/src/components/workspace/input-box.tsx#L1342)|DELETE `/api/threads/{thread_id}/goal`|[`clear_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1531)|
|[`InputBox`](../../../../frontend/src/components/workspace/input-box.tsx#L1363)|PUT `/api/threads/{thread_id}/goal`|[`set_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1505)|
|[`InputBox`](../../../../frontend/src/components/workspace/input-box.tsx#L3012)|POST `/api/threads/{thread_id}/suggestions`|[`generate_suggestions`](../../../../backend/app/gateway/routers/suggestions.py#L107)|

<a id="components-workspace-settings-account-settings-page-tsx"></a>

## components/workspace/settings/account-settings-page.tsx

[`components/workspace/settings/account-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/account-settings-page.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`handleChangePassword`](../../../../frontend/src/components/workspace/settings/account-settings-page.tsx#L51)|POST `/api/v1/auth/change-password`|[`change_password`](../../../../backend/app/gateway/routers/auth.py#L511)|

<a id="components-workspace-settings-edit-own-username-dialog-tsx"></a>

## components/workspace/settings/edit-own-username-dialog.tsx

[`components/workspace/settings/edit-own-username-dialog.tsx`](../../../../frontend/src/components/workspace/settings/edit-own-username-dialog.tsx)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`save`](../../../../frontend/src/components/workspace/settings/edit-own-username-dialog.tsx#L57)|PATCH `/api/v1/auth/me/username`|[`update_own_username`](../../../../backend/app/gateway/routers/auth.py#L628)|

<a id="core-admin-users-api-ts"></a>

## core/admin/users/api.ts

[`core/admin/users/api.ts`](../../../../frontend/src/core/admin/users/api.ts) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`searchAdminUsers`](../../../../frontend/src/core/admin/users/api.ts#L67)|GET `/api/v1/admin/users/search`|[`search_users`](../../../../backend/app/gateway/routers/admin_users.py#L70)|
|[`createAdminUser`](../../../../frontend/src/core/admin/users/api.ts#L89)|POST `/api/v1/admin/users`|[`create_user`](../../../../backend/app/gateway/routers/admin_users.py#L88)|
|[`updateAdminUsername`](../../../../frontend/src/core/admin/users/api.ts#L111)|PATCH `/api/v1/admin/users/{user_id}/username`|[`update_username`](../../../../backend/app/gateway/routers/admin_users.py#L121)|
|[`updateAdminUserRole`](../../../../frontend/src/core/admin/users/api.ts#L133)|PATCH `/api/v1/admin/users/{user_id}`|[`update_user_role`](../../../../backend/app/gateway/routers/admin_users.py#L103)|
|[`updateAdminUserStatus`](../../../../frontend/src/core/admin/users/api.ts#L157)|PATCH `/api/v1/admin/users/{user_id}/status`|[`update_user_status`](../../../../backend/app/gateway/routers/admin_users.py#L132)|
|[`resetAdminUserPassword`](../../../../frontend/src/core/admin/users/api.ts#L178)|POST `/api/v1/admin/users/{user_id}/reset-password`|[`reset_user_password`](../../../../backend/app/gateway/routers/admin_users.py#L146)|

<a id="core-admin-users-hooks-ts"></a>

## core/admin/users/hooks.ts

[`core/admin/users/hooks.ts`](../../../../frontend/src/core/admin/users/hooks.ts) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`queryFn`](../../../../frontend/src/core/admin/users/hooks.ts#L145)|GET `/api/v1/auth/providers`|[`list_auth_providers`](../../../../backend/app/gateway/routers/auth.py#L928)|

<a id="core-agents-api-ts"></a>

## core/agents/api.ts

[`core/agents/api.ts`](../../../../frontend/src/core/agents/api.ts) · [助手画廊、创建流程和专属聊天](../modules/agents.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`listAgents`](../../../../frontend/src/core/agents/api.ts#L47)|GET `/api/agents`|[`list_agents`](../../../../backend/app/gateway/routers/agents.py#L329)|
|[`listAgentToolGroups`](../../../../frontend/src/core/agents/api.ts#L64)|GET `/api/agents/catalog/tool-groups`|[`list_agent_tool_groups`](../../../../backend/app/gateway/routers/agents.py#L356)|
|[`getAgent`](../../../../frontend/src/core/agents/api.ts#L85)|GET `/api/agents/{name}`|[`get_agent`](../../../../backend/app/gateway/routers/agents.py#L494)|
|[`createAgent`](../../../../frontend/src/core/agents/api.ts#L97)|POST `/api/agents`|[`create_agent_endpoint`](../../../../backend/app/gateway/routers/agents.py#L531)|
|[`exportAgentPackage`](../../../../frontend/src/core/agents/api.ts#L120)|GET `/api/agents/{name}/export`|[`export_agent_package`](../../../../backend/app/gateway/routers/agents.py#L442)|
|[`importAgentPackage`](../../../../frontend/src/core/agents/api.ts#L136)|POST `/api/agents/import`|[`import_agent_package`](../../../../backend/app/gateway/routers/agents.py#L413)|
|[`updateAgent`](../../../../frontend/src/core/agents/api.ts#L201)|PUT `/api/agents/{name}`|[`update_agent`](../../../../backend/app/gateway/routers/agents.py#L569)|
|[`deleteAgent`](../../../../frontend/src/core/agents/api.ts#L216)|DELETE `/api/agents/{name}`|[`delete_agent`](../../../../backend/app/gateway/routers/agents.py#L795)|
|[`checkAgentName`](../../../../frontend/src/core/agents/api.ts#L227)|GET `/api/agents/check`|[`check_agent_name`](../../../../backend/app/gateway/routers/agents.py#L378)|

<a id="core-api-api-client-ts"></a>

## core/api/api-client.ts

[`core/api/api-client.ts`](../../../../frontend/src/core/api/api-client.ts) · [REST、SDK、WebSocket 和错误处理](../core/network.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`recoverStreamReplayGaps`](../../../../frontend/src/core/api/api-client.ts#L392)|GET `/api/threads/{thread_id}/state`|[`get_thread_state`](../../../../backend/app/gateway/routers/threads.py#L1624)|
|[`client.runs.stream`](../../../../frontend/src/core/api/api-client.ts#L486)|POST `/api/threads/{thread_id}/runs/stream`|[`stream_run`](../../../../backend/app/gateway/routers/thread_runs.py#L982)|
|[`client.runs.cancel`](../../../../frontend/src/core/api/api-client.ts#L524)|POST `/api/threads/{thread_id}/runs/{run_id}/cancel`|[`cancel_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1258)|
|[`client.runs.joinStream`](../../../../frontend/src/core/api/api-client.ts#L542)|GET `/api/threads/{thread_id}/runs/{run_id}/stream`|[`join_existing_run_stream`](../../../../backend/app/gateway/routers/thread_runs.py#L1447)|

<a id="core-api-feedback-ts"></a>

## core/api/feedback.ts

[`core/api/feedback.ts`](../../../../frontend/src/core/api/feedback.ts) · [REST、SDK、WebSocket 和错误处理](../core/network.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`upsertFeedback`](../../../../frontend/src/core/api/feedback.ts#L17)|PUT `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`upsert_feedback`](../../../../backend/app/gateway/routers/feedback.py#L64)|
|[`deleteFeedback`](../../../../frontend/src/core/api/feedback.ts#L35)|DELETE `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`delete_run_feedback`](../../../../backend/app/gateway/routers/feedback.py#L95)|

<a id="core-artifacts-api-ts"></a>

## core/artifacts/api.ts

[`core/artifacts/api.ts`](../../../../frontend/src/core/artifacts/api.ts) · [成果、工作区目录和文件预览](../modules/files.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`updateArtifactContent`](../../../../frontend/src/core/artifacts/api.ts#L39)|PUT `/api/threads/{thread_id}/artifacts/{path:path}`|[`update_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L612)|
|[`downloadArtifactArchive`](../../../../frontend/src/core/artifacts/api.ts#L67)|POST `/api/threads/{thread_id}/runs/{run_id}/artifacts/archive`|[`create_run_artifact_archive`](../../../../backend/app/gateway/routers/thread_runs.py#L1758)|
|[`getArtifactArchiveManifest`](../../../../frontend/src/core/artifacts/api.ts#L91)|GET `/api/threads/{thread_id}/runs/{run_id}/artifacts/archive`|[`get_run_artifact_archive_manifest`](../../../../backend/app/gateway/routers/thread_runs.py#L1745)|

<a id="core-artifacts-loader-ts"></a>

## core/artifacts/loader.ts

[`core/artifacts/loader.ts`](../../../../frontend/src/core/artifacts/loader.ts) · [成果、工作区目录和文件预览](../modules/files.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadArtifactContent`](../../../../frontend/src/core/artifacts/loader.ts#L50)|GET `/api/threads/{thread_id}/artifacts/{path:path}`|[`get_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L460)|

<a id="core-auth-authprovider-tsx"></a>

## core/auth/AuthProvider.tsx

[`core/auth/AuthProvider.tsx`](../../../../frontend/src/core/auth/AuthProvider.tsx) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`AuthProvider`](../../../../frontend/src/core/auth/AuthProvider.tsx#L82)|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|
|[`AuthProvider`](../../../../frontend/src/core/auth/AuthProvider.tsx#L156)|POST `/api/v1/auth/logout`|[`logout`](../../../../backend/app/gateway/routers/auth.py#L481)|

<a id="core-auth-server-ts"></a>

## core/auth/server.ts

[`core/auth/server.ts`](../../../../frontend/src/core/auth/server.ts) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetch`](../../../../frontend/src/core/auth/server.ts#L56)|GET `/api/v1/auth/setup-status`|[`setup_status`](../../../../backend/app/gateway/routers/auth.py#L767)|
|[`fetch`](../../../../frontend/src/core/auth/server.ts#L86)|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|

<a id="core-auth-setup-ts"></a>

## core/auth/setup.ts

[`core/auth/setup.ts`](../../../../frontend/src/core/auth/setup.ts) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchSetupStatus`](../../../../frontend/src/core/auth/setup.ts#L24)|GET `/api/v1/auth/setup-status`|[`setup_status`](../../../../backend/app/gateway/routers/auth.py#L767)|

<a id="core-auth-workspace-presence-tsx"></a>

## core/auth/workspace-presence.tsx

[`core/auth/workspace-presence.tsx`](../../../../frontend/src/core/auth/workspace-presence.tsx) · [用户登录、页面权限与账号切换](../modules/identity.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`heartbeat`](../../../../frontend/src/core/auth/workspace-presence.tsx#L36)|POST `/api/v1/auth/me/presence`|[`refresh_workspace_presence`](../../../../backend/app/gateway/routers/auth.py#L608)|

<a id="core-background-tasks-api-ts"></a>

## core/background-tasks/api.ts

[`core/background-tasks/api.ts`](../../../../frontend/src/core/background-tasks/api.ts) · [子任务时间线、批量条目和远端长任务](../modules/tasks.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchBackgroundTasks`](../../../../frontend/src/core/background-tasks/api.ts#L14)|GET `/api/threads/{thread_id}/mcp-tasks`|[`list_mcp_tasks`](../../../../backend/app/gateway/routers/mcp_tasks.py#L94)|
|[`fetchBackgroundTask`](../../../../frontend/src/core/background-tasks/api.ts#L28)|GET `/api/threads/{thread_id}/mcp-tasks/{task_id}`|[`get_mcp_task`](../../../../backend/app/gateway/routers/mcp_tasks.py#L129)|
|[`cancelBackgroundTask`](../../../../frontend/src/core/background-tasks/api.ts#L44)|POST `/api/threads/{thread_id}/mcp-tasks/{task_id}/cancel`|[`cancel_mcp_task`](../../../../backend/app/gateway/routers/mcp_tasks.py#L171)|

<a id="core-browser-governance-api-ts"></a>

## core/browser-governance/api.ts

[`core/browser-governance/api.ts`](../../../../frontend/src/core/browser-governance/api.ts) · [Live 浏览器、输入与人工交接](../modules/browser.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchMyBrowserAuthStates`](../../../../frontend/src/core/browser-governance/api.ts#L176)|GET `/api/aiwp/v1/browser/auth-states`|[`list_auth`](../../../../backend/app/aiwp/browser_governance/router.py#L77)|
|[`deleteMyBrowserAuthStateByPolicy`](../../../../frontend/src/core/browser-governance/api.ts#L190)|DELETE `/api/aiwp/v1/browser/auth-states/{policy_id}`|[`clear_policy`](../../../../backend/app/aiwp/browser_governance/router.py#L89)|
|[`deleteMyBrowserAuthStatesBySystem`](../../../../frontend/src/core/browser-governance/api.ts#L206)|DELETE `/api/aiwp/v1/browser/systems/{system_id}/auth-states`|[`clear_system`](../../../../backend/app/aiwp/browser_governance/router.py#L93)|
|[`deleteAllMyBrowserAuthStates`](../../../../frontend/src/core/browser-governance/api.ts#L221)|DELETE `/api/aiwp/v1/browser/auth-states`|[`clear_all`](../../../../backend/app/aiwp/browser_governance/router.py#L85)|
|[`fetchBrowserAdminMeta`](../../../../frontend/src/core/browser-governance/api.ts#L238)|GET `/api/aiwp/v1/admin/browser/meta`|[`meta`](../../../../backend/app/aiwp/browser_governance/router.py#L103)|
|[`fetchBrowserAdminPolicies`](../../../../frontend/src/core/browser-governance/api.ts#L255)|GET `/api/aiwp/v1/admin/browser/policies`|[`policies`](../../../../backend/app/aiwp/browser_governance/router.py#L107)|
|[`createBrowserPolicy`](../../../../frontend/src/core/browser-governance/api.ts#L285)|POST `/api/aiwp/v1/admin/browser/policies`|[`create`](../../../../backend/app/aiwp/browser_governance/router.py#L113)|
|[`patchBrowserPolicy`](../../../../frontend/src/core/browser-governance/api.ts#L307)|PATCH `/api/aiwp/v1/admin/browser/policies/{policy_id}`|[`patch`](../../../../backend/app/aiwp/browser_governance/router.py#L122)|
|[`deleteBrowserPolicy`](../../../../frontend/src/core/browser-governance/api.ts#L323)|DELETE `/api/aiwp/v1/admin/browser/policies/{policy_id}`|[`delete`](../../../../backend/app/aiwp/browser_governance/router.py#L132)|
|[`fetchBrowserAdminSessions`](../../../../frontend/src/core/browser-governance/api.ts#L338)|GET `/api/aiwp/v1/admin/browser/sessions`|[`sessions`](../../../../backend/app/aiwp/browser_governance/router.py#L141)|
|[`terminateBrowserSession`](../../../../frontend/src/core/browser-governance/api.ts#L353)|POST `/api/aiwp/v1/admin/browser/sessions/{session_id}/terminate`|[`terminate`](../../../../backend/app/aiwp/browser_governance/router.py#L148)|
|[`adminRevokeBrowserAuthStates`](../../../../frontend/src/core/browser-governance/api.ts#L369)|POST `/api/aiwp/v1/admin/browser/auth-states/revoke`|[`revoke`](../../../../backend/app/aiwp/browser_governance/router.py#L155)|
|[`fetchBrowserAuditLogs`](../../../../frontend/src/core/browser-governance/api.ts#L385)|GET `/api/aiwp/v1/admin/browser/audit-logs`|[`audits`](../../../../backend/app/aiwp/browser_governance/router.py#L160)|

<a id="core-business-center-api-ts"></a>

## core/business-center/api.ts

[`core/business-center/api.ts`](../../../../frontend/src/core/business-center/api.ts) · [业务系统管理、员工活动与聊天确认](../modules/business.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`meta`](../../../../frontend/src/core/business-center/api.ts#L391)|GET `/api/aiwp/v1/business/meta`|[`meta`](../../../../backend/app/aiwp/business/router.py#L127)|
|[`overview`](../../../../frontend/src/core/business-center/api.ts#L395)|GET `/api/aiwp/v1/business/overview`|[`overview`](../../../../backend/app/aiwp/business/router.py#L149)|
|[`systems.list`](../../../../frontend/src/core/business-center/api.ts#L417)|GET `/api/aiwp/v1/business/systems`|[`systems`](../../../../backend/app/aiwp/business/router.py#L138)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L421)|GET `/api/aiwp/v1/business/systems/{system_id}`|[`system_get`](../../../../backend/app/aiwp/business/router.py#L157)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L433)|POST `/api/aiwp/v1/business/systems`|[`system_create`](../../../../backend/app/aiwp/business/router.py#L153)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L448)|PATCH `/api/aiwp/v1/business/systems/{system_id}`|[`system_patch`](../../../../backend/app/aiwp/business/router.py#L161)|
|[`setStatus`](../../../../frontend/src/core/business-center/api.ts#L463)|PATCH `/api/aiwp/v1/business/systems/{system_id}`|[`system_patch`](../../../../backend/app/aiwp/business/router.py#L161)|
|[`impact`](../../../../frontend/src/core/business-center/api.ts#L473)|GET `/api/aiwp/v1/business/systems/{system_id}/impact`|[`system_impact`](../../../../backend/app/aiwp/business/router.py#L165)|
|[`context`](../../../../frontend/src/core/business-center/api.ts#L481)|GET `/api/aiwp/v1/business/systems/{system_id}/context`|[`system_context`](../../../../backend/app/aiwp/business/router.py#L188)|
|[`putContext`](../../../../frontend/src/core/business-center/api.ts#L493)|PUT `/api/aiwp/v1/business/systems/{system_id}/context`|[`system_context_update`](../../../../backend/app/aiwp/business/router.py#L192)|
|[`deleteImage`](../../../../frontend/src/core/business-center/api.ts#L518)|DELETE `/api/aiwp/v1/business/systems/{system_id}/image`|[`system_image_remove`](../../../../backend/app/aiwp/business/router.py#L182)|
|[`imageObjectUrl`](../../../../frontend/src/core/business-center/api.ts#L536)|GET `/api/aiwp/v1/business/systems/{system_id}/image`|[`system_image`](../../../../backend/app/aiwp/business/router.py#L173)|
|[`connections.list`](../../../../frontend/src/core/business-center/api.ts#L559)|GET `/api/aiwp/v1/business/systems/{system_id}/connections`|[`connections`](../../../../backend/app/aiwp/business/router.py#L196)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L565)|GET `/api/aiwp/v1/business/connections/{connection_id}`|[`connection_get`](../../../../backend/app/aiwp/business/router.py#L215)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L578)|POST `/api/aiwp/v1/business/systems/{system_id}/connections`|[`connection_create`](../../../../backend/app/aiwp/business/router.py#L211)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L593)|PATCH `/api/aiwp/v1/business/connections/{connection_id}`|[`connection_patch`](../../../../backend/app/aiwp/business/router.py#L219)|
|[`resetCircuitBreaker`](../../../../frontend/src/core/business-center/api.ts#L608)|POST `/api/aiwp/v1/business/connections/{connection_id}/circuit-breaker/reset`|[`reset_protection`](../../../../backend/app/aiwp/business/router.py#L223)|
|[`test`](../../../../frontend/src/core/business-center/api.ts#L623)|POST `/api/aiwp/v1/business/connections/{connection_id}/test`|[`connection_test`](../../../../backend/app/aiwp/business/router.py#L227)|
|[`discover`](../../../../frontend/src/core/business-center/api.ts#L637)|POST `/api/aiwp/v1/business/connections/{connection_id}/mcp-discovery`|[`discovery`](../../../../backend/app/aiwp/business/router.py#L250)|
|[`importOpenApi`](../../../../frontend/src/core/business-center/api.ts#L654)|POST `/api/aiwp/v1/business/connections/{connection_id}/openapi-imports`|[`openapi_import`](../../../../backend/app/aiwp/business/router.py#L254)|
|[`syncTools`](../../../../frontend/src/core/business-center/api.ts#L679)|POST `/api/aiwp/v1/business/connections/{connection_id}/tools/sync`|[`tool_sync`](../../../../backend/app/aiwp/business/router.py#L246)|
|[`impact`](../../../../frontend/src/core/business-center/api.ts#L692)|GET `/api/aiwp/v1/business/connections/{connection_id}/impact`|[`connection_impact`](../../../../backend/app/aiwp/business/router.py#L169)|
|[`getUserCredential`](../../../../frontend/src/core/business-center/api.ts#L705)|GET `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential`](../../../../backend/app/aiwp/business/router.py#L234)|
|[`putUserCredential`](../../../../frontend/src/core/business-center/api.ts#L719)|PUT `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential_update`](../../../../backend/app/aiwp/business/router.py#L238)|
|[`deleteUserCredential`](../../../../frontend/src/core/business-center/api.ts#L738)|DELETE `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential_clear`](../../../../backend/app/aiwp/business/router.py#L242)|
|[`previewOpenApiFromUrl`](../../../../frontend/src/core/business-center/api.ts#L756)|POST `/api/aiwp/v1/business/connections/{connection_id}/openapi-imports/url`|[`openapi_url`](../../../../backend/app/aiwp/business/router.py#L258)|
|[`previewOpenApiFile`](../../../../frontend/src/core/business-center/api.ts#L771)|POST `/api/aiwp/v1/business/connections/{connection_id}/openapi-imports`|[`openapi_import`](../../../../backend/app/aiwp/business/router.py#L254)|
|[`applyOpenApiImport`](../../../../frontend/src/core/business-center/api.ts#L797)|POST `/api/aiwp/v1/business/openapi-imports/{import_id}/apply`|[`openapi_apply`](../../../../backend/app/aiwp/business/router.py#L262)|
|[`capabilities.list`](../../../../frontend/src/core/business-center/api.ts#L817)|GET `/api/aiwp/v1/business/connections/{connection_id}/capabilities`|[`capabilities`](../../../../backend/app/aiwp/business/router.py#L398)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L823)|GET `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_get`](../../../../backend/app/aiwp/business/router.py#L406)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L836)|POST `/api/aiwp/v1/business/connections/{connection_id}/capabilities`|[`capability_create`](../../../../backend/app/aiwp/business/router.py#L402)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L851)|PATCH `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_patch`](../../../../backend/app/aiwp/business/router.py#L410)|
|[`setGrants`](../../../../frontend/src/core/business-center/api.ts#L866)|PUT `/api/aiwp/v1/business/capabilities/{capability_id}/grants`|[`grants`](../../../../backend/app/aiwp/business/router.py#L418)|
|[`capabilities.versions`](../../../../frontend/src/core/business-center/api.ts#L881)|GET `/api/aiwp/v1/business/capabilities/{capability_id}/versions`|[`versions`](../../../../backend/app/aiwp/business/router.py#L414)|
|[`upstreamCheck`](../../../../frontend/src/core/business-center/api.ts#L895)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/upstream-check`|[`upstream`](../../../../backend/app/aiwp/business/router.py#L422)|
|[`test`](../../../../frontend/src/core/business-center/api.ts#L914)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/test`|[`capability_test`](../../../../backend/app/aiwp/business/router.py#L426)|
|[`publish`](../../../../frontend/src/core/business-center/api.ts#L928)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/publish`|[`publish`](../../../../backend/app/aiwp/business/router.py#L477)|
|[`disable`](../../../../frontend/src/core/business-center/api.ts#L941)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/disable`|[`disable`](../../../../backend/app/aiwp/business/router.py#L481)|
|[`enable`](../../../../frontend/src/core/business-center/api.ts#L954)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/enable`|[`enable`](../../../../backend/app/aiwp/business/router.py#L489)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L993)|GET `/api/aiwp/v1/business/executions`|[`executions`](../../../../backend/app/aiwp/business/router.py#L538)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1001)|GET `/api/aiwp/v1/business/executions/{execution_id}`|[`execution`](../../../../backend/app/aiwp/business/router.py#L582)|
|[`exportCsv`](../../../../frontend/src/core/business-center/api.ts#L1018)|GET `/api/aiwp/v1/business/executions/{execution_id}/export`|[`export`](../../../../backend/app/aiwp/business/router.py#L586)|
|[`pendingInThread`](../../../../frontend/src/core/business-center/api.ts#L1040)|GET `/api/threads/{thread_id}/state`|[`get_thread_state`](../../../../backend/app/gateway/routers/threads.py#L1624)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1049)|GET `/api/aiwp/v1/business/operations/{operation_id}`|[`operation`](../../../../backend/app/aiwp/business/router.py#L591)|
|[`confirm`](../../../../frontend/src/core/business-center/api.ts#L1063)|POST `/api/aiwp/v1/business/operations/{operation_id}/confirm`|[`confirm`](../../../../backend/app/aiwp/business/router.py#L603)|
|[`cancel`](../../../../frontend/src/core/business-center/api.ts#L1079)|POST `/api/aiwp/v1/business/operations/{operation_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/business/router.py#L607)|
|[`decide`](../../../../frontend/src/core/business-center/api.ts#L1100)|POST `/api/aiwp/v1/business/operations/{operation_id}/approval`|[`approve`](../../../../backend/app/aiwp/business/router.py#L615)|
|[`reconcile`](../../../../frontend/src/core/business-center/api.ts#L1120)|POST `/api/aiwp/v1/business/operations/{operation_id}/reconcile`|[`reconcile`](../../../../backend/app/aiwp/business/router.py#L619)|
|[`resolveUnknown`](../../../../frontend/src/core/business-center/api.ts#L1150)|POST `/api/aiwp/v1/business/operations/{operation_id}/resolve-unknown`|[`resolve_unknown_write`](../../../../backend/app/aiwp/business/router.py#L599)|
|[`getWriteConflict`](../../../../frontend/src/core/business-center/api.ts#L1166)|GET `/api/aiwp/v1/business/threads/{thread_id}/write-conflicts/{conflict_id}`|[`write_conflict`](../../../../backend/app/aiwp/business/router.py#L595)|
|[`decideInThread`](../../../../frontend/src/core/business-center/api.ts#L1189)|POST `/api/aiwp/v1/business/threads/{thread_id}/operations/{operation_id}/{decision}`|[`thread_decision`](../../../../backend/app/aiwp/business/router.py#L611)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1217)|GET `/api/aiwp/v1/business/available-capabilities`|[`available`](../../../../backend/app/aiwp/business/router.py#L509)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1228)|GET `/api/aiwp/v1/business/connections/{connection_id}/authorization`|[`authorization`](../../../../backend/app/aiwp/business/router.py#L520)|
|[`start`](../../../../frontend/src/core/business-center/api.ts#L1246)|POST `/api/aiwp/v1/business/connections/{connection_id}/authorization/start`|[`authorize`](../../../../backend/app/aiwp/business/router.py#L524)|
|[`disconnect`](../../../../frontend/src/core/business-center/api.ts#L1255)|DELETE `/api/aiwp/v1/business/connections/{connection_id}/authorization`|[`disconnect`](../../../../backend/app/aiwp/business/router.py#L528)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1271)|GET `/api/aiwp/v1/business/report-templates`|[`report_templates`](../../../../backend/app/aiwp/business/router.py#L623)|
|[`sources`](../../../../frontend/src/core/business-center/api.ts#L1279)|GET `/api/aiwp/v1/business/report-templates/sources`|[`report_template_sources`](../../../../backend/app/aiwp/business/router.py#L632)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L1291)|POST `/api/aiwp/v1/business/report-templates`|[`report_template_create`](../../../../backend/app/aiwp/business/router.py#L636)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L1306)|PATCH `/api/aiwp/v1/business/report-templates/{template_id}`|[`report_template_patch`](../../../../backend/app/aiwp/business/router.py#L640)|
|[`remove`](../../../../frontend/src/core/business-center/api.ts#L1320)|DELETE `/api/aiwp/v1/business/report-templates/{template_id}`|[`report_template_delete`](../../../../backend/app/aiwp/business/router.py#L644)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1346)|GET `/api/aiwp/v1/business/report-tasks`|[`report_tasks`](../../../../backend/app/aiwp/business/router.py#L648)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1354)|GET `/api/aiwp/v1/business/report-tasks/{task_id}`|[`report_task`](../../../../backend/app/aiwp/business/router.py#L656)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L1366)|POST `/api/aiwp/v1/business/report-tasks`|[`report_task_create`](../../../../backend/app/aiwp/business/router.py#L652)|
|[`pause`](../../../../frontend/src/core/business-center/api.ts#L1376)|POST `/api/aiwp/v1/business/report-tasks/{task_id}/pause`|[`report_task_pause`](../../../../backend/app/aiwp/business/router.py#L660)|
|[`resume`](../../../../frontend/src/core/business-center/api.ts#L1385)|POST `/api/aiwp/v1/business/report-tasks/{task_id}/resume`|[`report_task_resume`](../../../../backend/app/aiwp/business/router.py#L664)|
|[`trigger`](../../../../frontend/src/core/business-center/api.ts#L1394)|POST `/api/aiwp/v1/business/report-tasks/{task_id}/trigger`|[`report_task_trigger`](../../../../backend/app/aiwp/business/router.py#L668)|
|[`runs`](../../../../frontend/src/core/business-center/api.ts#L1409)|GET `/api/aiwp/v1/business/report-tasks/{task_id}/runs`|[`report_runs`](../../../../backend/app/aiwp/business/router.py#L693)|
|[`run`](../../../../frontend/src/core/business-center/api.ts#L1425)|GET `/api/aiwp/v1/business/report-tasks/{task_id}/runs/{occurrence_id}`|[`report_run`](../../../../backend/app/aiwp/business/router.py#L697)|
|[`acknowledge`](../../../../frontend/src/core/business-center/api.ts#L1433)|POST `/api/aiwp/v1/business/report-tasks/{task_id}/runs/{occurrence_id}/acknowledge`|[`report_acknowledge`](../../../../backend/app/aiwp/business/router.py#L701)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1462)|GET `/api/aiwp/v1/business/http-operations`|[`http_operations`](../../../../backend/app/aiwp/business/router.py#L266)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1470)|GET `/api/aiwp/v1/business/http-operations/{operation_id}`|[`http_operation_get`](../../../../backend/app/aiwp/business/router.py#L283)|
|[`create`](../../../../frontend/src/core/business-center/api.ts#L1482)|POST `/api/aiwp/v1/business/connections/{connection_id}/http-operations`|[`http_operation_create`](../../../../backend/app/aiwp/business/router.py#L279)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L1495)|PATCH `/api/aiwp/v1/business/http-operations/{operation_id}`|[`http_operation_patch`](../../../../backend/app/aiwp/business/router.py#L287)|
|[`versions`](../../../../frontend/src/core/business-center/api.ts#L1509)|GET `/api/aiwp/v1/business/http-operations/{operation_id}/versions`|[`http_operation_versions`](../../../../backend/app/aiwp/business/router.py#L291)|
|[`test`](../../../../frontend/src/core/business-center/api.ts#L1529)|POST `/api/aiwp/v1/business/http-operations/{operation_id}/test`|[`http_operation_test`](../../../../backend/app/aiwp/business/router.py#L295)|
|[`deriveTool`](../../../../frontend/src/core/business-center/api.ts#L1542)|POST `/api/aiwp/v1/business/http-operations/{operation_id}/derive-tool`|[`derive_tool`](../../../../backend/app/aiwp/business/router.py#L299)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1571)|GET `/api/aiwp/v1/business/tools`|[`tools`](../../../../backend/app/aiwp/business/router.py#L303)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1579)|GET `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_get`](../../../../backend/app/aiwp/business/router.py#L406)|
|[`patch`](../../../../frontend/src/core/business-center/api.ts#L1600)|PATCH `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_patch`](../../../../backend/app/aiwp/business/router.py#L410)|
|[`test`](../../../../frontend/src/core/business-center/api.ts#L1618)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/test`|[`capability_test`](../../../../backend/app/aiwp/business/router.py#L426)|
|[`publish`](../../../../frontend/src/core/business-center/api.ts#L1631)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/publish`|[`publish`](../../../../backend/app/aiwp/business/router.py#L477)|
|[`batchPublish`](../../../../frontend/src/core/business-center/api.ts#L1646)|POST `/api/aiwp/v1/business/tools/batch-publish`|[`batch_publish`](../../../../backend/app/aiwp/business/router.py#L318)|
|[`setStatus`](../../../../frontend/src/core/business-center/api.ts#L1670)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/disable`|[`disable`](../../../../backend/app/aiwp/business/router.py#L481)|
|[`setStatus`](../../../../frontend/src/core/business-center/api.ts#L1670)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/enable`|[`enable`](../../../../backend/app/aiwp/business/router.py#L489)|
|[`upstreamCheck`](../../../../frontend/src/core/business-center/api.ts#L1683)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/upstream-check`|[`upstream`](../../../../backend/app/aiwp/business/router.py#L422)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1697)|GET `/api/aiwp/v1/business/idempotency-waivers`|[`write_waivers`](../../../../backend/app/aiwp/business/router.py#L497)|
|[`waivers.request`](../../../../frontend/src/core/business-center/api.ts#L1710)|POST `/api/aiwp/v1/business/capabilities/{capability_id}/idempotency-waivers`|[`request_write_waiver`](../../../../backend/app/aiwp/business/router.py#L493)|
|[`decide`](../../../../frontend/src/core/business-center/api.ts#L1738)|POST `/api/aiwp/v1/business/idempotency-waivers/{waiver_id}/decision`|[`decide_write_waiver`](../../../../backend/app/aiwp/business/router.py#L501)|
|[`revoke`](../../../../frontend/src/core/business-center/api.ts#L1753)|POST `/api/aiwp/v1/business/idempotency-waivers/{waiver_id}/revoke`|[`revoke_write_waiver`](../../../../backend/app/aiwp/business/router.py#L505)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1781)|GET `/api/aiwp/v1/business/tool-grants`|[`tool_grants`](../../../../backend/app/aiwp/business/router.py#L322)|
|[`batch`](../../../../frontend/src/core/business-center/api.ts#L1789)|POST `/api/aiwp/v1/business/tool-grants/batch`|[`grant_batch`](../../../../backend/app/aiwp/business/router.py#L334)|
|[`list`](../../../../frontend/src/core/business-center/api.ts#L1816)|GET `/api/aiwp/v1/business/connector-packages`|[`packages`](../../../../backend/app/aiwp/business/router.py#L357)|
|[`get`](../../../../frontend/src/core/business-center/api.ts#L1828)|GET `/api/aiwp/v1/business/connector-packages/{package_id}`|[`package_get`](../../../../backend/app/aiwp/business/router.py#L374)|
|[`preview`](../../../../frontend/src/core/business-center/api.ts#L1839)|POST `/api/aiwp/v1/business/connector-packages/preview`|[`package_preview`](../../../../backend/app/aiwp/business/router.py#L342)|
|[`previewStatus`](../../../../frontend/src/core/business-center/api.ts#L1851)|GET `/api/aiwp/v1/business/connector-packages/previews/{preview_id}`|[`package_preview_get`](../../../../backend/app/aiwp/business/router.py#L353)|
|[`register`](../../../../frontend/src/core/business-center/api.ts#L1863)|POST `/api/aiwp/v1/business/connector-packages`|[`package_register`](../../../../backend/app/aiwp/business/router.py#L370)|
|[`review`](../../../../frontend/src/core/business-center/api.ts#L1880)|POST `/api/aiwp/v1/business/connector-packages/{package_id}/review`|[`package_review`](../../../../backend/app/aiwp/business/router.py#L378)|
|[`install`](../../../../frontend/src/core/business-center/api.ts#L1893)|POST `/api/aiwp/v1/business/connector-packages/{package_id}/install`|[`package_install`](../../../../backend/app/aiwp/business/router.py#L382)|
|[`disable`](../../../../frontend/src/core/business-center/api.ts#L1906)|POST `/api/aiwp/v1/business/connector-packages/{package_id}/disable`|[`package_disable`](../../../../backend/app/aiwp/business/router.py#L386)|
|[`previewVersion`](../../../../frontend/src/core/business-center/api.ts#L1919)|POST `/api/aiwp/v1/business/connections/{connection_id}/connector-version-preview`|[`package_version_preview`](../../../../backend/app/aiwp/business/router.py#L390)|
|[`switchVersion`](../../../../frontend/src/core/business-center/api.ts#L1938)|POST `/api/aiwp/v1/business/connections/{connection_id}/connector-version`|[`package_version`](../../../../backend/app/aiwp/business/router.py#L394)|
|[`searchUsers`](../../../../frontend/src/core/business-center/api.ts#L1963)|GET `/api/aiwp/v1/business/directory/users`|[`directory_users`](../../../../backend/app/aiwp/business/router.py#L131)|
|[`searchUsers`](../../../../frontend/src/core/business-center/api.ts#L1975)|GET `/api/v1/admin/users/search`|[`search_users`](../../../../backend/app/gateway/routers/admin_users.py#L70)|

<a id="core-capabilities-hooks-ts"></a>

## core/capabilities/hooks.ts

[`core/capabilities/hooks.ts`](../../../../frontend/src/core/capabilities/hooks.ts) · [能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`useCapabilityCatalog`](../../../../frontend/src/core/capabilities/hooks.ts#L26)|GET `/api/capabilities/catalog`|[`catalog`](../../../../backend/app/gateway/routers/capabilities.py#L27)|
|[`useInstallCapability`](../../../../frontend/src/core/capabilities/hooks.ts#L37)|POST `/api/capabilities/installations`|[`install`](../../../../backend/app/gateway/routers/capabilities.py#L37)|
|[`installationQuery`](../../../../frontend/src/core/capabilities/hooks.ts#L60)|GET `/api/capabilities/installations/{adapter}`|[`installations`](../../../../backend/app/gateway/routers/capabilities.py#L32)|

<a id="core-channels-api-ts"></a>

## core/channels/api.ts

[`core/channels/api.ts`](../../../../frontend/src/core/channels/api.ts) · [渠道连接、授权轮询与来源标识](../modules/channels.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`listChannelProviders`](../../../../frontend/src/core/channels/api.ts#L21)|GET `/api/channels/providers`|[`get_channel_providers`](../../../../backend/app/gateway/routers/channel_connections.py#L545)|
|[`listChannelConnections`](../../../../frontend/src/core/channels/api.ts#L32)|GET `/api/channels/connections`|[`get_channel_connections`](../../../../backend/app/gateway/routers/channel_connections.py#L575)|
|[`connectChannelProvider`](../../../../frontend/src/core/channels/api.ts#L46)|POST `/api/channels/{provider}/connect`|[`connect_channel_provider`](../../../../backend/app/gateway/routers/channel_connections.py#L647)|
|[`configureChannelProvider`](../../../../frontend/src/core/channels/api.ts#L63)|POST `/api/channels/{provider}/runtime-config`|[`configure_channel_provider_runtime`](../../../../backend/app/gateway/routers/channel_connections.py#L682)|
|[`disconnectChannelConnection`](../../../../frontend/src/core/channels/api.ts#L83)|DELETE `/api/channels/connections/{connection_id}`|[`disconnect_channel_connection`](../../../../backend/app/gateway/routers/channel_connections.py#L585)|
|[`disconnectChannelProvider`](../../../../frontend/src/core/channels/api.ts#L98)|DELETE `/api/channels/{provider}/runtime-config`|[`disconnect_channel_provider_runtime`](../../../../backend/app/gateway/routers/channel_connections.py#L601)|
|[`startWechatQRLogin`](../../../../frontend/src/core/channels/api.ts#L112)|POST `/api/channels/wechat/qr-login`|[`start_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L795)|
|[`pollWechatQRLogin`](../../../../frontend/src/core/channels/api.ts#L125)|POST `/api/channels/wechat/qr-login/{session_id}/poll`|[`poll_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L806)|
|[`cancelWechatQRLogin`](../../../../frontend/src/core/channels/api.ts#L144)|DELETE `/api/channels/wechat/qr-login/{session_id}`|[`cancel_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L825)|

<a id="core-conversation-metrics-api-ts"></a>

## core/conversation-metrics/api.ts

[`core/conversation-metrics/api.ts`](../../../../frontend/src/core/conversation-metrics/api.ts) · [用量、上下文占用与用户反馈](../modules/metrics.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchMetricsCapability`](../../../../frontend/src/core/conversation-metrics/api.ts#L303)|GET `/api/features`|[`list_features`](../../../../backend/app/gateway/routers/features.py#L137)|
|[`readMetrics`](../../../../frontend/src/core/conversation-metrics/api.ts#L329)|GET `/api/aiwp/v1/threads/{thread_id}/metrics`|[`summary`](../../../../backend/app/aiwp/conversation_metrics/router.py#L52)|
|[`readMetrics`](../../../../frontend/src/core/conversation-metrics/api.ts#L329)|GET `/api/aiwp/v1/threads/{thread_id}/turn-metrics`|[`turns`](../../../../backend/app/aiwp/conversation_metrics/router.py#L59)|
|[`readMetrics`](../../../../frontend/src/core/conversation-metrics/api.ts#L329)|GET `/api/aiwp/v1/threads/{thread_id}/turns/{turn_id}/metrics`|[`turn`](../../../../backend/app/aiwp/conversation_metrics/router.py#L64)|
|[`readMetrics`](../../../../frontend/src/core/conversation-metrics/api.ts#L329)|GET `/api/aiwp/v1/threads/{thread_id}/turns/{turn_id}/metric-attempts`|[`attempts`](../../../../backend/app/aiwp/conversation_metrics/router.py#L69)|

<a id="core-conversation-metrics-hooks-ts"></a>

## core/conversation-metrics/hooks.ts

[`core/conversation-metrics/hooks.ts`](../../../../frontend/src/core/conversation-metrics/hooks.ts) · [用量、上下文占用与用户反馈](../modules/metrics.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`queryFn`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L128)|GET `/api/threads/{thread_id}/token-usage`|[`thread_token_usage`](../../../../backend/app/gateway/routers/thread_runs.py#L1880)|

<a id="core-data-agent-api-ts"></a>

## core/data-agent/api.ts

[`core/data-agent/api.ts`](../../../../frontend/src/core/data-agent/api.ts) · [Data Agent，从勾选数据库到报告证据](../modules/data-agent.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`capabilities`](../../../../frontend/src/core/data-agent/api.ts#L164)|GET `/api/aiwp/v1/data-analysis/capabilities`|[`capabilities`](../../../../backend/app/aiwp/data_agent/router.py#L97)|
|[`listStarterPrompts`](../../../../frontend/src/core/data-agent/api.ts#L177)|POST `/api/aiwp/v1/data-analysis/starter-prompts`|[`starter_prompts`](../../../../backend/app/aiwp/data_agent/router.py#L104)|
|[`listContexts`](../../../../frontend/src/core/data-agent/api.ts#L204)|GET `/api/aiwp/v1/data-sources/{source_id}/analysis-contexts`|[`contexts`](../../../../backend/app/aiwp/data_agent/router.py#L108)|
|[`prepareContext`](../../../../frontend/src/core/data-agent/api.ts#L223)|POST `/api/aiwp/v1/data-sources/{source_id}/analysis-contexts/prepare`|[`prepare`](../../../../backend/app/aiwp/data_agent/router.py#L121)|
|[`scanJob`](../../../../frontend/src/core/data-agent/api.ts#L235)|GET `/api/aiwp/v1/data-source-scan-jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/data_agent/router.py#L125)|
|[`contextSchema`](../../../../frontend/src/core/data-agent/api.ts#L256)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/schema`|[`schema_view`](../../../../backend/app/aiwp/data_agent/router.py#L129)|
|[`getPolicy`](../../../../frontend/src/core/data-agent/api.ts#L274)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/policy`|[`policy_get`](../../../../backend/app/aiwp/data_agent/router.py#L146)|
|[`putPolicy`](../../../../frontend/src/core/data-agent/api.ts#L287)|PUT `/api/aiwp/v1/data-analysis-contexts/{context_id}/policy`|[`policy_put`](../../../../backend/app/aiwp/data_agent/router.py#L150)|
|[`getSnapshotDiff`](../../../../frontend/src/core/data-agent/api.ts#L302)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/snapshots/{snapshot_id}/diff`|[`snapshot_diff`](../../../../backend/app/aiwp/data_agent/router.py#L154)|
|[`getAnnotations`](../../../../frontend/src/core/data-agent/api.ts#L321)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/annotations`|[`annotations_get`](../../../../backend/app/aiwp/data_agent/router.py#L158)|
|[`patchAnnotations`](../../../../frontend/src/core/data-agent/api.ts#L340)|PATCH `/api/aiwp/v1/data-analysis-contexts/{context_id}/annotations`|[`annotations_patch`](../../../../backend/app/aiwp/data_agent/router.py#L169)|
|[`getThreadBindings`](../../../../frontend/src/core/data-agent/api.ts#L365)|GET `/api/threads/{thread_id}/data-sources`|[`binding_get`](../../../../backend/app/aiwp/data_agent/router.py#L217)|
|[`putThreadBindings`](../../../../frontend/src/core/data-agent/api.ts#L379)|PUT `/api/threads/{thread_id}/data-sources`|[`binding_put`](../../../../backend/app/aiwp/data_agent/router.py#L222)|
|[`getRunSnapshot`](../../../../frontend/src/core/data-agent/api.ts#L394)|GET `/api/threads/{thread_id}/runs/{run_id}/data-analysis`|[`run_get`](../../../../backend/app/aiwp/data_agent/router.py#L227)|
|[`listThreadQueries`](../../../../frontend/src/core/data-agent/api.ts#L422)|GET `/api/threads/{thread_id}/data-queries`|[`queries_get`](../../../../backend/app/aiwp/data_agent/router.py#L239)|
|[`getThreadQuery`](../../../../frontend/src/core/data-agent/api.ts#L436)|GET `/api/threads/{thread_id}/data-queries/{query_id}`|[`query_get`](../../../../backend/app/aiwp/data_agent/router.py#L249)|
|[`get`](../../../../frontend/src/core/data-agent/api.ts#L455)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context`|[`get`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L73)|
|[`save`](../../../../frontend/src/core/data-agent/api.ts#L469)|PUT `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context`|[`put`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L77)|
|[`listVersions`](../../../../frontend/src/core/data-agent/api.ts#L487)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/versions`|[`versions`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L81)|
|[`getVersion`](../../../../frontend/src/core/data-agent/api.ts#L501)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/versions/{version_id}`|[`version`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L85)|
|[`listAssets`](../../../../frontend/src/core/data-agent/api.ts#L517)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets`|[`assets`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L131)|
|[`getAsset`](../../../../frontend/src/core/data-agent/api.ts#L531)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}`|[`asset`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L136)|
|[`uploadAsset`](../../../../frontend/src/core/data-agent/api.ts#L547)|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets`|[`upload`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L93)|
|[`retryAsset`](../../../../frontend/src/core/data-agent/api.ts#L562)|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}/retry`|[`retry`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L141)|
|[`deleteAsset`](../../../../frontend/src/core/data-agent/api.ts#L578)|DELETE `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}`|[`delete`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L146)|
|[`assetText`](../../../../frontend/src/core/data-agent/api.ts#L599)|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}/text`|[`text`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L152)|
|[`preview`](../../../../frontend/src/core/data-agent/api.ts#L617)|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/preview`|[`preview`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L89)|
|[`runSources`](../../../../frontend/src/core/data-agent/api.ts#L637)|GET `/api/threads/{thread_id}/runs/{run_id}/business-context-sources`|[`sources`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L164)|

<a id="core-data-agent-exports-ts"></a>

## core/data-agent/exports.ts

[`core/data-agent/exports.ts`](../../../../frontend/src/core/data-agent/exports.ts) · [Data Agent，从勾选数据库到报告证据](../modules/data-agent.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`downloadDataQueryExport`](../../../../frontend/src/core/data-agent/exports.ts#L183)|GET `/api/threads/{thread_id}/data-queries/{query_id}/export`|[`query_export`](../../../../backend/app/aiwp/data_agent/router.py#L180)|

<a id="core-data-sources-api-ts"></a>

## core/data-sources/api.ts

[`core/data-sources/api.ts`](../../../../frontend/src/core/data-sources/api.ts) · [数据源工作台与只读 SQL](../modules/sources.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`types`](../../../../frontend/src/core/data-sources/api.ts#L154)|GET `/api/aiwp/v1/data-source-types`|[`types`](../../../../backend/app/aiwp/data_sources/router.py#L73)|
|[`list`](../../../../frontend/src/core/data-sources/api.ts#L177)|GET `/api/aiwp/v1/data-sources`|[`listing`](../../../../backend/app/aiwp/data_sources/router.py#L77)|
|[`create`](../../../../frontend/src/core/data-sources/api.ts#L190)|POST `/api/aiwp/v1/data-sources`|[`create`](../../../../backend/app/aiwp/data_sources/router.py#L91)|
|[`get`](../../../../frontend/src/core/data-sources/api.ts#L202)|GET `/api/aiwp/v1/data-sources/{source_id}`|[`detail`](../../../../backend/app/aiwp/data_sources/router.py#L96)|
|[`patch`](../../../../frontend/src/core/data-sources/api.ts#L210)|PATCH `/api/aiwp/v1/data-sources/{source_id}`|[`patch`](../../../../backend/app/aiwp/data_sources/router.py#L100)|
|[`remove`](../../../../frontend/src/core/data-sources/api.ts#L232)|DELETE `/api/aiwp/v1/data-sources/{source_id}`|[`delete`](../../../../backend/app/aiwp/data_sources/router.py#L105)|
|[`testDraft`](../../../../frontend/src/core/data-sources/api.ts#L248)|POST `/api/aiwp/v1/data-source-tests`|[`unsaved_test`](../../../../backend/app/aiwp/data_sources/router.py#L111)|
|[`test`](../../../../frontend/src/core/data-sources/api.ts#L265)|POST `/api/aiwp/v1/data-sources/{source_id}/test`|[`saved_test`](../../../../backend/app/aiwp/data_sources/router.py#L115)|
|[`enable`](../../../../frontend/src/core/data-sources/api.ts#L279)|POST `/api/aiwp/v1/data-sources/{source_id}/enable`|[`lifecycle_route`](../../../../backend/app/aiwp/data_sources/router.py#L118)|
|[`disable`](../../../../frontend/src/core/data-sources/api.ts#L293)|POST `/api/aiwp/v1/data-sources/{source_id}/disable`|[`lifecycle_route`](../../../../backend/app/aiwp/data_sources/router.py#L118)|
|[`replacePassword`](../../../../frontend/src/core/data-sources/api.ts#L308)|POST `/api/aiwp/v1/data-sources/{source_id}/credentials/replace`|[`replace`](../../../../backend/app/aiwp/data_sources/router.py#L129)|
|[`revealPassword`](../../../../frontend/src/core/data-sources/api.ts#L326)|POST `/api/aiwp/v1/data-sources/{source_id}/credentials/reveal`|[`reveal`](../../../../backend/app/aiwp/data_sources/router.py#L134)|
|[`uploadSqliteFile`](../../../../frontend/src/core/data-sources/api.ts#L345)|POST `/api/aiwp/v1/data-sources/{source_id}/sqlite-file`|[`upload`](../../../../backend/app/aiwp/data_sources/router.py#L138)|
|[`databases`](../../../../frontend/src/core/data-sources/api.ts#L359)|GET `/api/aiwp/v1/data-sources/{source_id}/databases`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|
|[`schemas`](../../../../frontend/src/core/data-sources/api.ts#L372)|GET `/api/aiwp/v1/data-sources/{source_id}/schemas`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|
|[`objects`](../../../../frontend/src/core/data-sources/api.ts#L385)|GET `/api/aiwp/v1/data-sources/{source_id}/objects`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|
|[`object`](../../../../frontend/src/core/data-sources/api.ts#L398)|GET `/api/aiwp/v1/data-sources/{source_id}/object`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|
|[`preview`](../../../../frontend/src/core/data-sources/api.ts#L411)|POST `/api/aiwp/v1/data-sources/{source_id}/preview`|[`preview`](../../../../backend/app/aiwp/data_sources/router.py#L167)|
|[`query`](../../../../frontend/src/core/data-sources/api.ts#L431)|POST `/api/aiwp/v1/data-sources/{source_id}/queries`|[`query`](../../../../backend/app/aiwp/data_sources/router.py#L171)|
|[`queryStatus`](../../../../frontend/src/core/data-sources/api.ts#L443)|GET `/api/aiwp/v1/data-source-queries/{query_id}`|[`status`](../../../../backend/app/aiwp/data_sources/router.py#L175)|
|[`queryRows`](../../../../frontend/src/core/data-sources/api.ts#L445)|GET `/api/aiwp/v1/data-source-queries/{query_id}/rows`|[`rows`](../../../../backend/app/aiwp/data_sources/router.py#L179)|
|[`cancelQuery`](../../../../frontend/src/core/data-sources/api.ts#L468)|POST `/api/aiwp/v1/data-source-queries/{query_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/data_sources/router.py#L183)|
|[`releaseResult`](../../../../frontend/src/core/data-sources/api.ts#L485)|DELETE `/api/aiwp/v1/data-source-queries/{query_id}/result`|[`release`](../../../../backend/app/aiwp/data_sources/router.py#L189)|
|[`storage`](../../../../frontend/src/core/data-sources/api.ts#L506)|GET `/api/aiwp/v1/data-source-storage`|[`storage`](../../../../backend/app/aiwp/data_sources/router.py#L197)|

<a id="core-extensions-api-ts"></a>

## core/extensions/api.ts

[`core/extensions/api.ts`](../../../../frontend/src/core/extensions/api.ts) · [前端插件怎样获得一个页面和一组动作](../modules/extensions.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchFrontendExtensions`](../../../../frontend/src/core/extensions/api.ts#L24)|GET `/api/plugins`|[`list_plugins`](../../../../backend/app/gateway/routers/plugins.py#L27)|

<a id="core-extensions-services-ts"></a>

## core/extensions/services.ts

[`core/extensions/services.ts`](../../../../frontend/src/core/extensions/services.ts) · [前端插件怎样获得一个页面和一组动作](../modules/extensions.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`bindFrontendServices`](../../../../frontend/src/core/extensions/services.ts#L16)|POST `/api/plugins/{namespace}/actions/{action_name}`|[`invoke_plugin_action`](../../../../backend/app/gateway/routers/plugins.py#L94)|

<a id="core-features-api-ts"></a>

## core/features/api.ts

[`core/features/api.ts`](../../../../frontend/src/core/features/api.ts) · [从地址栏到工作区首屏](../core/shell.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchFeatures`](../../../../frontend/src/core/features/api.ts#L107)|GET `/api/features`|[`list_features`](../../../../backend/app/gateway/routers/features.py#L137)|

<a id="core-input-polish-api-ts"></a>

## core/input-polish/api.ts

[`core/input-polish/api.ts`](../../../../frontend/src/core/input-polish/api.ts) · [从输入文字到可重试的提交](../modules/composer.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`polishInputDraft`](../../../../frontend/src/core/input-polish/api.ts#L20)|POST `/api/input-polish`|[`polish_input`](../../../../backend/app/gateway/routers/input_polish.py#L68)|

<a id="core-integrations-lark-api-ts"></a>

## core/integrations/lark/api.ts

[`core/integrations/lark/api.ts`](../../../../frontend/src/core/integrations/lark/api.ts) · [能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadLarkIntegrationStatus`](../../../../frontend/src/core/integrations/lark/api.ts#L54)|GET `/api/integrations/lark/status`|[`get_lark_status`](../../../../backend/app/gateway/routers/integrations.py#L263)|
|[`installLarkIntegration`](../../../../frontend/src/core/integrations/lark/api.ts#L68)|POST `/api/integrations/lark/install`|[`install_lark`](../../../../backend/app/gateway/routers/integrations.py#L273)|
|[`startLarkAuthorization`](../../../../frontend/src/core/integrations/lark/api.ts#L87)|POST `/api/integrations/lark/auth/start`|[`start_lark_browser_auth`](../../../../backend/app/gateway/routers/integrations.py#L377)|
|[`startLarkConfiguration`](../../../../frontend/src/core/integrations/lark/api.ts#L109)|POST `/api/integrations/lark/config/start`|[`start_lark_app_config`](../../../../backend/app/gateway/routers/integrations.py#L307)|
|[`completeLarkConfiguration`](../../../../frontend/src/core/integrations/lark/api.ts#L131)|POST `/api/integrations/lark/config/complete`|[`complete_lark_app_config`](../../../../backend/app/gateway/routers/integrations.py#L327)|
|[`setLarkAppCredentials`](../../../../frontend/src/core/integrations/lark/api.ts#L154)|POST `/api/integrations/lark/config/credentials`|[`switch_lark_app_credentials`](../../../../backend/app/gateway/routers/integrations.py#L354)|
|[`completeLarkAuthorization`](../../../../frontend/src/core/integrations/lark/api.ts#L177)|POST `/api/integrations/lark/auth/complete`|[`complete_lark_browser_auth`](../../../../backend/app/gateway/routers/integrations.py#L402)|

<a id="core-knowledge-center-api-ts"></a>

## core/knowledge/center-api.ts

[`core/knowledge/center-api.ts`](../../../../frontend/src/core/knowledge/center-api.ts) · [知识库管理、聊天范围和可点击引用](../modules/knowledge.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`meta`](../../../../frontend/src/core/knowledge/center-api.ts#L92)|GET `/api/aiwp/v1/knowledge-center/meta`|[`meta`](../../../../backend/app/aiwp/knowledge_center/router.py#L211)|
|[`bases`](../../../../frontend/src/core/knowledge/center-api.ts#L99)|GET `/api/aiwp/v1/knowledge-center/bases`|[`bases`](../../../../backend/app/aiwp/knowledge_center/router.py#L223)|
|[`base`](../../../../frontend/src/core/knowledge/center-api.ts#L102)|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`get_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L239)|
|[`createBase`](../../../../frontend/src/core/knowledge/center-api.ts#L107)|POST `/api/aiwp/v1/knowledge-center/bases`|[`create_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L234)|
|[`updateBase`](../../../../frontend/src/core/knowledge/center-api.ts#L112)|PATCH `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`patch_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L243)|
|[`deleteBase`](../../../../frontend/src/core/knowledge/center-api.ts#L117)|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`delete_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L247)|
|[`documents`](../../../../frontend/src/core/knowledge/center-api.ts#L120)|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents`|[`documents`](../../../../backend/app/aiwp/knowledge_center/router.py#L252)|
|[`document`](../../../../frontend/src/core/knowledge/center-api.ts#L127)|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`get_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L289)|
|[`upload`](../../../../frontend/src/core/knowledge/center-api.ts#L136)|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/upload`|[`upload`](../../../../backend/app/aiwp/knowledge_center/router.py#L256)|
|[`updateDocument`](../../../../frontend/src/core/knowledge/center-api.ts#L143)|PATCH `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`patch_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L293)|
|[`reprocessDocument`](../../../../frontend/src/core/knowledge/center-api.ts#L156)|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}/reprocess`|[`reprocess`](../../../../backend/app/aiwp/knowledge_center/router.py#L297)|
|[`deleteDocument`](../../../../frontend/src/core/knowledge/center-api.ts#L161)|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`delete_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L302)|
|[`grants`](../../../../frontend/src/core/knowledge/center-api.ts#L166)|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants`|[`grants`](../../../../backend/app/aiwp/knowledge_center/router.py#L307)|
|[`grant`](../../../../frontend/src/core/knowledge/center-api.ts#L176)|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants`|[`grant`](../../../../backend/app/aiwp/knowledge_center/router.py#L311)|
|[`revoke`](../../../../frontend/src/core/knowledge/center-api.ts#L182)|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants/{grant_id}`|[`revoke`](../../../../backend/app/aiwp/knowledge_center/router.py#L315)|
|[`job`](../../../../frontend/src/core/knowledge/center-api.ts#L188)|GET `/api/aiwp/v1/knowledge-center/jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/knowledge_center/router.py#L320)|
|[`retryJob`](../../../../frontend/src/core/knowledge/center-api.ts#L190)|POST `/api/aiwp/v1/knowledge-center/jobs/{job_id}/retry`|[`retry`](../../../../backend/app/aiwp/knowledge_center/router.py#L324)|
|[`provider`](../../../../frontend/src/core/knowledge/center-api.ts#L192)|GET `/api/aiwp/v1/knowledge-center/providers/{provider_id}`|[`get_provider`](../../../../backend/app/aiwp/knowledge_center/router.py#L215)|
|[`checkProvider`](../../../../frontend/src/core/knowledge/center-api.ts#L197)|POST `/api/aiwp/v1/knowledge-center/providers/{provider_id}/health-check`|[`check_provider`](../../../../backend/app/aiwp/knowledge_center/router.py#L219)|
|[`search`](../../../../frontend/src/core/knowledge/center-api.ts#L203)|POST `/api/aiwp/v1/knowledge-center/retrieval/search`|[`search`](../../../../backend/app/aiwp/knowledge_center/router.py#L328)|
|[`source`](../../../../frontend/src/core/knowledge/center-api.ts#L214)|GET `/api/aiwp/v1/knowledge-center/sources/{source_handle}`|[`source`](../../../../backend/app/aiwp/knowledge_center/router.py#L332)|
|[`trace`](../../../../frontend/src/core/knowledge/center-api.ts#L216)|GET `/api/aiwp/v1/knowledge-center/retrieval/traces/{search_id}`|[`trace`](../../../../backend/app/aiwp/knowledge_center/router.py#L338)|

<a id="core-knowledge-scope-api-ts"></a>

## core/knowledge/scope-api.ts

[`core/knowledge/scope-api.ts`](../../../../frontend/src/core/knowledge/scope-api.ts) · [知识库管理、聊天范围和可点击引用](../modules/knowledge.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`listRetrievalCatalogDatasets`](../../../../frontend/src/core/knowledge/scope-api.ts#L43)|GET `/api/knowledge/retrieval-catalog/datasets`|[`list_retrieval_catalog_datasets`](../../../../backend/app/gateway/routers/knowledge.py#L115)|
|[`listRetrievalCatalogDocuments`](../../../../frontend/src/core/knowledge/scope-api.ts#L50)|GET `/api/knowledge/retrieval-catalog/datasets/{dataset_id}/documents`|[`list_retrieval_catalog_documents`](../../../../backend/app/gateway/routers/knowledge.py#L160)|

<a id="core-mcp-api-ts"></a>

## core/mcp/api.ts

[`core/mcp/api.ts`](../../../../frontend/src/core/mcp/api.ts) · [能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadMCPConfig`](../../../../frontend/src/core/mcp/api.ts#L77)|GET `/api/mcp/config`|[`get_mcp_configuration`](../../../../backend/app/gateway/routers/mcp.py#L1151)|
|[`loadMCPConfig`](../../../../frontend/src/core/mcp/api.ts#L77)|GET `/api/mcp/personal/config`|[`get_configuration`](../../../../backend/app/gateway/routers/personal_mcp.py#L120)|
|[`updateMCPConfig`](../../../../frontend/src/core/mcp/api.ts#L90)|PUT `/api/mcp/config`|[`update_mcp_configuration`](../../../../backend/app/gateway/routers/mcp.py#L1515)|
|[`createMCPServers`](../../../../frontend/src/core/mcp/api.ts#L128)|POST `/api/mcp/config/servers`|[`create_mcp_servers`](../../../../backend/app/gateway/routers/mcp.py#L1576)|
|[`createMCPServers`](../../../../frontend/src/core/mcp/api.ts#L128)|POST `/api/mcp/personal/config/servers`|[`create_servers`](../../../../backend/app/gateway/routers/personal_mcp.py#L135)|
|[`updateMCPServer`](../../../../frontend/src/core/mcp/api.ts#L140)|PUT `/api/mcp/config/server`|[`update_mcp_server`](../../../../backend/app/gateway/routers/mcp.py#L1598)|
|[`updateMCPServer`](../../../../frontend/src/core/mcp/api.ts#L140)|PUT `/api/mcp/personal/config/server`|[`update_server`](../../../../backend/app/gateway/routers/personal_mcp.py#L140)|
|[`deleteMCPServer`](../../../../frontend/src/core/mcp/api.ts#L153)|DELETE `/api/mcp/config/servers/{server_name:path}`|[`delete_mcp_server`](../../../../backend/app/gateway/routers/mcp.py#L1623)|
|[`deleteMCPServer`](../../../../frontend/src/core/mcp/api.ts#L153)|DELETE `/api/mcp/personal/config/servers/{server_name:path}`|[`delete_server`](../../../../backend/app/gateway/routers/personal_mcp.py#L150)|
|[`updateMCPServerState`](../../../../frontend/src/core/mcp/api.ts#L165)|PATCH `/api/mcp/config`|[`update_mcp_server_state`](../../../../backend/app/gateway/routers/mcp.py#L1646)|
|[`updateMCPServerState`](../../../../frontend/src/core/mcp/api.ts#L165)|PATCH `/api/mcp/personal/config`|[`update_state`](../../../../backend/app/gateway/routers/personal_mcp.py#L145)|
|[`loadMCPOAuthStatuses`](../../../../frontend/src/core/mcp/api.ts#L191)|GET `/api/mcp/oauth/status`|[`oauth_status`](../../../../backend/app/gateway/routers/mcp_oauth.py#L162)|
|[`startMCPOAuth`](../../../../frontend/src/core/mcp/api.ts#L212)|POST `/api/mcp/oauth/start`|[`start_oauth`](../../../../backend/app/gateway/routers/mcp_oauth.py#L131)|
|[`disconnectMCPOAuth`](../../../../frontend/src/core/mcp/api.ts#L244)|DELETE `/api/mcp/oauth/connections/{scope}/{server_name:path}`|[`disconnect_oauth`](../../../../backend/app/gateway/routers/mcp_oauth.py#L174)|

<a id="core-memory-api-ts"></a>

## core/memory/api.ts

[`core/memory/api.ts`](../../../../frontend/src/core/memory/api.ts) · [设置、记忆和通知](../modules/settings.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadMemory`](../../../../frontend/src/core/memory/api.ts#L85)|GET `/api/memory`|[`get_memory`](../../../../backend/app/gateway/routers/memory.py#L263)|
|[`clearMemory`](../../../../frontend/src/core/memory/api.ts#L90)|DELETE `/api/memory`|[`clear_memory`](../../../../backend/app/gateway/routers/memory.py#L361)|
|[`deleteMemoryFact`](../../../../frontend/src/core/memory/api.ts#L97)|DELETE `/api/memory/facts/{fact_id}`|[`delete_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L431)|
|[`exportMemory`](../../../../frontend/src/core/memory/api.ts#L107)|GET `/api/memory/export`|[`export_memory`](../../../../backend/app/gateway/routers/memory.py#L504)|
|[`importMemory`](../../../../frontend/src/core/memory/api.ts#L112)|POST `/api/memory/import`|[`import_memory`](../../../../backend/app/gateway/routers/memory.py#L525)|
|[`createMemoryFact`](../../../../frontend/src/core/memory/api.ts#L125)|POST `/api/memory/facts`|[`create_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L392)|
|[`updateMemoryFact`](../../../../frontend/src/core/memory/api.ts#L139)|PATCH `/api/memory/facts/{fact_id}`|[`update_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L465)|

<a id="core-model-connections-api-ts"></a>

## core/model-connections/api.ts

[`core/model-connections/api.ts`](../../../../frontend/src/core/model-connections/api.ts) · [模型连接、目录和会话设置](../modules/models.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`providers`](../../../../frontend/src/core/model-connections/api.ts#L70)|GET `/api/aiwp/v1/providers`|[`list_providers`](../../../../backend/app/aiwp/router.py#L73)|
|[`list`](../../../../frontend/src/core/model-connections/api.ts#L94)|GET `/api/aiwp/v1/connections`|[`connections`](../../../../backend/app/aiwp/router.py#L77)|
|[`get`](../../../../frontend/src/core/model-connections/api.ts#L102)|GET `/api/aiwp/v1/connections/{connection_id}`|[`detail`](../../../../backend/app/aiwp/router.py#L97)|
|[`create`](../../../../frontend/src/core/model-connections/api.ts#L104)|POST `/api/aiwp/v1/connections`|[`create`](../../../../backend/app/aiwp/router.py#L90)|
|[`patch`](../../../../frontend/src/core/model-connections/api.ts#L116)|PATCH `/api/aiwp/v1/connections/{connection_id}`|[`patch`](../../../../backend/app/aiwp/router.py#L101)|
|[`verify`](../../../../frontend/src/core/model-connections/api.ts#L118)|POST `/api/aiwp/v1/connections/{connection_id}/verify`|[`verify`](../../../../backend/app/aiwp/router.py#L105)|
|[`discover`](../../../../frontend/src/core/model-connections/api.ts#L125)|POST `/api/aiwp/v1/connections/{connection_id}/discover`|[`discover`](../../../../backend/app/aiwp/router.py#L114)|
|[`test`](../../../../frontend/src/core/model-connections/api.ts#L138)|POST `/api/aiwp/v1/connections/{connection_id}/capability-tests`|[`test`](../../../../backend/app/aiwp/router.py#L120)|
|[`job`](../../../../frontend/src/core/model-connections/api.ts#L149)|GET `/api/aiwp/v1/validation-jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/router.py#L127)|
|[`cancel`](../../../../frontend/src/core/model-connections/api.ts#L156)|POST `/api/aiwp/v1/validation-jobs/{job_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/router.py#L131)|
|[`addDraftModel`](../../../../frontend/src/core/model-connections/api.ts#L169)|POST `/api/aiwp/v1/models`|[`model`](../../../../backend/app/aiwp/router.py#L155)|
|[`enable`](../../../../frontend/src/core/model-connections/api.ts#L187)|POST `/api/aiwp/v1/models`|[`model`](../../../../backend/app/aiwp/router.py#L155)|
|[`embeddingModels`](../../../../frontend/src/core/model-connections/api.ts#L200)|GET `/api/aiwp/v1/models/embedding`|[`embedding_models`](../../../../backend/app/aiwp/router.py#L159)|
|[`modelPatch`](../../../../frontend/src/core/model-connections/api.ts#L224)|PATCH `/api/aiwp/v1/models/{profile_id}`|[`model_patch`](../../../../backend/app/aiwp/router.py#L164)|
|[`modelRevoke`](../../../../frontend/src/core/model-connections/api.ts#L231)|POST `/api/aiwp/v1/models/{profile_id}/revoke`|[`model_revoke`](../../../../backend/app/aiwp/router.py#L168)|
|[`credentials`](../../../../frontend/src/core/model-connections/api.ts#L243)|POST `/api/aiwp/v1/connections/{connection_id}/credentials/replace`|[`credentials`](../../../../backend/app/aiwp/router.py#L135)|
|[`reveal`](../../../../frontend/src/core/model-connections/api.ts#L250)|POST `/api/aiwp/v1/connections/{connection_id}/credentials/reveal`|[`reveal`](../../../../backend/app/aiwp/router.py#L139)|
|[`revoke`](../../../../frontend/src/core/model-connections/api.ts#L257)|POST `/api/aiwp/v1/connections/{connection_id}/revoke`|[`revoke`](../../../../backend/app/aiwp/router.py#L146)|
|[`delete`](../../../../frontend/src/core/model-connections/api.ts#L264)|DELETE `/api/aiwp/v1/connections/{connection_id}`|[`delete`](../../../../backend/app/aiwp/router.py#L150)|
|[`get`](../../../../frontend/src/core/model-connections/api.ts#L274)|GET `/api/threads/{thread_id}/model-settings`|[`get`](../../../../backend/app/aiwp/thread_settings.py#L137)|
|[`save`](../../../../frontend/src/core/model-connections/api.ts#L288)|PUT `/api/threads/{thread_id}/model-settings`|[`put`](../../../../backend/app/aiwp/thread_settings.py#L143)|
|[`loadLastUsedModel`](../../../../frontend/src/core/model-connections/api.ts#L302)|GET `/api/v1/auth/preferences`|[`get_preferences`](../../../../backend/app/gateway/routers/user_preferences.py#L70)|

<a id="core-models-api-ts"></a>

## core/models/api.ts

[`core/models/api.ts`](../../../../frontend/src/core/models/api.ts) · [模型连接、目录和会话设置](../modules/models.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadModels`](../../../../frontend/src/core/models/api.ts#L21)|GET `/api/models`|[`list_models`](../../../../backend/app/gateway/routers/models.py#L112)|

<a id="core-models-management-ts"></a>

## core/models/management.ts

[`core/models/management.ts`](../../../../frontend/src/core/models/management.ts) · [模型连接、目录和会话设置](../modules/models.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadManagedModels`](../../../../frontend/src/core/models/management.ts#L59)|GET `/api/managed-models`|[`list_managed_models`](../../../../backend/app/gateway/routers/managed_models.py#L38)|
|[`saveManagedModel`](../../../../frontend/src/core/models/management.ts#L66)|PUT `/api/managed-models`|[`save_model`](../../../../backend/app/gateway/routers/managed_models.py#L75)|
|[`testManagedModel`](../../../../frontend/src/core/models/management.ts#L68)|POST `/api/managed-models/test`|[`test_model`](../../../../backend/app/gateway/routers/managed_models.py#L104)|

<a id="core-org-api-ts"></a>

## core/org/api.ts

[`core/org/api.ts`](../../../../frontend/src/core/org/api.ts) · [智能组织、任务看板和人工决定](../modules/org.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`meta`](../../../../frontend/src/core/org/api.ts#L327)|GET `/api/aiwp/v1/org/meta`|[`get_meta`](../../../../backend/app/aiwp/organization/router_tasks.py#L22)|
|[`listGrantSubjects`](../../../../frontend/src/core/org/api.ts#L342)|GET `/api/aiwp/v1/org/grant-subjects`|[`grant_subjects`](../../../../backend/app/aiwp/organization/router_catalog.py#L38)|
|[`listUnits`](../../../../frontend/src/core/org/api.ts#L353)|GET `/api/aiwp/v1/org/units`|[`list_units`](../../../../backend/app/aiwp/organization/router_units.py#L21)|
|[`createUnit`](../../../../frontend/src/core/org/api.ts#L361)|POST `/api/aiwp/v1/org/units`|[`create_unit`](../../../../backend/app/aiwp/organization/router_units.py#L25)|
|[`patchUnit`](../../../../frontend/src/core/org/api.ts#L372)|PATCH `/api/aiwp/v1/org/units/{unit_id}`|[`patch_unit`](../../../../backend/app/aiwp/organization/router_units.py#L29)|
|[`deleteUnit`](../../../../frontend/src/core/org/api.ts#L388)|DELETE `/api/aiwp/v1/org/units/{unit_id}`|[`delete_unit`](../../../../backend/app/aiwp/organization/router_units.py#L33)|
|[`listUnitMembers`](../../../../frontend/src/core/org/api.ts#L396)|GET `/api/aiwp/v1/org/units/{unit_id}/members`|[`list_members`](../../../../backend/app/aiwp/organization/router_units.py#L38)|
|[`upsertUnitMember`](../../../../frontend/src/core/org/api.ts#L410)|POST `/api/aiwp/v1/org/units/{unit_id}/members`|[`put_member`](../../../../backend/app/aiwp/organization/router_units.py#L42)|
|[`removeUnitMember`](../../../../frontend/src/core/org/api.ts#L427)|DELETE `/api/aiwp/v1/org/units/{unit_id}/members/{user_id}`|[`remove_member`](../../../../backend/app/aiwp/organization/router_units.py#L46)|
|[`listRoles`](../../../../frontend/src/core/org/api.ts#L441)|GET `/api/aiwp/v1/org/roles`|[`list_assets`](../../../../backend/app/aiwp/organization/router_catalog.py#L49)|
|[`getRole`](../../../../frontend/src/core/org/api.ts#L455)|GET `/api/aiwp/v1/org/roles/{identifier}`|[`get_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L65)|
|[`createRole`](../../../../frontend/src/core/org/api.ts#L464)|POST `/api/aiwp/v1/org/roles`|[`create_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L61)|
|[`importRoleFromAgent`](../../../../frontend/src/core/org/api.ts#L474)|POST `/api/aiwp/v1/org/roles/import-from-agent`|[`import_role`](../../../../backend/app/aiwp/organization/router_catalog.py#L28)|
|[`patchRole`](../../../../frontend/src/core/org/api.ts#L490)|PATCH `/api/aiwp/v1/org/roles/{identifier}`|[`patch_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L69)|
|[`publishRole`](../../../../frontend/src/core/org/api.ts#L506)|POST `/api/aiwp/v1/org/roles/{identifier}/publish`|[`publish`](../../../../backend/app/aiwp/organization/router_catalog.py#L73)|
|[`disableRole`](../../../../frontend/src/core/org/api.ts#L522)|POST `/api/aiwp/v1/org/roles/{identifier}/disable`|[`disable`](../../../../backend/app/aiwp/organization/router_catalog.py#L77)|
|[`listRoleVersions`](../../../../frontend/src/core/org/api.ts#L533)|GET `/api/aiwp/v1/org/roles/{identifier}/versions`|[`versions`](../../../../backend/app/aiwp/organization/router_catalog.py#L81)|
|[`updateRoleGrants`](../../../../frontend/src/core/org/api.ts#L547)|PUT `/api/aiwp/v1/org/roles/{identifier}/grants`|[`grants`](../../../../backend/app/aiwp/organization/router_catalog.py#L85)|
|[`listTeams`](../../../../frontend/src/core/org/api.ts#L563)|GET `/api/aiwp/v1/org/teams`|[`list_assets`](../../../../backend/app/aiwp/organization/router_catalog.py#L49)|
|[`getTeam`](../../../../frontend/src/core/org/api.ts#L577)|GET `/api/aiwp/v1/org/teams/{identifier}`|[`get_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L65)|
|[`createTeam`](../../../../frontend/src/core/org/api.ts#L586)|POST `/api/aiwp/v1/org/teams`|[`create_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L61)|
|[`patchTeam`](../../../../frontend/src/core/org/api.ts#L597)|PATCH `/api/aiwp/v1/org/teams/{identifier}`|[`patch_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L69)|
|[`publishTeam`](../../../../frontend/src/core/org/api.ts#L613)|POST `/api/aiwp/v1/org/teams/{identifier}/publish`|[`publish`](../../../../backend/app/aiwp/organization/router_catalog.py#L73)|
|[`disableTeam`](../../../../frontend/src/core/org/api.ts#L629)|POST `/api/aiwp/v1/org/teams/{identifier}/disable`|[`disable`](../../../../backend/app/aiwp/organization/router_catalog.py#L77)|
|[`listTeamVersions`](../../../../frontend/src/core/org/api.ts#L640)|GET `/api/aiwp/v1/org/teams/{identifier}/versions`|[`versions`](../../../../backend/app/aiwp/organization/router_catalog.py#L81)|
|[`updateTeamGrants`](../../../../frontend/src/core/org/api.ts#L654)|PUT `/api/aiwp/v1/org/teams/{identifier}/grants`|[`grants`](../../../../backend/app/aiwp/organization/router_catalog.py#L85)|
|[`preflightTask`](../../../../frontend/src/core/org/api.ts#L670)|POST `/api/aiwp/v1/org/tasks/preflight`|[`preflight`](../../../../backend/app/aiwp/organization/router_catalog.py#L34)|
|[`uploadAttachment`](../../../../frontend/src/core/org/api.ts#L688)|POST `/api/aiwp/v1/org/tasks/attachments`|[`upload`](../../../../backend/app/aiwp/organization/router_tasks.py#L53)|
|[`deleteAttachment`](../../../../frontend/src/core/org/api.ts#L701)|DELETE `/api/aiwp/v1/org/tasks/attachments/{attachment_id}`|[`remove`](../../../../backend/app/aiwp/organization/router_tasks.py#L80)|
|[`listTasks`](../../../../frontend/src/core/org/api.ts#L713)|GET `/api/aiwp/v1/org/tasks`|[`get_tasks`](../../../../backend/app/aiwp/organization/router_tasks.py#L35)|
|[`createTask`](../../../../frontend/src/core/org/api.ts#L728)|POST `/api/aiwp/v1/org/tasks`|[`create`](../../../../backend/app/aiwp/organization/router_tasks.py#L48)|
|[`getTask`](../../../../frontend/src/core/org/api.ts#L734)|GET `/api/aiwp/v1/org/tasks/{task_id}`|[`detail`](../../../../backend/app/aiwp/organization/router_tasks.py#L85)|
|[`listTaskEvents`](../../../../frontend/src/core/org/api.ts#L749)|GET `/api/aiwp/v1/org/tasks/{task_id}/events`|[`events`](../../../../backend/app/aiwp/organization/router_tasks.py#L89)|
|[`async readArtifactPreview`](../../../../frontend/src/core/org/api.ts#L757)|GET `/api/aiwp/v1/org/tasks/{task_id}/artifacts/{artifact_id}/download`|[`download`](../../../../backend/app/aiwp/organization/router_tasks.py#L93)|
|[`downloadArtifact`](../../../../frontend/src/core/org/api.ts#L780)|GET `/api/aiwp/v1/org/tasks/{task_id}/artifacts/{artifact_id}/download`|[`download`](../../../../backend/app/aiwp/organization/router_tasks.py#L93)|
|[`clarifyAssignment`](../../../../frontend/src/core/org/api.ts#L803)|POST `/api/aiwp/v1/org/tasks/{task_id}/assignments/{assignment_id}/clarify`|[`clarify`](../../../../backend/app/aiwp/organization/router_tasks.py#L109)|
|[`reworkAssignment`](../../../../frontend/src/core/org/api.ts#L820)|POST `/api/aiwp/v1/org/tasks/{task_id}/assignments/{assignment_id}/rework`|[`rework`](../../../../backend/app/aiwp/organization/router_tasks.py#L113)|
|[`submitGateDecision`](../../../../frontend/src/core/org/api.ts#L837)|POST `/api/aiwp/v1/org/tasks/{task_id}/gates/{stage_key}/decision`|[`gate`](../../../../backend/app/aiwp/organization/router_tasks.py#L117)|
|[`postComment`](../../../../frontend/src/core/org/api.ts#L853)|POST `/api/aiwp/v1/org/tasks/{task_id}/comments`|[`comment`](../../../../backend/app/aiwp/organization/router_tasks.py#L121)|
|[`acceptTask`](../../../../frontend/src/core/org/api.ts#L869)|POST `/api/aiwp/v1/org/tasks/{task_id}/accept`|[`accept`](../../../../backend/app/aiwp/organization/router_tasks.py#L125)|
|[`cancelTask`](../../../../frontend/src/core/org/api.ts#L885)|POST `/api/aiwp/v1/org/tasks/{task_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/organization/router_tasks.py#L129)|
|[`confirmBusinessOperation`](../../../../frontend/src/core/org/api.ts#L902)|POST `/api/aiwp/v1/org/tasks/{task_id}/operations/{operation_id}/confirm`|[`confirm_operation`](../../../../backend/app/aiwp/organization/router_tasks.py#L26)|
|[`scorecardsOverview`](../../../../frontend/src/core/org/api.ts#L918)|GET `/api/aiwp/v1/org/scorecards/overview`|[`overview`](../../../../backend/app/aiwp/organization/router_insights.py#L22)|
|[`teamScorecard`](../../../../frontend/src/core/org/api.ts#L935)|GET `/api/aiwp/v1/org/scorecards/teams/{team_id}`|[`team`](../../../../backend/app/aiwp/organization/router_insights.py#L26)|
|[`roleScorecard`](../../../../frontend/src/core/org/api.ts#L949)|GET `/api/aiwp/v1/org/scorecards/roles/{role_id}`|[`role`](../../../../backend/app/aiwp/organization/router_insights.py#L30)|
|[`listOrgSkills`](../../../../frontend/src/core/org/api.ts#L963)|GET `/api/aiwp/v1/org/skills`|[`list_skills`](../../../../backend/app/aiwp/organization/router_learning.py#L19)|
|[`listOrgSkillVersions`](../../../../frontend/src/core/org/api.ts#L979)|GET `/api/aiwp/v1/org/skills/{skill_id}/versions`|[`skill_versions`](../../../../backend/app/aiwp/organization/router_learning.py#L23)|
|[`listLearningSources`](../../../../frontend/src/core/org/api.ts#L994)|GET `/api/aiwp/v1/org/learning-proposals/sources`|[`learning_sources`](../../../../backend/app/aiwp/organization/router_learning.py#L36)|
|[`extractLearningProposal`](../../../../frontend/src/core/org/api.ts#L1007)|POST `/api/aiwp/v1/org/learning-proposals/extract`|[`extract`](../../../../backend/app/aiwp/organization/router_learning.py#L27)|
|[`listLearningProposals`](../../../../frontend/src/core/org/api.ts#L1022)|GET `/api/aiwp/v1/org/learning-proposals`|[`list_proposals`](../../../../backend/app/aiwp/organization/router_learning.py#L32)|
|[`getLearningProposal`](../../../../frontend/src/core/org/api.ts#L1038)|GET `/api/aiwp/v1/org/learning-proposals/{proposal_id}`|[`proposal`](../../../../backend/app/aiwp/organization/router_learning.py#L40)|
|[`patchLearningProposal`](../../../../frontend/src/core/org/api.ts#L1052)|PATCH `/api/aiwp/v1/org/learning-proposals/{proposal_id}`|[`edit`](../../../../backend/app/aiwp/organization/router_learning.py#L44)|
|[`approveLearningProposal`](../../../../frontend/src/core/org/api.ts#L1068)|POST `/api/aiwp/v1/org/learning-proposals/{proposal_id}/approve`|[`approve`](../../../../backend/app/aiwp/organization/router_learning.py#L51)|
|[`rejectLearningProposal`](../../../../frontend/src/core/org/api.ts#L1084)|POST `/api/aiwp/v1/org/learning-proposals/{proposal_id}/reject`|[`reject`](../../../../backend/app/aiwp/organization/router_learning.py#L55)|

<a id="core-projects-api-ts"></a>

## core/projects/api.ts

[`core/projects/api.ts`](../../../../frontend/src/core/projects/api.ts) · [工作区首页、项目资料和回收站](../modules/projects.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`getProjectsConfig`](../../../../frontend/src/core/projects/api.ts#L68)|GET `/api/projects/config`|[`get_projects_config`](../../../../backend/app/gateway/routers/projects.py#L134)|
|[`listProjects`](../../../../frontend/src/core/projects/api.ts#L103)|GET `/api/projects`|[`list_projects`](../../../../backend/app/gateway/routers/projects.py#L127)|
|[`getProject`](../../../../frontend/src/core/projects/api.ts#L122)|GET `/api/projects/{project_id}`|[`get_project`](../../../../backend/app/gateway/routers/projects.py#L149)|
|[`createProject`](../../../../frontend/src/core/projects/api.ts#L138)|POST `/api/projects`|[`create_project`](../../../../backend/app/gateway/routers/projects.py#L119)|
|[`patchProject`](../../../../frontend/src/core/projects/api.ts#L163)|PATCH `/api/projects/{project_id}`|[`patch_project`](../../../../backend/app/gateway/routers/projects.py#L158)|
|[`archiveProject`](../../../../frontend/src/core/projects/api.ts#L189)|POST `/api/projects/{project_id}/archive`|[`archive_project`](../../../../backend/app/gateway/routers/projects.py#L168)|
|[`restoreProject`](../../../../frontend/src/core/projects/api.ts#L203)|POST `/api/projects/{project_id}/restore`|[`restore_project`](../../../../backend/app/gateway/routers/projects.py#L177)|
|[`deleteProject`](../../../../frontend/src/core/projects/api.ts#L217)|DELETE `/api/projects/{project_id}`|[`delete_project`](../../../../backend/app/gateway/routers/projects.py#L186)|
|[`listProjectThreads`](../../../../frontend/src/core/projects/api.ts#L240)|GET `/api/projects/{project_id}/threads`|[`list_project_threads`](../../../../backend/app/gateway/routers/projects.py#L194)|
|[`listProjectDocuments`](../../../../frontend/src/core/projects/api.ts#L268)|GET `/api/projects/{project_id}/documents`|[`list_project_documents`](../../../../backend/app/gateway/routers/project_documents.py#L142)|
|[`uploadProjectDocument`](../../../../frontend/src/core/projects/api.ts#L297)|POST `/api/projects/{project_id}/documents`|[`upload_project_document`](../../../../backend/app/gateway/routers/project_documents.py#L166)|
|[`promoteThreadFile`](../../../../frontend/src/core/projects/api.ts#L316)|POST `/api/projects/{project_id}/documents/from-thread`|[`promote_thread_file_to_shelf`](../../../../backend/app/gateway/routers/project_documents.py#L270)|
|[`attachProjectDocument`](../../../../frontend/src/core/projects/api.ts#L349)|POST `/api/projects/{project_id}/documents/{document_id}/attach-to-thread/{thread_id}`|[`attach_project_document_to_thread`](../../../../backend/app/gateway/routers/project_documents.py#L338)|
|[`deleteProjectDocument`](../../../../frontend/src/core/projects/api.ts#L376)|DELETE `/api/projects/{project_id}/documents/{document_id}`|[`delete_project_document`](../../../../backend/app/gateway/routers/project_documents.py#L486)|
|[`fetchProjectDocumentPreview`](../../../../frontend/src/core/projects/api.ts#L495)|GET `/api/projects/{project_id}/documents/{document_id}/content`|[`get_project_document_content`](../../../../backend/app/gateway/routers/project_documents.py#L412)|
|[`listProjectThreadFiles`](../../../../frontend/src/core/projects/api.ts#L596)|GET `/api/projects/{project_id}/thread-files`|[`list_project_thread_files`](../../../../backend/app/gateway/routers/project_thread_files.py#L106)|

<a id="core-scheduled-tasks-api-ts"></a>

## core/scheduled-tasks/api.ts

[`core/scheduled-tasks/api.ts`](../../../../frontend/src/core/scheduled-tasks/api.ts) · [计划任务、运行历史和会话卡片](../modules/schedules.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchScheduledTasks`](../../../../frontend/src/core/scheduled-tasks/api.ts#L28)|GET `/api/scheduled-tasks`|[`list_scheduled_tasks`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L207)|
|[`fetchScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L41)|GET `/api/scheduled-tasks/{task_id}`|[`get_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L255)|
|[`fetchThreadScheduledTasks`](../../../../frontend/src/core/scheduled-tasks/api.ts#L54)|GET `/api/threads/{thread_id}/scheduled-tasks`|[`list_thread_scheduled_tasks`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L453)|
|[`fetchScheduledTaskRuns`](../../../../frontend/src/core/scheduled-tasks/api.ts#L66)|GET `/api/scheduled-tasks/{task_id}/runs`|[`list_scheduled_task_runs`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L432)|
|[`createScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L113)|POST `/api/scheduled-tasks`|[`create_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L218)|
|[`updateScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L131)|PATCH `/api/scheduled-tasks/{task_id}`|[`update_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L269)|
|[`pauseScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L148)|POST `/api/scheduled-tasks/{task_id}/pause`|[`pause_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L315)|
|[`resumeScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L163)|POST `/api/scheduled-tasks/{task_id}/resume`|[`resume_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L349)|
|[`triggerScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L185)|POST `/api/scheduled-tasks/{task_id}/trigger`|[`trigger_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L386)|
|[`deleteScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L200)|DELETE `/api/scheduled-tasks/{task_id}`|[`delete_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L412)|
|[`previewCronSchedule`](../../../../frontend/src/core/scheduled-tasks/api.ts#L231)|POST `/api/scheduled-tasks/preview-cron`|[`preview_cron_schedule`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L196)|

<a id="core-scheduled-tasks-events-ts"></a>

## core/scheduled-tasks/events.ts

[`core/scheduled-tasks/events.ts`](../../../../frontend/src/core/scheduled-tasks/events.ts) · [计划任务、运行历史和会话卡片](../modules/schedules.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchThreadScheduledTaskEvents`](../../../../frontend/src/core/scheduled-tasks/events.ts#L86)|GET `/api/threads/{thread_id}/scheduled-task-events`|[`list_thread_scheduled_task_events`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L464)|

<a id="core-semantic-api-ts"></a>

## core/semantic/api.ts

[`core/semantic/api.ts`](../../../../frontend/src/core/semantic/api.ts) · [语义工作区、版本和反馈](../modules/semantic.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`createFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L179)|POST `/api/aiwp/v1/semantic/feedback-proposals`|[`submit_feedback`](../../../../backend/app/aiwp/semantic/router.py#L340)|
|[`listMyFeedbackProposals`](../../../../frontend/src/core/semantic/api.ts#L212)|GET `/api/aiwp/v1/semantic/feedback-proposals/mine`|[`my_feedback_submissions`](../../../../backend/app/aiwp/semantic/router.py#L347)|
|[`listFeedbackProposals`](../../../../frontend/src/core/semantic/api.ts#L236)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals`|[`list_feedback_proposals`](../../../../backend/app/aiwp/semantic/router.py#L351)|
|[`getFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L250)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}`|[`get_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L365)|
|[`patchFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L264)|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}`|[`patch_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L369)|
|[`refineFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L280)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/refine`|[`refine_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L373)|
|[`adoptFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L296)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/adopt`|[`adopt_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L378)|
|[`rejectFeedbackProposal`](../../../../frontend/src/core/semantic/api.ts#L312)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/reject`|[`reject_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L384)|
|[`startFeedbackMiningJob`](../../../../frontend/src/core/semantic/api.ts#L327)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback/mining-jobs`|[`submit_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L388)|
|[`listScopeFeedbackMiningJobs`](../../../../frontend/src/core/semantic/api.ts#L346)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback/mining-jobs`|[`list_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L392)|
|[`getFeedbackMiningJob`](../../../../frontend/src/core/semantic/api.ts#L359)|GET `/api/aiwp/v1/semantic/feedback/mining-jobs/{job_id}`|[`get_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L396)|
|[`cancelFeedbackMiningJob`](../../../../frontend/src/core/semantic/api.ts#L372)|POST `/api/aiwp/v1/semantic/feedback/mining-jobs/{job_id}/cancel`|[`cancel_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L400)|
|[`getScopeByContext`](../../../../frontend/src/core/semantic/api.ts#L391)|GET `/api/aiwp/v1/semantic/scopes`|[`find_scope`](../../../../backend/app/aiwp/semantic/router.py#L153)|
|[`ensureScope`](../../../../frontend/src/core/semantic/api.ts#L404)|POST `/api/aiwp/v1/semantic/scopes/ensure`|[`ensure_scope`](../../../../backend/app/aiwp/semantic/router.py#L157)|
|[`getScope`](../../../../frontend/src/core/semantic/api.ts#L414)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}`|[`get_scope`](../../../../backend/app/aiwp/semantic/router.py#L161)|
|[`listScopeUsers`](../../../../frontend/src/core/semantic/api.ts#L425)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/users`|[`list_users`](../../../../backend/app/aiwp/semantic/router.py#L175)|
|[`listCompileModels`](../../../../frontend/src/core/semantic/api.ts#L438)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/compile-models`|[`list_compile_models`](../../../../backend/app/aiwp/semantic/router.py#L179)|
|[`getCompilePlan`](../../../../frontend/src/core/semantic/api.ts#L450)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/compile-plan`|[`compile_plan`](../../../../backend/app/aiwp/semantic/router.py#L183)|
|[`getGovernanceBacklog`](../../../../frontend/src/core/semantic/api.ts#L466)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/governance-backlog`|[`governance_backlog`](../../../../backend/app/aiwp/semantic/router.py#L165)|
|[`listEmbeddingModels`](../../../../frontend/src/core/semantic/api.ts#L479)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/embedding-models`|[`list_scope_embedding_models`](../../../../backend/app/aiwp/semantic/router.py#L199)|
|[`getSamplingPolicy`](../../../../frontend/src/core/semantic/api.ts#L491)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/sampling-policy`|[`get_sampling_policy`](../../../../backend/app/aiwp/semantic/router.py#L187)|
|[`updateSamplingPolicy`](../../../../frontend/src/core/semantic/api.ts#L504)|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/sampling-policy`|[`update_sampling_policy`](../../../../backend/app/aiwp/semantic/router.py#L191)|
|[`updateHiddenColumns`](../../../../frontend/src/core/semantic/api.ts#L526)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/hidden-columns`|[`update_hidden_columns`](../../../../backend/app/aiwp/semantic/router.py#L195)|
|[`updateEmbeddingModel`](../../../../frontend/src/core/semantic/api.ts#L544)|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/embedding-model`|[`update_embedding_model`](../../../../backend/app/aiwp/semantic/router.py#L203)|
|[`getIndexStatus`](../../../../frontend/src/core/semantic/api.ts#L565)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/index-status`|[`index_status`](../../../../backend/app/aiwp/semantic/router.py#L210)|
|[`rebuildIndex`](../../../../frontend/src/core/semantic/api.ts#L578)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/index/rebuild`|[`rebuild_index`](../../../../backend/app/aiwp/semantic/router.py#L214)|
|[`listVersions`](../../../../frontend/src/core/semantic/api.ts#L603)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/versions`|[`list_versions`](../../../../backend/app/aiwp/semantic/router.py#L218)|
|[`getVersion`](../../../../frontend/src/core/semantic/api.ts#L617)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/versions/{version_id}`|[`get_version`](../../../../backend/app/aiwp/semantic/router.py#L222)|
|[`ensureDraft`](../../../../frontend/src/core/semantic/api.ts#L630)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/ensure`|[`ensure_draft`](../../../../backend/app/aiwp/semantic/router.py#L226)|
|[`rebaseDraft`](../../../../frontend/src/core/semantic/api.ts#L645)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/rebase`|[`rebase_draft`](../../../../backend/app/aiwp/semantic/router.py#L230)|
|[`startCompile`](../../../../frontend/src/core/semantic/api.ts#L663)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/compile`|[`submit_compile`](../../../../backend/app/aiwp/semantic/router.py#L238)|
|[`getCompileJob`](../../../../frontend/src/core/semantic/api.ts#L696)|GET `/api/aiwp/v1/semantic/compile-jobs/{job_id}`|[`get_compile`](../../../../backend/app/aiwp/semantic/router.py#L248)|
|[`resumeCompileJob`](../../../../frontend/src/core/semantic/api.ts#L709)|POST `/api/aiwp/v1/semantic/compile-jobs/{job_id}/resume`|[`resume_compile`](../../../../backend/app/aiwp/semantic/router.py#L243)|
|[`cancelCompileJob`](../../../../frontend/src/core/semantic/api.ts#L724)|POST `/api/aiwp/v1/semantic/compile-jobs/{job_id}/cancel`|[`cancel_compile`](../../../../backend/app/aiwp/semantic/router.py#L252)|
|[`listDraftItems`](../../../../frontend/src/core/semantic/api.ts#L748)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/items`|[`list_items`](../../../../backend/app/aiwp/semantic/router.py#L256)|
|[`patchDraftItems`](../../../../frontend/src/core/semantic/api.ts#L762)|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/items`|[`patch_items`](../../../../backend/app/aiwp/semantic/router.py#L270)|
|[`validateMetric`](../../../../frontend/src/core/semantic/api.ts#L777)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/validate-metric`|[`validate_metric`](../../../../backend/app/aiwp/semantic/router.py#L274)|
|[`previewMetric`](../../../../frontend/src/core/semantic/api.ts#L792)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/metrics/preview`|[`preview_metric`](../../../../backend/app/aiwp/semantic/router.py#L278)|
|[`listDraftRelationships`](../../../../frontend/src/core/semantic/api.ts#L826)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/relationships`|[`list_relationships`](../../../../backend/app/aiwp/semantic/router.py#L282)|
|[`patchDraftRelationships`](../../../../frontend/src/core/semantic/api.ts#L840)|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/relationships`|[`patch_relationships`](../../../../backend/app/aiwp/semantic/router.py#L296)|
|[`listDraftConflicts`](../../../../frontend/src/core/semantic/api.ts#L857)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/conflicts`|[`list_conflicts`](../../../../backend/app/aiwp/semantic/router.py#L300)|
|[`resolveConflict`](../../../../frontend/src/core/semantic/api.ts#L888)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/conflicts/resolve`|[`resolve_conflict`](../../../../backend/app/aiwp/semantic/router.py#L304)|
|[`getDraftDiff`](../../../../frontend/src/core/semantic/api.ts#L903)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/diff`|[`get_draft_diff`](../../../../backend/app/aiwp/semantic/router.py#L308)|
|[`submitReview`](../../../../frontend/src/core/semantic/api.ts#L916)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/submit`|[`submit_review`](../../../../backend/app/aiwp/semantic/router.py#L312)|
|[`publishDraftDirect`](../../../../frontend/src/core/semantic/api.ts#L931)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/publish`|[`publish_direct`](../../../../backend/app/aiwp/semantic/router.py#L234)|
|[`publishReview`](../../../../frontend/src/core/semantic/api.ts#L946)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/publish`|[`publish_review`](../../../../backend/app/aiwp/semantic/router.py#L316)|
|[`rejectReview`](../../../../frontend/src/core/semantic/api.ts#L961)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/reject`|[`reject_review`](../../../../backend/app/aiwp/semantic/router.py#L320)|
|[`rollbackVersion`](../../../../frontend/src/core/semantic/api.ts#L976)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/rollback`|[`rollback`](../../../../backend/app/aiwp/semantic/router.py#L324)|
|[`listPendingReviews`](../../../../frontend/src/core/semantic/api.ts#L993)|GET `/api/aiwp/v1/semantic/reviews/pending`|[`list_pending_reviews`](../../../../backend/app/aiwp/semantic/router.py#L328)|
|[`listReviews`](../../../../frontend/src/core/semantic/api.ts#L1010)|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews`|[`list_reviews`](../../../../backend/app/aiwp/semantic/router.py#L332)|
|[`previewSearch`](../../../../frontend/src/core/semantic/api.ts#L1024)|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/preview-search`|[`preview_search`](../../../../backend/app/aiwp/semantic/router.py#L336)|

<a id="core-settings-user-preferences-ts"></a>

## core/settings/user-preferences.ts

[`core/settings/user-preferences.ts`](../../../../frontend/src/core/settings/user-preferences.ts) · [设置、记忆和通知](../modules/settings.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`request`](../../../../frontend/src/core/settings/user-preferences.ts#L74)|GET `/api/v1/auth/preferences`|[`get_preferences`](../../../../backend/app/gateway/routers/user_preferences.py#L70)|
|[`await request("PATCH"`](../../../../frontend/src/core/settings/user-preferences.ts#L133)|PATCH `/api/v1/auth/preferences`|[`patch_preferences`](../../../../backend/app/gateway/routers/user_preferences.py#L94)|

<a id="core-sidecar-api-ts"></a>

## core/sidecar/api.ts

[`core/sidecar/api.ts`](../../../../frontend/src/core/sidecar/api.ts) · [旁聊和会话引用](../modules/sidecar.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`createSidecarThreadRequest`](../../../../frontend/src/core/sidecar/api.ts#L56)|POST `/api/threads`|[`create_thread`](../../../../backend/app/gateway/routers/threads.py#L974)|

<a id="core-skills-api-ts"></a>

## core/skills/api.ts

[`core/skills/api.ts`](../../../../frontend/src/core/skills/api.ts) · [能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadSkills`](../../../../frontend/src/core/skills/api.ts#L125)|GET `/api/skills`|[`list_skills`](../../../../backend/app/gateway/routers/skills.py#L402)|
|[`enableSkill`](../../../../frontend/src/core/skills/api.ts#L135)|PUT `/api/skills/{skill_name}`|[`update_skill`](../../../../backend/app/gateway/routers/skills.py#L925)|
|[`installSkill`](../../../../frontend/src/core/skills/api.ts#L168)|POST `/api/skills/install`|[`install_skill`](../../../../backend/app/gateway/routers/skills.py#L430)|
|[`uploadSkillArchive`](../../../../frontend/src/core/skills/api.ts#L200)|POST `/api/skills/install/upload`|[`upload_and_install_skill`](../../../../backend/app/gateway/routers/skills.py#L461)|

<a id="core-skills-export-ts"></a>

## core/skills/export.ts

[`core/skills/export.ts`](../../../../frontend/src/core/skills/export.ts) · [能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadSkillExportManifest`](../../../../frontend/src/core/skills/export.ts#L65)|GET `/api/skills/custom/{skill_name}/export-manifest`|[`preview_custom_skill_export`](../../../../backend/app/gateway/routers/skills.py#L568)|
|[`downloadSkillExport`](../../../../frontend/src/core/skills/export.ts#L75)|GET `/api/skills/custom/{skill_name}/export`|[`download_custom_skill_export`](../../../../backend/app/gateway/routers/skills.py#L588)|

<a id="core-subagent-batches-api-ts"></a>

## core/subagent-batches/api.ts

[`core/subagent-batches/api.ts`](../../../../frontend/src/core/subagent-batches/api.ts) · [子任务时间线、批量条目和远端长任务](../modules/tasks.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchSubagentBatches`](../../../../frontend/src/core/subagent-batches/api.ts#L20)|GET `/api/threads/{thread_id}/subagent-batches`|[`list_batches`](../../../../backend/app/gateway/routers/subagent_batches.py#L41)|
|[`fetchSubagentBatchItems`](../../../../frontend/src/core/subagent-batches/api.ts#L40)|GET `/api/threads/{thread_id}/subagent-batches/{batch_id}/items`|[`list_batch_items`](../../../../backend/app/gateway/routers/subagent_batches.py#L55)|
|[`controlSubagentBatch`](../../../../frontend/src/core/subagent-batches/api.ts#L53)|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/pause`|[`pause_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L71)|
|[`controlSubagentBatch`](../../../../frontend/src/core/subagent-batches/api.ts#L53)|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/resume`|[`resume_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L78)|
|[`controlSubagentBatch`](../../../../frontend/src/core/subagent-batches/api.ts#L53)|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/cancel`|[`cancel_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L85)|
|[`retrySubagentBatchItem`](../../../../frontend/src/core/subagent-batches/api.ts#L67)|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/items/{item_id}/retry`|[`retry_batch_item`](../../../../backend/app/gateway/routers/subagent_batches.py#L97)|
|[`subagentBatchResultsUrl`](../../../../frontend/src/core/subagent-batches/api.ts#L78)|GET `/api/threads/{thread_id}/subagent-batches/{batch_id}/results.jsonl`|[`export_batch_results`](../../../../backend/app/gateway/routers/subagent_batches.py#L107)|

<a id="core-subagents-api-ts"></a>

## core/subagents/api.ts

[`core/subagents/api.ts`](../../../../frontend/src/core/subagents/api.ts) · [助手画廊、创建流程和专属聊天](../modules/agents.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`listSubagents`](../../../../frontend/src/core/subagents/api.ts#L28)|GET `/api/subagents`|[`list_subagents`](../../../../backend/app/gateway/routers/subagents.py#L176)|
|[`listSubagentOptions`](../../../../frontend/src/core/subagents/api.ts#L41)|GET `/api/subagents/options`|[`list_subagent_options`](../../../../backend/app/gateway/routers/subagents.py#L185)|
|[`createManagedSubagent`](../../../../frontend/src/core/subagents/api.ts#L53)|POST `/api/subagents`|[`create_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L202)|
|[`updateManagedSubagent`](../../../../frontend/src/core/subagents/api.ts#L67)|PUT `/api/subagents/{name}`|[`update_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L227)|
|[`deleteManagedSubagent`](../../../../frontend/src/core/subagents/api.ts#L81)|DELETE `/api/subagents/{name}`|[`delete_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L263)|

<a id="core-suggestions-api-ts"></a>

## core/suggestions/api.ts

[`core/suggestions/api.ts`](../../../../frontend/src/core/suggestions/api.ts) · [从输入文字到可重试的提交](../modules/composer.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`loadSuggestionsConfig`](../../../../frontend/src/core/suggestions/api.ts#L12)|GET `/api/suggestions/config`|[`get_suggestions_config`](../../../../backend/app/gateway/routers/suggestions.py#L94)|

<a id="core-tasks-api-ts"></a>

## core/tasks/api.ts

[`core/tasks/api.ts`](../../../../frontend/src/core/tasks/api.ts) · [子任务时间线、批量条目和远端长任务](../modules/tasks.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchSubtaskSteps`](../../../../frontend/src/core/tasks/api.ts#L24)|GET `/api/threads/{thread_id}/runs/{run_id}/events`|[`list_run_events`](../../../../backend/app/gateway/routers/thread_runs.py#L1817)|

<a id="core-threads-activity-ts"></a>

## core/threads/activity.ts

[`core/threads/activity.ts`](../../../../frontend/src/core/threads/activity.ts) · [一条消息的发送、接纳、消费与恢复](../core/stream.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchThreadActivity`](../../../../frontend/src/core/threads/activity.ts#L141)|GET `/api/thread-activity`|[`list_thread_activity`](../../../../backend/app/gateway/routers/thread_activity.py#L85)|
|[`postThreadRead`](../../../../frontend/src/core/threads/activity.ts#L157)|POST `/api/threads/{thread_id}/read`|[`mark_thread_read`](../../../../backend/app/gateway/routers/threads.py#L1360)|

<a id="core-threads-api-ts"></a>

## core/threads/api.ts

[`core/threads/api.ts`](../../../../frontend/src/core/threads/api.ts) · [一条消息的发送、接纳、消费与恢复](../core/stream.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchThreadTokenUsage`](../../../../frontend/src/core/threads/api.ts#L68)|GET `/api/threads/{thread_id}/token-usage`|[`thread_token_usage`](../../../../backend/app/gateway/routers/thread_runs.py#L1880)|
|[`branchThreadFromTurn`](../../../../frontend/src/core/threads/api.ts#L89)|POST `/api/threads/{thread_id}/branches`|[`branch_thread`](../../../../backend/app/gateway/routers/threads.py#L1072)|
|[`patchThreadMetadata`](../../../../frontend/src/core/threads/api.ts#L117)|PATCH `/api/threads/{thread_id}`|[`patch_thread`](../../../../backend/app/gateway/routers/threads.py#L1376)|
|[`createThread`](../../../../frontend/src/core/threads/api.ts#L141)|POST `/api/threads`|[`create_thread`](../../../../backend/app/gateway/routers/threads.py#L974)|
|[`moveThreadToProject`](../../../../frontend/src/core/threads/api.ts#L165)|POST `/api/threads/{thread_id}/move`|[`move_thread`](../../../../backend/app/gateway/routers/threads.py#L1415)|
|[`compactThreadContext`](../../../../frontend/src/core/threads/api.ts#L189)|POST `/api/threads/{thread_id}/compact`|[`compact_thread`](../../../../backend/app/gateway/routers/threads.py#L1564)|
|[`searchThreadsByArchive`](../../../../frontend/src/core/threads/api.ts#L228)|POST `/api/threads/search`|[`search_threads`](../../../../backend/app/gateway/routers/threads.py#L1296)|

<a id="core-threads-hooks-ts"></a>

## core/threads/hooks.ts

[`core/threads/hooks.ts`](../../../../frontend/src/core/threads/hooks.ts) · [一条消息的发送、接纳、消费与恢复](../core/stream.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`buildThreadMessagesPageUrl`](../../../../frontend/src/core/threads/hooks.ts#L691)|GET `/api/threads/{thread_id}/messages/page`|[`list_thread_messages_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1599)|
|[`SDK getHistory`](../../../../frontend/src/core/threads/hooks.ts#L2221)|POST `/api/threads/{thread_id}/history`|[`get_thread_history`](../../../../backend/app/gateway/routers/threads.py#L1882)|
|[`onCreated`](../../../../frontend/src/core/threads/hooks.ts#L2278)|PATCH `/api/threads/{thread_id}`|[`patch_thread`](../../../../backend/app/gateway/routers/threads.py#L1376)|
|[`prepare`](../../../../frontend/src/core/threads/hooks.ts#L3421)|POST `/api/threads/{thread_id}/runs/regenerate/prepare`|[`prepare_regenerate_run`](../../../../backend/app/gateway/routers/thread_runs.py#L942)|
|[`prepare`](../../../../frontend/src/core/threads/hooks.ts#L3458)|POST `/api/threads/{thread_id}/runs/edit-regenerate/prepare`|[`prepare_edit_regenerate_run`](../../../../backend/app/gateway/routers/thread_runs.py#L953)|
|[`useThreadRuns`](../../../../frontend/src/core/threads/hooks.ts#L3847)|GET `/api/threads/{thread_id}/runs`|[`list_runs`](../../../../backend/app/gateway/routers/thread_runs.py#L1194)|
|[`useThreadMetadata`](../../../../frontend/src/core/threads/hooks.ts#L3882)|GET `/api/threads/{thread_id}`|[`get_thread`](../../../../backend/app/gateway/routers/threads.py#L1436)|
|[`useRunDetail`](../../../../frontend/src/core/threads/hooks.ts#L3948)|GET `/api/threads/{thread_id}/runs/{run_id}`|[`get_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1246)|

<a id="core-threads-list-hooks-ts"></a>

## core/threads/list-hooks.ts

[`core/threads/list-hooks.ts`](../../../../frontend/src/core/threads/list-hooks.ts) · [一条消息的发送、接纳、消费与恢复](../core/stream.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchInfiniteThreadsPage`](../../../../frontend/src/core/threads/list-hooks.ts#L107)|POST `/api/threads/search`|[`search_threads`](../../../../backend/app/gateway/routers/threads.py#L1296)|
|[`deleteLocalThreadData`](../../../../frontend/src/core/threads/list-hooks.ts#L396)|DELETE `/api/threads/{thread_id}`|[`delete_thread_data`](../../../../backend/app/gateway/routers/threads.py#L748)|

<a id="core-threads-run-status-ts"></a>

## core/threads/run-status.ts

[`core/threads/run-status.ts`](../../../../frontend/src/core/threads/run-status.ts) · [一条消息的发送、接纳、消费与恢复](../core/stream.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchRunningThreadIds`](../../../../frontend/src/core/threads/run-status.ts#L23)|POST `/api/threads/search`|[`search_threads`](../../../../backend/app/gateway/routers/threads.py#L1296)|

<a id="core-trash-api-ts"></a>

## core/trash/api.ts

[`core/trash/api.ts`](../../../../frontend/src/core/trash/api.ts) · [工作区首页、项目资料和回收站](../modules/projects.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`listTrashDocuments`](../../../../frontend/src/core/trash/api.ts#L78)|GET `/api/trash/documents`|[`list_trash_documents`](../../../../backend/app/gateway/routers/trash.py#L139)|
|[`restoreTrashDocument`](../../../../frontend/src/core/trash/api.ts#L103)|POST `/api/trash/documents/{document_id}/restore`|[`restore_trash_document`](../../../../backend/app/gateway/routers/trash.py#L173)|
|[`purgeTrashDocument`](../../../../frontend/src/core/trash/api.ts#L135)|POST `/api/trash/documents/{document_id}/purge`|[`purge_trash_document`](../../../../backend/app/gateway/routers/trash.py#L210)|
|[`emptyTrash`](../../../../frontend/src/core/trash/api.ts#L158)|POST `/api/trash/purge`|[`empty_trash`](../../../../backend/app/gateway/routers/trash.py#L228)|

<a id="core-uploads-api-ts"></a>

## core/uploads/api.ts

[`core/uploads/api.ts`](../../../../frontend/src/core/uploads/api.ts) · [从输入文字到可重试的提交](../modules/composer.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`uploadFiles`](../../../../frontend/src/core/uploads/api.ts#L136)|POST `/api/threads/{thread_id}/uploads`|[`upload_files`](../../../../backend/app/gateway/routers/uploads.py#L391)|
|[`getUploadLimits`](../../../../frontend/src/core/uploads/api.ts#L155)|GET `/api/threads/{thread_id}/uploads/limits`|[`get_upload_limits`](../../../../backend/app/gateway/routers/uploads.py#L476)|
|[`listUploadedFiles`](../../../../frontend/src/core/uploads/api.ts#L174)|GET `/api/threads/{thread_id}/uploads/list`|[`list_uploaded_files`](../../../../backend/app/gateway/routers/uploads.py#L487)|
|[`deleteUploadedFile`](../../../../frontend/src/core/uploads/api.ts#L195)|DELETE `/api/threads/{thread_id}/uploads/{filename}`|[`delete_uploaded_file`](../../../../backend/app/gateway/routers/uploads.py#L499)|

<a id="core-workspace-changes-api-ts"></a>

## core/workspace-changes/api.ts

[`core/workspace-changes/api.ts`](../../../../frontend/src/core/workspace-changes/api.ts) · [成果、工作区目录和文件预览](../modules/files.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchWorkspaceChanges`](../../../../frontend/src/core/workspace-changes/api.ts#L21)|GET `/api/threads/{thread_id}/runs/{run_id}/workspace-changes`|[`get_run_workspace_changes`](../../../../backend/app/gateway/routers/thread_runs.py#L1857)|

<a id="core-workspace-files-api-ts"></a>

## core/workspace-files/api.ts

[`core/workspace-files/api.ts`](../../../../frontend/src/core/workspace-files/api.ts) · [成果、工作区目录和文件预览](../modules/files.md)

|前端调用点|方法与资源|服务端实现|
|---|---|---|
|[`fetchWorkspaceFilesCatalog`](../../../../frontend/src/core/workspace-files/api.ts#L40)|GET `/api/threads/{thread_id}/files`|[`list_thread_files`](../../../../backend/app/gateway/routers/thread_files.py#L82)|
|[`fetchWorkspaceDirectory`](../../../../frontend/src/core/workspace-files/api.ts#L70)|GET `/api/threads/{thread_id}/files/directory`|[`list_thread_directory`](../../../../backend/app/gateway/routers/thread_files.py#L91)|
