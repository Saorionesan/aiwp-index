# HTTP 与 WebSocket 入口索引

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

按 [`app.py · create_app`](../../../../backend/app/gateway/app.py#L991) 显式 include 的内置文件和 [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 贡献树静态展开。共 540 个方法与路径组合，其中 Gateway 文件 227 个，其余为 AIWP 贡献。含健康探针、WebSocket、隐藏的模型图片 GET 和 HEAD、组织角色与团队工厂、数据源生命周期与目录循环。只计源码声明，未加载配置枚举运行实例。

路径取 Gateway 侧值。SDK 前缀见 [`代理重写`](../../../../docker/nginx/nginx.local.conf#L95)。GitHub 按配置挂载，组织、浏览器等需要相应安装项。扩展冲突、服务未就绪和资源权限仍可能使入口不可用。响应列优先取 response_model，其次函数返回注解。横线表示没有该显式声明，不能据此判断免认证或无返回。框架自动文档、第三方任意安装项与外部服务未计入。

[app](#gateway-app) · [admin_users](#gateway-routers-admin-users) · [agents](#gateway-routers-agents) · [artifacts](#gateway-routers-artifacts) · [assistants_compat](#gateway-routers-assistants-compat) · [auth](#gateway-routers-auth) · [browser](#gateway-routers-browser) · [capabilities](#gateway-routers-capabilities) · [channel_connections](#gateway-routers-channel-connections) · [channels](#gateway-routers-channels) · [console](#gateway-routers-console) · [features](#gateway-routers-features) · [feedback](#gateway-routers-feedback) · [github_webhooks](#gateway-routers-github-webhooks) · [input_polish](#gateway-routers-input-polish) · [integrations](#gateway-routers-integrations) · [knowledge](#gateway-routers-knowledge) · [managed_models](#gateway-routers-managed-models) · [mcp](#gateway-routers-mcp) · [mcp_oauth](#gateway-routers-mcp-oauth) · [mcp_tasks](#gateway-routers-mcp-tasks) · [memory](#gateway-routers-memory) · [model_images](#gateway-routers-model-images) · [models](#gateway-routers-models) · [personal_mcp](#gateway-routers-personal-mcp) · [plugins](#gateway-routers-plugins) · [project_documents](#gateway-routers-project-documents) · [project_thread_files](#gateway-routers-project-thread-files) · [projects](#gateway-routers-projects) · [runs](#gateway-routers-runs) · [scheduled_tasks](#gateway-routers-scheduled-tasks) · [skills](#gateway-routers-skills) · [subagent_batches](#gateway-routers-subagent-batches) · [subagents](#gateway-routers-subagents) · [suggestions](#gateway-routers-suggestions) · [thread_activity](#gateway-routers-thread-activity) · [thread_files](#gateway-routers-thread-files) · [thread_runs](#gateway-routers-thread-runs) · [threads](#gateway-routers-threads) · [trash](#gateway-routers-trash) · [uploads](#gateway-routers-uploads) · [user_preferences](#gateway-routers-user-preferences) · [browser_governance](#aiwp-browser-governance-router) · [business](#aiwp-business-router) · [conversation_metrics](#aiwp-conversation-metrics-router) · [data_agent/business_context](#aiwp-data-agent-business-context-router) · [data_agent](#aiwp-data-agent-router) · [data_sources](#aiwp-data-sources-router) · [knowledge_center](#aiwp-knowledge-center-router) · [organization_catalog](#aiwp-organization-router-catalog) · [organization_insights](#aiwp-organization-router-insights) · [organization_learning](#aiwp-organization-router-learning) · [organization_tasks](#aiwp-organization-router-tasks) · [organization_units](#aiwp-organization-router-units) · [router](#aiwp-router) · [semantic](#aiwp-semantic-router) · [thread_settings](#aiwp-thread-settings)

<a id="gateway-app"></a>
## gateway/app.py

[Gateway 从导入到关停](../core/gateway.md) · [注册文件](../../../../backend/app/gateway/app.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/health`|[`health_check`](../../../../backend/app/gateway/app.py#L1381)|`dict[str, str]`|—|
|GET `/health/ready`|[`readiness_check`](../../../../backend/app/gateway/app.py#L1390)|`dict[str, str]`|—|

<a id="gateway-routers-admin-users"></a>
## gateway/routers/admin_users.py

[当前用户、角色与资源边界](../modules/identity.md) · [注册文件](../../../../backend/app/gateway/routers/admin_users.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/v1/admin/users`|[`list_users`](../../../../backend/app/gateway/routers/admin_users.py#L61)|`list[UserResponse]`|—|
|GET `/api/v1/admin/users/search`|[`search_users`](../../../../backend/app/gateway/routers/admin_users.py#L70)|`UserSearchResponse`|—|
|POST `/api/v1/admin/users`|[`create_user`](../../../../backend/app/gateway/routers/admin_users.py#L88)|`AdminUserResponse`|—|
|PATCH `/api/v1/admin/users/{user_id}`|[`update_user_role`](../../../../backend/app/gateway/routers/admin_users.py#L103)|`UserResponse`|—|
|PATCH `/api/v1/admin/users/{user_id}/username`|[`update_username`](../../../../backend/app/gateway/routers/admin_users.py#L121)|`AdminUserResponse`|—|
|PATCH `/api/v1/admin/users/{user_id}/status`|[`update_user_status`](../../../../backend/app/gateway/routers/admin_users.py#L132)|`AdminUserResponse`|—|
|POST `/api/v1/admin/users/{user_id}/reset-password`|[`reset_user_password`](../../../../backend/app/gateway/routers/admin_users.py#L146)|`ResetPasswordResponse`|—|

<a id="gateway-routers-agents"></a>
## gateway/routers/agents.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/agents.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/agents`|[`list_agents`](../../../../backend/app/gateway/routers/agents.py#L329)|`AgentsListResponse`|require_permission(agents, read)|
|GET `/api/agents/catalog/tool-groups`|[`list_agent_tool_groups`](../../../../backend/app/gateway/routers/agents.py#L356)|`AgentToolGroupsResponse`|require_permission(agents, read)|
|GET `/api/agents/check`|[`check_agent_name`](../../../../backend/app/gateway/routers/agents.py#L378)|`dict`|require_permission(agents, read)|
|POST `/api/agents/import`|[`import_agent_package`](../../../../backend/app/gateway/routers/agents.py#L413)|`AgentResponse`|require_permission(agents, write)|
|GET `/api/agents/{name}/export`|[`export_agent_package`](../../../../backend/app/gateway/routers/agents.py#L442)|`AgentPackageExport`|require_permission(agents, read)|
|GET `/api/agents/{name}`|[`get_agent`](../../../../backend/app/gateway/routers/agents.py#L494)|`AgentResponse`|require_permission(agents, read)|
|POST `/api/agents`|[`create_agent_endpoint`](../../../../backend/app/gateway/routers/agents.py#L531)|`AgentResponse`|require_permission(agents, write)|
|PUT `/api/agents/{name}`|[`update_agent`](../../../../backend/app/gateway/routers/agents.py#L569)|`AgentResponse`|require_permission(agents, write)|
|GET `/api/user-profile`|[`get_user_profile`](../../../../backend/app/gateway/routers/agents.py#L718)|`UserProfileResponse`|require_permission(agents, read)|
|PUT `/api/user-profile`|[`update_user_profile`](../../../../backend/app/gateway/routers/agents.py#L755)|`UserProfileResponse`|require_permission(agents, write)|
|DELETE `/api/agents/{name}`|[`delete_agent`](../../../../backend/app/gateway/routers/agents.py#L795)|`None`|require_permission(agents, write)|

<a id="gateway-routers-artifacts"></a>
## gateway/routers/artifacts.py

[从上传的字节到下载的成果](../modules/files.md) · [注册文件](../../../../backend/app/gateway/routers/artifacts.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/threads/{thread_id}/artifacts/{path:path}`|[`get_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L460)|`Response`|require_permission(threads, read, owner_check=True)|
|PUT `/api/threads/{thread_id}/artifacts/{path:path}`|[`update_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L612)|`ArtifactUpdateResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|

<a id="gateway-routers-assistants-compat"></a>
## gateway/routers/assistants_compat.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/assistants_compat.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/assistants/search`|[`search_assistants`](../../../../backend/app/gateway/routers/assistants_compat.py#L92)|`list[AssistantResponse]`|—|
|GET `/api/assistants/{assistant_id}`|[`get_assistant_compat`](../../../../backend/app/gateway/routers/assistants_compat.py#L112)|`AssistantResponse`|—|
|GET `/api/assistants/{assistant_id}/graph`|[`get_assistant_graph`](../../../../backend/app/gateway/routers/assistants_compat.py#L121)|`dict`|—|
|GET `/api/assistants/{assistant_id}/schemas`|[`get_assistant_schemas`](../../../../backend/app/gateway/routers/assistants_compat.py#L139)|`dict`|—|

<a id="gateway-routers-auth"></a>
## gateway/routers/auth.py

[当前用户、角色与资源边界](../modules/identity.md) · [注册文件](../../../../backend/app/gateway/routers/auth.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/v1/auth/login/local`|[`login_local`](../../../../backend/app/gateway/routers/auth.py#L395)|`LoginResponse`|—|
|POST `/api/v1/auth/register`|[`register`](../../../../backend/app/gateway/routers/auth.py#L453)|`UserResponse`|—|
|POST `/api/v1/auth/logout`|[`logout`](../../../../backend/app/gateway/routers/auth.py#L481)|`MessageResponse`|—|
|POST `/api/v1/auth/change-password`|[`change_password`](../../../../backend/app/gateway/routers/auth.py#L511)|`MessageResponse`|—|
|GET `/api/v1/auth/me`|[`get_me`](../../../../backend/app/gateway/routers/auth.py#L567)|`CurrentUserResponse`|—|
|POST `/api/v1/auth/me/presence`|[`refresh_workspace_presence`](../../../../backend/app/gateway/routers/auth.py#L608)|`Response`|—|
|PATCH `/api/v1/auth/me/username`|[`update_own_username`](../../../../backend/app/gateway/routers/auth.py#L628)|`UpdatedUsernameResponse`|—|
|POST `/api/v1/auth/pats`|[`create_pat`](../../../../backend/app/gateway/routers/auth.py#L696)|`PATCreatedResponse`|—|
|GET `/api/v1/auth/pats`|[`list_pats`](../../../../backend/app/gateway/routers/auth.py#L734)|`list[PATSummaryResponse]`|—|
|DELETE `/api/v1/auth/pats/{pat_id}`|[`revoke_pat`](../../../../backend/app/gateway/routers/auth.py#L744)|`MessageResponse`|—|
|GET `/api/v1/auth/setup-status`|[`setup_status`](../../../../backend/app/gateway/routers/auth.py#L767)|—|—|
|POST `/api/v1/auth/initialize`|[`initialize_admin`](../../../../backend/app/gateway/routers/auth.py#L834)|`UserResponse`|—|
|GET `/api/v1/auth/providers`|[`list_auth_providers`](../../../../backend/app/gateway/routers/auth.py#L928)|—|—|
|GET `/api/v1/auth/oauth/{provider}`|[`oauth_login`](../../../../backend/app/gateway/routers/auth.py#L955)|—|—|
|GET `/api/v1/auth/callback/{provider}`|[`oauth_callback`](../../../../backend/app/gateway/routers/auth.py#L1034)|—|—|

<a id="gateway-routers-browser"></a>
## gateway/routers/browser.py

[浏览器 Live、站点策略与人工交接](../modules/browser.md) · [注册文件](../../../../backend/app/gateway/routers/browser.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/threads/{thread_id}/browser/navigate`|[`navigate_browser`](../../../../backend/app/gateway/routers/browser.py#L99)|`BrowserNavigateResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|WEBSOCKET `/api/threads/{thread_id}/browser/stream`|[`browser_stream`](../../../../backend/app/gateway/routers/browser.py#L252)|`None`|—|

<a id="gateway-routers-capabilities"></a>
## gateway/routers/capabilities.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/capabilities.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/capabilities/catalog`|[`catalog`](../../../../backend/app/gateway/routers/capabilities.py#L27)|`list[PluginManifest]`|—|
|GET `/api/capabilities/installations/{adapter}`|[`installations`](../../../../backend/app/gateway/routers/capabilities.py#L32)|`InstallationList`|—|
|POST `/api/capabilities/installations`|[`install`](../../../../backend/app/gateway/routers/capabilities.py#L37)|`InstallationList`|—|

<a id="gateway-routers-channel-connections"></a>
## gateway/routers/channel_connections.py

[渠道消息如何复用聊天运行](../modules/channels.md) · [注册文件](../../../../backend/app/gateway/routers/channel_connections.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/channels/providers`|[`get_channel_providers`](../../../../backend/app/gateway/routers/channel_connections.py#L545)|`ChannelProvidersResponse`|—|
|GET `/api/channels/connections`|[`get_channel_connections`](../../../../backend/app/gateway/routers/channel_connections.py#L575)|`ChannelConnectionsResponse`|—|
|DELETE `/api/channels/connections/{connection_id}`|[`disconnect_channel_connection`](../../../../backend/app/gateway/routers/channel_connections.py#L585)|`Response`|—|
|DELETE `/api/channels/{provider}/runtime-config`|[`disconnect_channel_provider_runtime`](../../../../backend/app/gateway/routers/channel_connections.py#L601)|`ChannelProviderResponse`|—|
|POST `/api/channels/{provider}/connect`|[`connect_channel_provider`](../../../../backend/app/gateway/routers/channel_connections.py#L647)|`ChannelConnectResponse`|—|
|POST `/api/channels/{provider}/runtime-config`|[`configure_channel_provider_runtime`](../../../../backend/app/gateway/routers/channel_connections.py#L682)|`ChannelProviderResponse`|—|
|POST `/api/channels/wechat/qr-login`|[`start_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L795)|`WechatQRLoginResponse`|—|
|POST `/api/channels/wechat/qr-login/{session_id}/poll`|[`poll_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L806)|`WechatQRLoginResponse`|—|
|DELETE `/api/channels/wechat/qr-login/{session_id}`|[`cancel_wechat_qr_login`](../../../../backend/app/gateway/routers/channel_connections.py#L825)|`Response`|—|

<a id="gateway-routers-channels"></a>
## gateway/routers/channels.py

[渠道消息如何复用聊天运行](../modules/channels.md) · [注册文件](../../../../backend/app/gateway/routers/channels.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/channels/`|[`get_channels_status`](../../../../backend/app/gateway/routers/channels.py#L30)|`ChannelStatusResponse`|—|
|POST `/api/channels/{name}/restart`|[`restart_channel`](../../../../backend/app/gateway/routers/channels.py#L42)|`ChannelRestartResponse`|—|

<a id="gateway-routers-console"></a>
## gateway/routers/console.py

[从请求标识追到用量、反馈和业务证据](../modules/observability.md) · [注册文件](../../../../backend/app/gateway/routers/console.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/console/stats`|[`console_stats`](../../../../backend/app/gateway/routers/console.py#L301)|`ConsoleStatsResponse`|require_permission(runs, read)|
|GET `/api/console/runs`|[`console_runs`](../../../../backend/app/gateway/routers/console.py#L375)|`ConsoleRunsResponse`|require_permission(runs, read)|
|GET `/api/console/usage`|[`console_usage`](../../../../backend/app/gateway/routers/console.py#L446)|`ConsoleUsageResponse`|require_permission(runs, read)|

<a id="gateway-routers-features"></a>
## gateway/routers/features.py

[Gateway 从导入到关停](../core/gateway.md) · [注册文件](../../../../backend/app/gateway/routers/features.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/features`|[`list_features`](../../../../backend/app/gateway/routers/features.py#L137)|`FeaturesResponse`|—|

<a id="gateway-routers-feedback"></a>
## gateway/routers/feedback.py

[从请求标识追到用量、反馈和业务证据](../modules/observability.md) · [注册文件](../../../../backend/app/gateway/routers/feedback.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|PUT `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`upsert_feedback`](../../../../backend/app/gateway/routers/feedback.py#L64)|`FeedbackResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|DELETE `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`delete_run_feedback`](../../../../backend/app/gateway/routers/feedback.py#L95)|`dict[str, bool]`|require_permission(threads, delete, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`create_feedback`](../../../../backend/app/gateway/routers/feedback.py#L115)|`FeedbackResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/feedback`|[`list_feedback`](../../../../backend/app/gateway/routers/feedback.py#L148)|`list[FeedbackResponse]`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/feedback/stats`|[`feedback_stats`](../../../../backend/app/gateway/routers/feedback.py#L160)|`FeedbackStatsResponse`|require_permission(threads, read, owner_check=True)|
|DELETE `/api/threads/{thread_id}/runs/{run_id}/feedback/{feedback_id}`|[`delete_feedback`](../../../../backend/app/gateway/routers/feedback.py#L172)|`dict[str, bool]`|require_permission(threads, delete, owner_check=True, require_existing=True)|

<a id="gateway-routers-github-webhooks"></a>
## gateway/routers/github_webhooks.py

[渠道消息如何复用聊天运行](../modules/channels.md) · [注册文件](../../../../backend/app/gateway/routers/github_webhooks.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/webhooks/github`|[`receive_github_webhook`](../../../../backend/app/gateway/routers/github_webhooks.py#L174)|`dict[str, Any]`|—|

<a id="gateway-routers-input-polish"></a>
## gateway/routers/input_polish.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/gateway/routers/input_polish.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/input-polish`|[`polish_input`](../../../../backend/app/gateway/routers/input_polish.py#L68)|`InputPolishResponse`|require_permission(runs, create)|

<a id="gateway-routers-integrations"></a>
## gateway/routers/integrations.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/integrations.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/integrations/lark/status`|[`get_lark_status`](../../../../backend/app/gateway/routers/integrations.py#L263)|`LarkIntegrationStatusResponse`|—|
|POST `/api/integrations/lark/install`|[`install_lark`](../../../../backend/app/gateway/routers/integrations.py#L273)|`LarkInstallResponse`|—|
|POST `/api/integrations/lark/config/start`|[`start_lark_app_config`](../../../../backend/app/gateway/routers/integrations.py#L307)|`LarkConfigStartResponse`|—|
|POST `/api/integrations/lark/config/complete`|[`complete_lark_app_config`](../../../../backend/app/gateway/routers/integrations.py#L327)|`LarkConfigCompleteResponse`|—|
|POST `/api/integrations/lark/config/credentials`|[`switch_lark_app_credentials`](../../../../backend/app/gateway/routers/integrations.py#L354)|`LarkConfigCompleteResponse`|—|
|POST `/api/integrations/lark/auth/start`|[`start_lark_browser_auth`](../../../../backend/app/gateway/routers/integrations.py#L377)|`LarkAuthStartResponse`|—|
|POST `/api/integrations/lark/auth/complete`|[`complete_lark_browser_auth`](../../../../backend/app/gateway/routers/integrations.py#L402)|`LarkAuthCompleteResponse`|—|

<a id="gateway-routers-knowledge"></a>
## gateway/routers/knowledge.py

[制度文档怎样变成可核对的引用](../modules/knowledge.md) · [注册文件](../../../../backend/app/gateway/routers/knowledge.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/knowledge/retrieval-catalog/datasets`|[`list_retrieval_catalog_datasets`](../../../../backend/app/gateway/routers/knowledge.py#L115)|`dict[str, Any]`|require_permission(threads, read)|
|GET `/api/knowledge/retrieval-catalog/datasets/{dataset_id}/documents`|[`list_retrieval_catalog_documents`](../../../../backend/app/gateway/routers/knowledge.py#L160)|`dict[str, Any]`|require_permission(threads, read)|

<a id="gateway-routers-managed-models"></a>
## gateway/routers/managed_models.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/gateway/routers/managed_models.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/managed-models`|[`list_managed_models`](../../../../backend/app/gateway/routers/managed_models.py#L38)|—|—|
|PUT `/api/managed-models`|[`save_model`](../../../../backend/app/gateway/routers/managed_models.py#L75)|—|—|
|POST `/api/managed-models/test`|[`test_model`](../../../../backend/app/gateway/routers/managed_models.py#L104)|—|—|

<a id="gateway-routers-mcp"></a>
## gateway/routers/mcp.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/mcp.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/mcp/config`|[`get_mcp_configuration`](../../../../backend/app/gateway/routers/mcp.py#L1151)|`McpConfigResponse`|—|
|POST `/api/mcp/cache/reset`|[`reset_mcp_tools_cache_endpoint`](../../../../backend/app/gateway/routers/mcp.py#L1486)|`McpCacheResetResponse`|—|
|PUT `/api/mcp/config`|[`update_mcp_configuration`](../../../../backend/app/gateway/routers/mcp.py#L1515)|`McpConfigResponse`|—|
|POST `/api/mcp/config/servers`|[`create_mcp_servers`](../../../../backend/app/gateway/routers/mcp.py#L1576)|`McpConfigResponse`|—|
|PUT `/api/mcp/config/server`|[`update_mcp_server`](../../../../backend/app/gateway/routers/mcp.py#L1598)|`McpConfigResponse`|—|
|DELETE `/api/mcp/config/servers/{server_name:path}`|[`delete_mcp_server`](../../../../backend/app/gateway/routers/mcp.py#L1623)|`McpConfigResponse`|—|
|PATCH `/api/mcp/config`|[`update_mcp_server_state`](../../../../backend/app/gateway/routers/mcp.py#L1646)|`McpConfigResponse`|—|

<a id="gateway-routers-mcp-oauth"></a>
## gateway/routers/mcp_oauth.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/mcp_oauth.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/mcp/oauth/start`|[`start_oauth`](../../../../backend/app/gateway/routers/mcp_oauth.py#L131)|`StartResponse`|—|
|GET `/api/mcp/oauth/callback`|[`oauth_callback`](../../../../backend/app/gateway/routers/mcp_oauth.py#L144)|—|—|
|GET `/api/mcp/oauth/status`|[`oauth_status`](../../../../backend/app/gateway/routers/mcp_oauth.py#L162)|`StatusResponse`|—|
|DELETE `/api/mcp/oauth/connections/{scope}/{server_name:path}`|[`disconnect_oauth`](../../../../backend/app/gateway/routers/mcp_oauth.py#L174)|`ConnectionResponse`|—|

<a id="gateway-routers-mcp-tasks"></a>
## gateway/routers/mcp_tasks.py

[普通委派、批量子任务与 MCP 长任务](../modules/background.md) · [注册文件](../../../../backend/app/gateway/routers/mcp_tasks.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/threads/{thread_id}/mcp-tasks`|[`list_mcp_tasks`](../../../../backend/app/gateway/routers/mcp_tasks.py#L94)|`list[dict[str, Any]]`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/mcp-tasks/{task_id}`|[`get_mcp_task`](../../../../backend/app/gateway/routers/mcp_tasks.py#L129)|`dict[str, Any]`|require_permission(threads, read, owner_check=True)|
|POST `/api/threads/{thread_id}/mcp-tasks/{task_id}/cancel`|[`cancel_mcp_task`](../../../../backend/app/gateway/routers/mcp_tasks.py#L171)|`dict[str, Any]`|require_permission(threads, write, owner_check=True)|

<a id="gateway-routers-memory"></a>
## gateway/routers/memory.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/memory.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/memory`|[`get_memory`](../../../../backend/app/gateway/routers/memory.py#L263)|`MemoryResponse`|require_permission(memory, read)|
|POST `/api/memory/reload`|[`reload_memory`](../../../../backend/app/gateway/routers/memory.py#L316)|`MemoryResponse`|require_permission(memory, read)|
|DELETE `/api/memory`|[`clear_memory`](../../../../backend/app/gateway/routers/memory.py#L361)|`MemoryResponse`|require_permission(memory, write)|
|POST `/api/memory/facts`|[`create_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L392)|`MemoryResponse`|require_permission(memory, write)|
|DELETE `/api/memory/facts/{fact_id}`|[`delete_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L431)|`MemoryResponse`|require_permission(memory, write)|
|PATCH `/api/memory/facts/{fact_id}`|[`update_memory_fact_endpoint`](../../../../backend/app/gateway/routers/memory.py#L465)|`MemoryResponse`|require_permission(memory, write)|
|GET `/api/memory/export`|[`export_memory`](../../../../backend/app/gateway/routers/memory.py#L504)|`MemoryResponse`|require_permission(memory, read)|
|POST `/api/memory/import`|[`import_memory`](../../../../backend/app/gateway/routers/memory.py#L525)|`MemoryResponse`|require_permission(memory, write)|
|GET `/api/memory/config`|[`get_memory_config_endpoint`](../../../../backend/app/gateway/routers/memory.py#L558)|`MemoryConfigResponse`|require_permission(memory, read)|
|GET `/api/memory/status`|[`get_memory_status`](../../../../backend/app/gateway/routers/memory.py#L609)|`MemoryStatusResponse`|require_permission(memory, read)|

<a id="gateway-routers-model-images"></a>
## gateway/routers/model_images.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/gateway/routers/model_images.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/model-images`|[`get_model_image`](../../../../backend/app/gateway/routers/model_images.py#L38)|`Response`|—|
|HEAD `/api/aiwp/model-images`|[`get_model_image`](../../../../backend/app/gateway/routers/model_images.py#L38)|`Response`|—|

<a id="gateway-routers-models"></a>
## gateway/routers/models.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/gateway/routers/models.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/models`|[`list_models`](../../../../backend/app/gateway/routers/models.py#L112)|`ModelsListResponse`|—|
|GET `/api/models/{model_name}`|[`get_model`](../../../../backend/app/gateway/routers/models.py#L174)|`ModelResponse`|—|

<a id="gateway-routers-personal-mcp"></a>
## gateway/routers/personal_mcp.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/personal_mcp.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/mcp/personal/config`|[`get_configuration`](../../../../backend/app/gateway/routers/personal_mcp.py#L120)|`mcp.McpConfigResponse`|—|
|POST `/api/mcp/personal/config/servers`|[`create_servers`](../../../../backend/app/gateway/routers/personal_mcp.py#L135)|`mcp.McpConfigResponse`|—|
|PUT `/api/mcp/personal/config/server`|[`update_server`](../../../../backend/app/gateway/routers/personal_mcp.py#L140)|`mcp.McpConfigResponse`|—|
|PATCH `/api/mcp/personal/config`|[`update_state`](../../../../backend/app/gateway/routers/personal_mcp.py#L145)|`mcp.McpConfigResponse`|—|
|DELETE `/api/mcp/personal/config/servers/{server_name:path}`|[`delete_server`](../../../../backend/app/gateway/routers/personal_mcp.py#L150)|`mcp.McpConfigResponse`|—|

<a id="gateway-routers-plugins"></a>
## gateway/routers/plugins.py

[从扩展声明追到每次运行](../core/extensions.md) · [注册文件](../../../../backend/app/gateway/routers/plugins.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/plugins`|[`list_plugins`](../../../../backend/app/gateway/routers/plugins.py#L27)|—|—|
|GET `/api/plugins/modules/{module}/{revision}.mjs`|[`plugin_module`](../../../../backend/app/gateway/routers/plugins.py#L60)|—|—|
|GET `/api/plugins/{namespace}/assets/{revision}/{path:path}`|[`plugin_asset`](../../../../backend/app/gateway/routers/plugins.py#L71)|—|—|
|POST `/api/plugins/{namespace}/actions/{action_name}`|[`invoke_plugin_action`](../../../../backend/app/gateway/routers/plugins.py#L94)|—|—|

<a id="gateway-routers-project-documents"></a>
## gateway/routers/project_documents.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/project_documents.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/projects/{project_id}/documents`|[`list_project_documents`](../../../../backend/app/gateway/routers/project_documents.py#L142)|`ProjectDocumentListResponse`|require_permission(projects, read)|
|POST `/api/projects/{project_id}/documents`|[`upload_project_document`](../../../../backend/app/gateway/routers/project_documents.py#L166)|`ProjectDocumentUploadResponse`|require_permission(projects, write)|
|POST `/api/projects/{project_id}/documents/from-thread`|[`promote_thread_file_to_shelf`](../../../../backend/app/gateway/routers/project_documents.py#L270)|`ProjectDocumentUploadResponse`|require_permission(projects, write)、require_permission(threads, read)|
|POST `/api/projects/{project_id}/documents/{document_id}/attach-to-thread/{thread_id}`|[`attach_project_document_to_thread`](../../../../backend/app/gateway/routers/project_documents.py#L338)|`AttachDocumentResponse`|require_permission(projects, write)、require_permission(threads, write, owner_check=True, require_existing=True)|
|GET `/api/projects/{project_id}/documents/{document_id}/content`|[`get_project_document_content`](../../../../backend/app/gateway/routers/project_documents.py#L412)|`FileResponse`|require_permission(projects, read)|
|DELETE `/api/projects/{project_id}/documents/{document_id}`|[`delete_project_document`](../../../../backend/app/gateway/routers/project_documents.py#L486)|`None`|require_permission(projects, delete)|

<a id="gateway-routers-project-thread-files"></a>
## gateway/routers/project_thread_files.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/project_thread_files.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/projects/{project_id}/thread-files`|[`list_project_thread_files`](../../../../backend/app/gateway/routers/project_thread_files.py#L106)|`ThreadFilesResponse`|require_permission(projects, read)、require_permission(threads, read)|

<a id="gateway-routers-projects"></a>
## gateway/routers/projects.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/projects.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/projects`|[`create_project`](../../../../backend/app/gateway/routers/projects.py#L119)|`ProjectResponse`|require_permission(projects, write)|
|GET `/api/projects`|[`list_projects`](../../../../backend/app/gateway/routers/projects.py#L127)|`ProjectListResponse`|require_permission(projects, read)|
|GET `/api/projects/config`|[`get_projects_config`](../../../../backend/app/gateway/routers/projects.py#L134)|`ProjectsConfigResponse`|require_permission(projects, read)|
|GET `/api/projects/{project_id}`|[`get_project`](../../../../backend/app/gateway/routers/projects.py#L149)|`ProjectResponse`|require_permission(projects, read)|
|PATCH `/api/projects/{project_id}`|[`patch_project`](../../../../backend/app/gateway/routers/projects.py#L158)|`ProjectResponse`|require_permission(projects, write)|
|POST `/api/projects/{project_id}/archive`|[`archive_project`](../../../../backend/app/gateway/routers/projects.py#L168)|`ProjectResponse`|require_permission(projects, write)|
|POST `/api/projects/{project_id}/restore`|[`restore_project`](../../../../backend/app/gateway/routers/projects.py#L177)|`ProjectResponse`|require_permission(projects, write)|
|DELETE `/api/projects/{project_id}`|[`delete_project`](../../../../backend/app/gateway/routers/projects.py#L186)|`None`|require_permission(projects, delete)|
|GET `/api/projects/{project_id}/threads`|[`list_project_threads`](../../../../backend/app/gateway/routers/projects.py#L194)|`list[ProjectThreadResponse]`|require_permission(projects, read)、require_permission(threads, read)|

<a id="gateway-routers-runs"></a>
## gateway/routers/runs.py

[一条消息的三条执行线](../core/runtime.md) · [注册文件](../../../../backend/app/gateway/routers/runs.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/runs/stream`|[`stateless_stream`](../../../../backend/app/gateway/routers/runs.py#L42)|`StreamingResponse`|require_permission(runs, create)|
|POST `/api/runs/wait`|[`stateless_wait`](../../../../backend/app/gateway/routers/runs.py#L63)|`dict`|require_permission(runs, create)|
|GET `/api/runs/{run_id}/messages`|[`run_messages`](../../../../backend/app/gateway/routers/runs.py#L115)|`dict`|require_permission(runs, read)|
|GET `/api/runs/{run_id}/feedback`|[`run_feedback`](../../../../backend/app/gateway/routers/runs.py#L146)|`list[dict]`|require_permission(runs, read)|

<a id="gateway-routers-scheduled-tasks"></a>
## gateway/routers/scheduled_tasks.py

[从计划定义到一次投递](../modules/scheduler.md) · [注册文件](../../../../backend/app/gateway/routers/scheduled_tasks.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/scheduled-tasks/preview-cron`|[`preview_cron_schedule`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L196)|`CronPreviewResponse`|require_permission(threads, read)|
|GET `/api/scheduled-tasks`|[`list_scheduled_tasks`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L207)|—|require_permission(threads, read)|
|POST `/api/scheduled-tasks`|[`create_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L218)|—|require_permission(threads, write)、require_permission(runs, create)|
|GET `/api/scheduled-tasks/{task_id}`|[`get_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L255)|—|require_permission(threads, read)|
|PATCH `/api/scheduled-tasks/{task_id}`|[`update_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L269)|—|require_permission(threads, write)、require_permission(runs, create)|
|POST `/api/scheduled-tasks/{task_id}/pause`|[`pause_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L315)|—|require_permission(threads, write)|
|POST `/api/scheduled-tasks/{task_id}/resume`|[`resume_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L349)|—|require_permission(threads, write)、require_permission(runs, create)|
|POST `/api/scheduled-tasks/{task_id}/trigger`|[`trigger_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L386)|—|require_permission(threads, write)、require_permission(runs, create)|
|DELETE `/api/scheduled-tasks/{task_id}`|[`delete_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L412)|—|require_permission(threads, write)|
|GET `/api/scheduled-tasks/{task_id}/runs`|[`list_scheduled_task_runs`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L432)|—|require_permission(threads, read)|
|GET `/api/threads/{thread_id}/scheduled-tasks`|[`list_thread_scheduled_tasks`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L453)|—|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/scheduled-task-events`|[`list_thread_scheduled_task_events`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L464)|—|require_permission(threads, read, owner_check=True)|

<a id="gateway-routers-skills"></a>
## gateway/routers/skills.py

[工具、技能、MCP 与集成](../modules/tools.md) · [注册文件](../../../../backend/app/gateway/routers/skills.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/skills`|[`list_skills`](../../../../backend/app/gateway/routers/skills.py#L402)|`SkillsListResponse`|—|
|POST `/api/skills/install`|[`install_skill`](../../../../backend/app/gateway/routers/skills.py#L430)|`SkillInstallResponse`|—|
|POST `/api/skills/install/upload`|[`upload_and_install_skill`](../../../../backend/app/gateway/routers/skills.py#L461)|`SkillInstallResponse`|—|
|POST `/api/skills/reload`|[`reload_skills`](../../../../backend/app/gateway/routers/skills.py#L502)|`SkillReloadResponse`|—|
|GET `/api/skills/custom`|[`list_custom_skills`](../../../../backend/app/gateway/routers/skills.py#L546)|`SkillsListResponse`|—|
|GET `/api/skills/custom/{skill_name}/export-manifest`|[`preview_custom_skill_export`](../../../../backend/app/gateway/routers/skills.py#L568)|`SkillExportManifestResponse`|—|
|GET `/api/skills/custom/{skill_name}/export`|[`download_custom_skill_export`](../../../../backend/app/gateway/routers/skills.py#L588)|`Response`|—|
|GET `/api/skills/custom/{skill_name}`|[`get_custom_skill`](../../../../backend/app/gateway/routers/skills.py#L609)|`CustomSkillContentResponse`|—|
|PUT `/api/skills/custom/{skill_name}`|[`update_custom_skill`](../../../../backend/app/gateway/routers/skills.py#L641)|`CustomSkillContentResponse`|—|
|DELETE `/api/skills/custom/{skill_name}`|[`delete_custom_skill`](../../../../backend/app/gateway/routers/skills.py#L699)|`dict[str, bool]`|—|
|GET `/api/skills/custom/{skill_name}/history`|[`get_custom_skill_history`](../../../../backend/app/gateway/routers/skills.py#L740)|`CustomSkillHistoryResponse`|—|
|POST `/api/skills/custom/{skill_name}/rollback`|[`rollback_custom_skill`](../../../../backend/app/gateway/routers/skills.py#L766)|`CustomSkillContentResponse`|—|
|GET `/api/skills/{skill_name}`|[`get_skill`](../../../../backend/app/gateway/routers/skills.py#L844)|`SkillResponse`|—|
|PUT `/api/skills/{skill_name}`|[`update_skill`](../../../../backend/app/gateway/routers/skills.py#L925)|`SkillResponse`|—|

<a id="gateway-routers-subagent-batches"></a>
## gateway/routers/subagent_batches.py

[普通委派、批量子任务与 MCP 长任务](../modules/background.md) · [注册文件](../../../../backend/app/gateway/routers/subagent_batches.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/threads/{thread_id}/subagent-batches`|[`list_batches`](../../../../backend/app/gateway/routers/subagent_batches.py#L41)|`list[dict]`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/subagent-batches/{batch_id}`|[`get_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L48)|`dict`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/subagent-batches/{batch_id}/items`|[`list_batch_items`](../../../../backend/app/gateway/routers/subagent_batches.py#L55)|`list[dict]`|require_permission(threads, read, owner_check=True)|
|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/pause`|[`pause_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L71)|`dict`|require_permission(threads, write, owner_check=True)|
|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/resume`|[`resume_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L78)|`dict`|require_permission(threads, write, owner_check=True)|
|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/cancel`|[`cancel_batch`](../../../../backend/app/gateway/routers/subagent_batches.py#L85)|`dict`|require_permission(threads, write, owner_check=True)|
|POST `/api/threads/{thread_id}/subagent-batches/{batch_id}/items/{item_id}/retry`|[`retry_batch_item`](../../../../backend/app/gateway/routers/subagent_batches.py#L97)|`dict`|require_permission(threads, write, owner_check=True)|
|GET `/api/threads/{thread_id}/subagent-batches/{batch_id}/results.jsonl`|[`export_batch_results`](../../../../backend/app/gateway/routers/subagent_batches.py#L107)|`StreamingResponse`|require_permission(threads, read, owner_check=True)|

<a id="gateway-routers-subagents"></a>
## gateway/routers/subagents.py

[普通委派、批量子任务与 MCP 长任务](../modules/background.md) · [注册文件](../../../../backend/app/gateway/routers/subagents.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/subagents`|[`list_subagents`](../../../../backend/app/gateway/routers/subagents.py#L176)|`SubagentsListResponse`|—|
|GET `/api/subagents/options`|[`list_subagent_options`](../../../../backend/app/gateway/routers/subagents.py#L185)|`SubagentOptionsResponse`|require_permission(agents, read)|
|POST `/api/subagents`|[`create_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L202)|`SubagentResponse`|—|
|PUT `/api/subagents/{name}`|[`update_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L227)|`SubagentResponse`|—|
|DELETE `/api/subagents/{name}`|[`delete_managed_subagent`](../../../../backend/app/gateway/routers/subagents.py#L263)|`None`|—|

<a id="gateway-routers-suggestions"></a>
## gateway/routers/suggestions.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/gateway/routers/suggestions.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/suggestions/config`|[`get_suggestions_config`](../../../../backend/app/gateway/routers/suggestions.py#L94)|`SuggestionsConfigResponse`|—|
|POST `/api/threads/{thread_id}/suggestions`|[`generate_suggestions`](../../../../backend/app/gateway/routers/suggestions.py#L107)|`SuggestionsResponse`|require_permission(threads, read, owner_check=True)|

<a id="gateway-routers-thread-activity"></a>
## gateway/routers/thread_activity.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/thread_activity.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/thread-activity`|[`list_thread_activity`](../../../../backend/app/gateway/routers/thread_activity.py#L85)|`ThreadActivityResponse`|require_permission(threads, read)|

<a id="gateway-routers-thread-files"></a>
## gateway/routers/thread_files.py

[从上传的字节到下载的成果](../modules/files.md) · [注册文件](../../../../backend/app/gateway/routers/thread_files.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/threads/{thread_id}/files`|[`list_thread_files`](../../../../backend/app/gateway/routers/thread_files.py#L82)|`CatalogResponse`|require_permission(threads, read)|
|GET `/api/threads/{thread_id}/files/directory`|[`list_thread_directory`](../../../../backend/app/gateway/routers/thread_files.py#L91)|`DirectoryResponse`|require_permission(threads, read)|

<a id="gateway-routers-thread-runs"></a>
## gateway/routers/thread_runs.py

[一条消息的三条执行线](../core/runtime.md) · [注册文件](../../../../backend/app/gateway/routers/thread_runs.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/threads/{thread_id}/runs/regenerate/prepare`|[`prepare_regenerate_run`](../../../../backend/app/gateway/routers/thread_runs.py#L942)|`RegeneratePrepareResponse`|require_permission(runs, create, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs/edit-regenerate/prepare`|[`prepare_edit_regenerate_run`](../../../../backend/app/gateway/routers/thread_runs.py#L953)|`EditRegeneratePrepareResponse`|require_permission(runs, create, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs`|[`create_run`](../../../../backend/app/gateway/routers/thread_runs.py#L964)|`RunResponse`|require_permission(runs, create, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs/stream`|[`stream_run`](../../../../backend/app/gateway/routers/thread_runs.py#L982)|`StreamingResponse`|require_permission(runs, create, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs/wait`|[`wait_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1032)|`dict`|require_permission(runs, create, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}/runs`|[`list_runs`](../../../../backend/app/gateway/routers/thread_runs.py#L1194)|`list[RunResponse]`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/page`|[`list_runs_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1204)|`ThreadRunsPageResponse`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}`|[`get_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1246)|`RunResponse`|require_permission(runs, read, owner_check=True)|
|POST `/api/threads/{thread_id}/runs/{run_id}/cancel`|[`cancel_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1258)|`Response`|require_permission(runs, cancel, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/join`|[`join_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1319)|`StreamingResponse`|require_permission(runs, read, owner_check=True)|
|POST `/api/threads/{thread_id}/runs/{run_id}/stream`|[`stream_existing_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1429)|`None`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/stream`|[`join_existing_run_stream`](../../../../backend/app/gateway/routers/thread_runs.py#L1447)|`None`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/messages`|[`list_thread_messages`](../../../../backend/app/gateway/routers/thread_runs.py#L1459)|`list[dict]`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/messages/page`|[`list_thread_messages_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1599)|`ThreadMessagesPageResponse`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/messages`|[`list_run_messages`](../../../../backend/app/gateway/routers/thread_runs.py#L1627)|`dict`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/artifacts/archive`|[`get_run_artifact_archive_manifest`](../../../../backend/app/gateway/routers/thread_runs.py#L1745)|`ArtifactArchiveManifestResponse`|require_permission(runs, read, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/runs/{run_id}/artifacts/archive`|[`create_run_artifact_archive`](../../../../backend/app/gateway/routers/thread_runs.py#L1758)|`StreamingResponse`|require_permission(runs, read, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/events`|[`list_run_events`](../../../../backend/app/gateway/routers/thread_runs.py#L1817)|`list[dict]`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/workspace-changes`|[`get_run_workspace_changes`](../../../../backend/app/gateway/routers/thread_runs.py#L1857)|`dict`|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/token-usage`|[`thread_token_usage`](../../../../backend/app/gateway/routers/thread_runs.py#L1880)|`ThreadTokenUsageResponse`|require_permission(threads, read, owner_check=True)|

<a id="gateway-routers-threads"></a>
## gateway/routers/threads.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/threads.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|DELETE `/api/threads/{thread_id}`|[`delete_thread_data`](../../../../backend/app/gateway/routers/threads.py#L748)|`ThreadDeleteResponse`|require_permission(threads, delete, owner_check=True, require_existing=True)|
|POST `/api/threads`|[`create_thread`](../../../../backend/app/gateway/routers/threads.py#L974)|`ThreadResponse`|require_permission(threads, write)|
|POST `/api/threads/{thread_id}/branches`|[`branch_thread`](../../../../backend/app/gateway/routers/threads.py#L1072)|`ThreadBranchResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|POST `/api/threads/search`|[`search_threads`](../../../../backend/app/gateway/routers/threads.py#L1296)|`list[ThreadResponse]`|require_permission(threads, read)|
|POST `/api/threads/{thread_id}/read`|[`mark_thread_read`](../../../../backend/app/gateway/routers/threads.py#L1360)|`ThreadReadResponse`|require_permission(threads, read, owner_check=True, require_existing=True)|
|PATCH `/api/threads/{thread_id}`|[`patch_thread`](../../../../backend/app/gateway/routers/threads.py#L1376)|`ThreadResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/move`|[`move_thread`](../../../../backend/app/gateway/routers/threads.py#L1415)|`ThreadResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}`|[`get_thread`](../../../../backend/app/gateway/routers/threads.py#L1436)|`ThreadResponse`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/goal`|[`get_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1492)|`ThreadGoalResponse`|require_permission(threads, read, owner_check=True)|
|PUT `/api/threads/{thread_id}/goal`|[`set_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1505)|`ThreadGoalResponse`|require_permission(threads, write, owner_check=True)|
|DELETE `/api/threads/{thread_id}/goal`|[`clear_thread_goal`](../../../../backend/app/gateway/routers/threads.py#L1531)|`ThreadGoalResponse`|require_permission(threads, write, owner_check=True)|
|POST `/api/threads/{thread_id}/compact`|[`compact_thread`](../../../../backend/app/gateway/routers/threads.py#L1564)|`ThreadCompactResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|GET `/api/threads/{thread_id}/state`|[`get_thread_state`](../../../../backend/app/gateway/routers/threads.py#L1624)|`ThreadStateResponse`|require_permission(threads, read, owner_check=True)|
|POST `/api/threads/{thread_id}/state`|[`update_thread_state`](../../../../backend/app/gateway/routers/threads.py#L1680)|`ThreadStateResponse`|require_permission(threads, write, owner_check=True, require_existing=True)|
|POST `/api/threads/{thread_id}/history`|[`get_thread_history`](../../../../backend/app/gateway/routers/threads.py#L1882)|`list[HistoryEntry]`|require_permission(threads, read, owner_check=True)|

<a id="gateway-routers-trash"></a>
## gateway/routers/trash.py

[Agent、项目、线程和记忆](../modules/conversation.md) · [注册文件](../../../../backend/app/gateway/routers/trash.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/trash/documents`|[`list_trash_documents`](../../../../backend/app/gateway/routers/trash.py#L139)|`TrashListResponse`|require_permission(projects, read)|
|POST `/api/trash/documents/{document_id}/restore`|[`restore_trash_document`](../../../../backend/app/gateway/routers/trash.py#L173)|`RestoreResponse`|require_permission(projects, write)|
|POST `/api/trash/documents/{document_id}/purge`|[`purge_trash_document`](../../../../backend/app/gateway/routers/trash.py#L210)|`None`|require_permission(projects, delete)|
|POST `/api/trash/purge`|[`empty_trash`](../../../../backend/app/gateway/routers/trash.py#L228)|`PurgeResponse`|require_permission(projects, delete)|

<a id="gateway-routers-uploads"></a>
## gateway/routers/uploads.py

[从上传的字节到下载的成果](../modules/files.md) · [注册文件](../../../../backend/app/gateway/routers/uploads.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/threads/{thread_id}/uploads`|[`upload_files`](../../../../backend/app/gateway/routers/uploads.py#L391)|`UploadResponse`|require_permission(threads, write, owner_check=True, require_existing=False)|
|GET `/api/threads/{thread_id}/uploads/limits`|[`get_upload_limits`](../../../../backend/app/gateway/routers/uploads.py#L476)|`UploadLimits`|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/uploads/list`|[`list_uploaded_files`](../../../../backend/app/gateway/routers/uploads.py#L487)|`UploadListResponse`|require_permission(threads, read, owner_check=True)|
|DELETE `/api/threads/{thread_id}/uploads/{filename}`|[`delete_uploaded_file`](../../../../backend/app/gateway/routers/uploads.py#L499)|`dict`|require_permission(threads, delete, owner_check=True, require_existing=True)|

<a id="gateway-routers-user-preferences"></a>
## gateway/routers/user_preferences.py

[当前用户、角色与资源边界](../modules/identity.md) · [注册文件](../../../../backend/app/gateway/routers/user_preferences.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/v1/auth/preferences`|[`get_preferences`](../../../../backend/app/gateway/routers/user_preferences.py#L70)|`PreferencesResponse`|—|
|PATCH `/api/v1/auth/preferences`|[`patch_preferences`](../../../../backend/app/gateway/routers/user_preferences.py#L94)|`Response`|—|

<a id="aiwp-browser-governance-router"></a>
## aiwp/browser_governance/router.py

[浏览器 Live、站点策略与人工交接](../modules/browser.md) · [注册文件](../../../../backend/app/aiwp/browser_governance/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/browser/auth-states`|[`list_auth`](../../../../backend/app/aiwp/browser_governance/router.py#L77)|—|—|
|DELETE `/api/aiwp/v1/browser/auth-states`|[`clear_all`](../../../../backend/app/aiwp/browser_governance/router.py#L85)|—|—|
|DELETE `/api/aiwp/v1/browser/auth-states/{policy_id}`|[`clear_policy`](../../../../backend/app/aiwp/browser_governance/router.py#L89)|—|—|
|DELETE `/api/aiwp/v1/browser/systems/{system_id}/auth-states`|[`clear_system`](../../../../backend/app/aiwp/browser_governance/router.py#L93)|—|—|
|GET `/api/aiwp/v1/admin/browser/meta`|[`meta`](../../../../backend/app/aiwp/browser_governance/router.py#L103)|—|—|
|GET `/api/aiwp/v1/admin/browser/policies`|[`policies`](../../../../backend/app/aiwp/browser_governance/router.py#L107)|—|—|
|POST `/api/aiwp/v1/admin/browser/policies`|[`create`](../../../../backend/app/aiwp/browser_governance/router.py#L113)|—|—|
|PATCH `/api/aiwp/v1/admin/browser/policies/{policy_id}`|[`patch`](../../../../backend/app/aiwp/browser_governance/router.py#L122)|—|—|
|DELETE `/api/aiwp/v1/admin/browser/policies/{policy_id}`|[`delete`](../../../../backend/app/aiwp/browser_governance/router.py#L132)|—|—|
|GET `/api/aiwp/v1/admin/browser/sessions`|[`sessions`](../../../../backend/app/aiwp/browser_governance/router.py#L141)|—|—|
|POST `/api/aiwp/v1/admin/browser/sessions/{session_id}/terminate`|[`terminate`](../../../../backend/app/aiwp/browser_governance/router.py#L148)|—|—|
|POST `/api/aiwp/v1/admin/browser/auth-states/revoke`|[`revoke`](../../../../backend/app/aiwp/browser_governance/router.py#L155)|—|—|
|GET `/api/aiwp/v1/admin/browser/audit-logs`|[`audits`](../../../../backend/app/aiwp/browser_governance/router.py#L160)|—|—|

<a id="aiwp-business-router"></a>
## aiwp/business/router.py

[业务连接中心的读写边界](../modules/business.md) · [注册文件](../../../../backend/app/aiwp/business/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/business/meta`|[`meta`](../../../../backend/app/aiwp/business/router.py#L127)|—|—|
|GET `/api/aiwp/v1/business/directory/users`|[`directory_users`](../../../../backend/app/aiwp/business/router.py#L131)|—|—|
|GET `/api/aiwp/v1/business/systems`|[`systems`](../../../../backend/app/aiwp/business/router.py#L138)|—|—|
|GET `/api/aiwp/v1/business/overview`|[`overview`](../../../../backend/app/aiwp/business/router.py#L149)|—|—|
|POST `/api/aiwp/v1/business/systems`|[`system_create`](../../../../backend/app/aiwp/business/router.py#L153)|—|—|
|GET `/api/aiwp/v1/business/systems/{system_id}`|[`system_get`](../../../../backend/app/aiwp/business/router.py#L157)|—|—|
|PATCH `/api/aiwp/v1/business/systems/{system_id}`|[`system_patch`](../../../../backend/app/aiwp/business/router.py#L161)|—|—|
|GET `/api/aiwp/v1/business/systems/{system_id}/impact`|[`system_impact`](../../../../backend/app/aiwp/business/router.py#L165)|—|—|
|GET `/api/aiwp/v1/business/connections/{connection_id}/impact`|[`connection_impact`](../../../../backend/app/aiwp/business/router.py#L169)|—|—|
|GET `/api/aiwp/v1/business/systems/{system_id}/image`|[`system_image`](../../../../backend/app/aiwp/business/router.py#L173)|—|—|
|PUT `/api/aiwp/v1/business/systems/{system_id}/image`|[`system_image_upload`](../../../../backend/app/aiwp/business/router.py#L178)|—|—|
|DELETE `/api/aiwp/v1/business/systems/{system_id}/image`|[`system_image_remove`](../../../../backend/app/aiwp/business/router.py#L182)|—|—|
|GET `/api/aiwp/v1/business/systems/{system_id}/context`|[`system_context`](../../../../backend/app/aiwp/business/router.py#L188)|—|—|
|PUT `/api/aiwp/v1/business/systems/{system_id}/context`|[`system_context_update`](../../../../backend/app/aiwp/business/router.py#L192)|—|—|
|GET `/api/aiwp/v1/business/systems/{system_id}/connections`|[`connections`](../../../../backend/app/aiwp/business/router.py#L196)|—|—|
|POST `/api/aiwp/v1/business/systems/{system_id}/connections`|[`connection_create`](../../../../backend/app/aiwp/business/router.py#L211)|—|—|
|GET `/api/aiwp/v1/business/connections/{connection_id}`|[`connection_get`](../../../../backend/app/aiwp/business/router.py#L215)|—|—|
|PATCH `/api/aiwp/v1/business/connections/{connection_id}`|[`connection_patch`](../../../../backend/app/aiwp/business/router.py#L219)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/circuit-breaker/reset`|[`reset_protection`](../../../../backend/app/aiwp/business/router.py#L223)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/test`|[`connection_test`](../../../../backend/app/aiwp/business/router.py#L227)|—|—|
|GET `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential`](../../../../backend/app/aiwp/business/router.py#L234)|—|—|
|PUT `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential_update`](../../../../backend/app/aiwp/business/router.py#L238)|—|—|
|DELETE `/api/aiwp/v1/business/connections/{connection_id}/user-credential`|[`user_credential_clear`](../../../../backend/app/aiwp/business/router.py#L242)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/tools/sync`|[`tool_sync`](../../../../backend/app/aiwp/business/router.py#L246)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/mcp-discovery`|[`discovery`](../../../../backend/app/aiwp/business/router.py#L250)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/openapi-imports`|[`openapi_import`](../../../../backend/app/aiwp/business/router.py#L254)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/openapi-imports/url`|[`openapi_url`](../../../../backend/app/aiwp/business/router.py#L258)|—|—|
|POST `/api/aiwp/v1/business/openapi-imports/{import_id}/apply`|[`openapi_apply`](../../../../backend/app/aiwp/business/router.py#L262)|—|—|
|GET `/api/aiwp/v1/business/http-operations`|[`http_operations`](../../../../backend/app/aiwp/business/router.py#L266)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/http-operations`|[`http_operation_create`](../../../../backend/app/aiwp/business/router.py#L279)|—|—|
|GET `/api/aiwp/v1/business/http-operations/{operation_id}`|[`http_operation_get`](../../../../backend/app/aiwp/business/router.py#L283)|—|—|
|PATCH `/api/aiwp/v1/business/http-operations/{operation_id}`|[`http_operation_patch`](../../../../backend/app/aiwp/business/router.py#L287)|—|—|
|GET `/api/aiwp/v1/business/http-operations/{operation_id}/versions`|[`http_operation_versions`](../../../../backend/app/aiwp/business/router.py#L291)|—|—|
|POST `/api/aiwp/v1/business/http-operations/{operation_id}/test`|[`http_operation_test`](../../../../backend/app/aiwp/business/router.py#L295)|—|—|
|POST `/api/aiwp/v1/business/http-operations/{operation_id}/derive-tool`|[`derive_tool`](../../../../backend/app/aiwp/business/router.py#L299)|—|—|
|GET `/api/aiwp/v1/business/tools`|[`tools`](../../../../backend/app/aiwp/business/router.py#L303)|—|—|
|POST `/api/aiwp/v1/business/tools/batch-publish`|[`batch_publish`](../../../../backend/app/aiwp/business/router.py#L318)|—|—|
|GET `/api/aiwp/v1/business/tool-grants`|[`tool_grants`](../../../../backend/app/aiwp/business/router.py#L322)|—|—|
|POST `/api/aiwp/v1/business/tool-grants/batch`|[`grant_batch`](../../../../backend/app/aiwp/business/router.py#L334)|—|—|
|POST `/api/aiwp/v1/business/trials`|[`trial_create`](../../../../backend/app/aiwp/business/router.py#L338)|—|—|
|POST `/api/aiwp/v1/business/connector-packages/preview`|[`package_preview`](../../../../backend/app/aiwp/business/router.py#L342)|—|—|
|GET `/api/aiwp/v1/business/connector-packages/previews/{preview_id}`|[`package_preview_get`](../../../../backend/app/aiwp/business/router.py#L353)|—|—|
|GET `/api/aiwp/v1/business/connector-packages`|[`packages`](../../../../backend/app/aiwp/business/router.py#L357)|—|—|
|POST `/api/aiwp/v1/business/connector-packages`|[`package_register`](../../../../backend/app/aiwp/business/router.py#L370)|—|—|
|GET `/api/aiwp/v1/business/connector-packages/{package_id}`|[`package_get`](../../../../backend/app/aiwp/business/router.py#L374)|—|—|
|POST `/api/aiwp/v1/business/connector-packages/{package_id}/review`|[`package_review`](../../../../backend/app/aiwp/business/router.py#L378)|—|—|
|POST `/api/aiwp/v1/business/connector-packages/{package_id}/install`|[`package_install`](../../../../backend/app/aiwp/business/router.py#L382)|—|—|
|POST `/api/aiwp/v1/business/connector-packages/{package_id}/disable`|[`package_disable`](../../../../backend/app/aiwp/business/router.py#L386)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/connector-version-preview`|[`package_version_preview`](../../../../backend/app/aiwp/business/router.py#L390)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/connector-version`|[`package_version`](../../../../backend/app/aiwp/business/router.py#L394)|—|—|
|GET `/api/aiwp/v1/business/connections/{connection_id}/capabilities`|[`capabilities`](../../../../backend/app/aiwp/business/router.py#L398)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/capabilities`|[`capability_create`](../../../../backend/app/aiwp/business/router.py#L402)|—|—|
|GET `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_get`](../../../../backend/app/aiwp/business/router.py#L406)|—|—|
|PATCH `/api/aiwp/v1/business/capabilities/{capability_id}`|[`capability_patch`](../../../../backend/app/aiwp/business/router.py#L410)|—|—|
|GET `/api/aiwp/v1/business/capabilities/{capability_id}/versions`|[`versions`](../../../../backend/app/aiwp/business/router.py#L414)|—|—|
|PUT `/api/aiwp/v1/business/capabilities/{capability_id}/grants`|[`grants`](../../../../backend/app/aiwp/business/router.py#L418)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/upstream-check`|[`upstream`](../../../../backend/app/aiwp/business/router.py#L422)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/test`|[`capability_test`](../../../../backend/app/aiwp/business/router.py#L426)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/publish`|[`publish`](../../../../backend/app/aiwp/business/router.py#L477)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/disable`|[`disable`](../../../../backend/app/aiwp/business/router.py#L481)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/deprecate`|[`deprecate`](../../../../backend/app/aiwp/business/router.py#L485)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/enable`|[`enable`](../../../../backend/app/aiwp/business/router.py#L489)|—|—|
|POST `/api/aiwp/v1/business/capabilities/{capability_id}/idempotency-waivers`|[`request_write_waiver`](../../../../backend/app/aiwp/business/router.py#L493)|—|—|
|GET `/api/aiwp/v1/business/idempotency-waivers`|[`write_waivers`](../../../../backend/app/aiwp/business/router.py#L497)|—|—|
|POST `/api/aiwp/v1/business/idempotency-waivers/{waiver_id}/decision`|[`decide_write_waiver`](../../../../backend/app/aiwp/business/router.py#L501)|—|—|
|POST `/api/aiwp/v1/business/idempotency-waivers/{waiver_id}/revoke`|[`revoke_write_waiver`](../../../../backend/app/aiwp/business/router.py#L505)|—|—|
|GET `/api/aiwp/v1/business/available-capabilities`|[`available`](../../../../backend/app/aiwp/business/router.py#L509)|—|—|
|GET `/api/aiwp/v1/business/connections/{connection_id}/authorization`|[`authorization`](../../../../backend/app/aiwp/business/router.py#L520)|—|—|
|POST `/api/aiwp/v1/business/connections/{connection_id}/authorization/start`|[`authorize`](../../../../backend/app/aiwp/business/router.py#L524)|—|—|
|DELETE `/api/aiwp/v1/business/connections/{connection_id}/authorization`|[`disconnect`](../../../../backend/app/aiwp/business/router.py#L528)|—|—|
|GET `/api/aiwp/v1/business/oauth/callback`|[`oauth_callback`](../../../../backend/app/aiwp/business/router.py#L532)|—|—|
|GET `/api/aiwp/v1/business/executions`|[`executions`](../../../../backend/app/aiwp/business/router.py#L538)|—|—|
|GET `/api/aiwp/v1/business/executions/{execution_id}`|[`execution`](../../../../backend/app/aiwp/business/router.py#L582)|—|—|
|GET `/api/aiwp/v1/business/executions/{execution_id}/export`|[`export`](../../../../backend/app/aiwp/business/router.py#L586)|—|—|
|GET `/api/aiwp/v1/business/operations/{operation_id}`|[`operation`](../../../../backend/app/aiwp/business/router.py#L591)|—|—|
|GET `/api/aiwp/v1/business/threads/{thread_id}/write-conflicts/{conflict_id}`|[`write_conflict`](../../../../backend/app/aiwp/business/router.py#L595)|—|—|
|POST `/api/aiwp/v1/business/operations/{operation_id}/resolve-unknown`|[`resolve_unknown_write`](../../../../backend/app/aiwp/business/router.py#L599)|—|—|
|POST `/api/aiwp/v1/business/operations/{operation_id}/confirm`|[`confirm`](../../../../backend/app/aiwp/business/router.py#L603)|—|—|
|POST `/api/aiwp/v1/business/operations/{operation_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/business/router.py#L607)|—|—|
|POST `/api/aiwp/v1/business/threads/{thread_id}/operations/{operation_id}/{decision}`|[`thread_decision`](../../../../backend/app/aiwp/business/router.py#L611)|—|—|
|POST `/api/aiwp/v1/business/operations/{operation_id}/approval`|[`approve`](../../../../backend/app/aiwp/business/router.py#L615)|—|—|
|POST `/api/aiwp/v1/business/operations/{operation_id}/reconcile`|[`reconcile`](../../../../backend/app/aiwp/business/router.py#L619)|—|—|
|GET `/api/aiwp/v1/business/report-templates`|[`report_templates`](../../../../backend/app/aiwp/business/router.py#L623)|—|—|
|GET `/api/aiwp/v1/business/report-templates/sources`|[`report_template_sources`](../../../../backend/app/aiwp/business/router.py#L632)|—|—|
|POST `/api/aiwp/v1/business/report-templates`|[`report_template_create`](../../../../backend/app/aiwp/business/router.py#L636)|—|—|
|PATCH `/api/aiwp/v1/business/report-templates/{template_id}`|[`report_template_patch`](../../../../backend/app/aiwp/business/router.py#L640)|—|—|
|DELETE `/api/aiwp/v1/business/report-templates/{template_id}`|[`report_template_delete`](../../../../backend/app/aiwp/business/router.py#L644)|—|—|
|GET `/api/aiwp/v1/business/report-tasks`|[`report_tasks`](../../../../backend/app/aiwp/business/router.py#L648)|—|—|
|POST `/api/aiwp/v1/business/report-tasks`|[`report_task_create`](../../../../backend/app/aiwp/business/router.py#L652)|—|—|
|GET `/api/aiwp/v1/business/report-tasks/{task_id}`|[`report_task`](../../../../backend/app/aiwp/business/router.py#L656)|—|—|
|POST `/api/aiwp/v1/business/report-tasks/{task_id}/pause`|[`report_task_pause`](../../../../backend/app/aiwp/business/router.py#L660)|—|—|
|POST `/api/aiwp/v1/business/report-tasks/{task_id}/resume`|[`report_task_resume`](../../../../backend/app/aiwp/business/router.py#L664)|—|—|
|POST `/api/aiwp/v1/business/report-tasks/{task_id}/trigger`|[`report_task_trigger`](../../../../backend/app/aiwp/business/router.py#L668)|—|—|
|GET `/api/aiwp/v1/business/report-tasks/{task_id}/runs`|[`report_runs`](../../../../backend/app/aiwp/business/router.py#L693)|—|—|
|GET `/api/aiwp/v1/business/report-tasks/{task_id}/runs/{occurrence_id}`|[`report_run`](../../../../backend/app/aiwp/business/router.py#L697)|—|—|
|POST `/api/aiwp/v1/business/report-tasks/{task_id}/runs/{occurrence_id}/acknowledge`|[`report_acknowledge`](../../../../backend/app/aiwp/business/router.py#L701)|—|—|

<a id="aiwp-conversation-metrics-router"></a>
## aiwp/conversation_metrics/router.py

[从请求标识追到用量、反馈和业务证据](../modules/observability.md) · [注册文件](../../../../backend/app/aiwp/conversation_metrics/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/threads/{thread_id}/metrics`|[`summary`](../../../../backend/app/aiwp/conversation_metrics/router.py#L52)|`ThreadMetrics`|require_permission(threads, read, owner_check=True, require_existing=True)|
|GET `/api/aiwp/v1/threads/{thread_id}/turn-metrics`|[`turns`](../../../../backend/app/aiwp/conversation_metrics/router.py#L59)|`TurnMetricsBatch`|require_permission(threads, read, owner_check=True, require_existing=True)|
|GET `/api/aiwp/v1/threads/{thread_id}/turns/{turn_id}/metrics`|[`turn`](../../../../backend/app/aiwp/conversation_metrics/router.py#L64)|`TurnMetrics`|require_permission(threads, read, owner_check=True, require_existing=True)|
|GET `/api/aiwp/v1/threads/{thread_id}/turns/{turn_id}/metric-attempts`|[`attempts`](../../../../backend/app/aiwp/conversation_metrics/router.py#L69)|`AttemptPage`|require_permission(threads, read, owner_check=True, require_existing=True)|

<a id="aiwp-data-agent-business-context-router"></a>
## aiwp/data_agent/business_context/router.py

[Data Agent 如何把自然语言变成带证据的分析](../modules/data-agent.md) · [注册文件](../../../../backend/app/aiwp/data_agent/business_context/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context`|[`get`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L73)|—|—|
|PUT `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context`|[`put`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L77)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/versions`|[`versions`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L81)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/versions/{version_id}`|[`version`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L85)|—|—|
|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/preview`|[`preview`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L89)|—|—|
|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets`|[`upload`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L93)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets`|[`assets`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L131)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}`|[`asset`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L136)|—|—|
|POST `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}/retry`|[`retry`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L141)|—|—|
|DELETE `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}`|[`delete`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L146)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context/assets/{asset_id}/text`|[`text`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L152)|—|—|
|GET `/api/threads/{thread_id}/runs/{run_id}/business-context-sources`|[`sources`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L164)|—|require_permission(runs, read, owner_check=True)|

<a id="aiwp-data-agent-router"></a>
## aiwp/data_agent/router.py

[Data Agent 如何把自然语言变成带证据的分析](../modules/data-agent.md) · [注册文件](../../../../backend/app/aiwp/data_agent/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/data-analysis/capabilities`|[`capabilities`](../../../../backend/app/aiwp/data_agent/router.py#L97)|—|—|
|POST `/api/aiwp/v1/data-analysis/starter-prompts`|[`starter_prompts`](../../../../backend/app/aiwp/data_agent/router.py#L104)|`StarterPromptsResponse`|—|
|GET `/api/aiwp/v1/data-sources/{source_id}/analysis-contexts`|[`contexts`](../../../../backend/app/aiwp/data_agent/router.py#L108)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/analysis-contexts/prepare`|[`prepare`](../../../../backend/app/aiwp/data_agent/router.py#L121)|—|—|
|GET `/api/aiwp/v1/data-source-scan-jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/data_agent/router.py#L125)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/schema`|[`schema_view`](../../../../backend/app/aiwp/data_agent/router.py#L129)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/policy`|[`policy_get`](../../../../backend/app/aiwp/data_agent/router.py#L146)|—|—|
|PUT `/api/aiwp/v1/data-analysis-contexts/{context_id}/policy`|[`policy_put`](../../../../backend/app/aiwp/data_agent/router.py#L150)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/snapshots/{snapshot_id}/diff`|[`snapshot_diff`](../../../../backend/app/aiwp/data_agent/router.py#L154)|—|—|
|GET `/api/aiwp/v1/data-analysis-contexts/{context_id}/annotations`|[`annotations_get`](../../../../backend/app/aiwp/data_agent/router.py#L158)|—|—|
|PATCH `/api/aiwp/v1/data-analysis-contexts/{context_id}/annotations`|[`annotations_patch`](../../../../backend/app/aiwp/data_agent/router.py#L169)|—|—|
|GET `/api/threads/{thread_id}/data-queries/{query_id}/export`|[`query_export`](../../../../backend/app/aiwp/data_agent/router.py#L180)|—|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/data-sources`|[`binding_get`](../../../../backend/app/aiwp/data_agent/router.py#L217)|—|require_permission(threads, read, owner_check=True)|
|PUT `/api/threads/{thread_id}/data-sources`|[`binding_put`](../../../../backend/app/aiwp/data_agent/router.py#L222)|—|require_permission(threads, write, owner_check=True)|
|GET `/api/threads/{thread_id}/runs/{run_id}/data-analysis`|[`run_get`](../../../../backend/app/aiwp/data_agent/router.py#L227)|—|require_permission(runs, read, owner_check=True)|
|GET `/api/threads/{thread_id}/data-queries`|[`queries_get`](../../../../backend/app/aiwp/data_agent/router.py#L239)|—|require_permission(threads, read, owner_check=True)|
|GET `/api/threads/{thread_id}/data-queries/{query_id}`|[`query_get`](../../../../backend/app/aiwp/data_agent/router.py#L249)|—|require_permission(threads, read, owner_check=True)|

<a id="aiwp-data-sources-router"></a>
## aiwp/data_sources/router.py

[数据源连接、元数据和只读执行](../modules/sources.md) · [注册文件](../../../../backend/app/aiwp/data_sources/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/data-source-types`|[`types`](../../../../backend/app/aiwp/data_sources/router.py#L73)|—|—|
|GET `/api/aiwp/v1/data-sources`|[`listing`](../../../../backend/app/aiwp/data_sources/router.py#L77)|—|—|
|POST `/api/aiwp/v1/data-sources`|[`create`](../../../../backend/app/aiwp/data_sources/router.py#L91)|—|—|
|GET `/api/aiwp/v1/data-sources/{source_id}`|[`detail`](../../../../backend/app/aiwp/data_sources/router.py#L96)|—|—|
|PATCH `/api/aiwp/v1/data-sources/{source_id}`|[`patch`](../../../../backend/app/aiwp/data_sources/router.py#L100)|—|—|
|DELETE `/api/aiwp/v1/data-sources/{source_id}`|[`delete`](../../../../backend/app/aiwp/data_sources/router.py#L105)|—|—|
|POST `/api/aiwp/v1/data-source-tests`|[`unsaved_test`](../../../../backend/app/aiwp/data_sources/router.py#L111)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/test`|[`saved_test`](../../../../backend/app/aiwp/data_sources/router.py#L115)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/enable`|[`lifecycle_route`](../../../../backend/app/aiwp/data_sources/router.py#L118)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/disable`|[`lifecycle_route`](../../../../backend/app/aiwp/data_sources/router.py#L118)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/credentials/replace`|[`replace`](../../../../backend/app/aiwp/data_sources/router.py#L129)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/credentials/reveal`|[`reveal`](../../../../backend/app/aiwp/data_sources/router.py#L134)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/sqlite-file`|[`upload`](../../../../backend/app/aiwp/data_sources/router.py#L138)|—|—|
|GET `/api/aiwp/v1/data-sources/{source_id}/databases`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|—|—|
|GET `/api/aiwp/v1/data-sources/{source_id}/schemas`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|—|—|
|GET `/api/aiwp/v1/data-sources/{source_id}/objects`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|—|—|
|GET `/api/aiwp/v1/data-sources/{source_id}/object`|[`catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/preview`|[`preview`](../../../../backend/app/aiwp/data_sources/router.py#L167)|—|—|
|POST `/api/aiwp/v1/data-sources/{source_id}/queries`|[`query`](../../../../backend/app/aiwp/data_sources/router.py#L171)|—|—|
|GET `/api/aiwp/v1/data-source-queries/{query_id}`|[`status`](../../../../backend/app/aiwp/data_sources/router.py#L175)|—|—|
|GET `/api/aiwp/v1/data-source-queries/{query_id}/rows`|[`rows`](../../../../backend/app/aiwp/data_sources/router.py#L179)|—|—|
|POST `/api/aiwp/v1/data-source-queries/{query_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/data_sources/router.py#L183)|—|—|
|DELETE `/api/aiwp/v1/data-source-queries/{query_id}/result`|[`release`](../../../../backend/app/aiwp/data_sources/router.py#L189)|—|—|
|GET `/api/aiwp/v1/data-source-storage`|[`storage`](../../../../backend/app/aiwp/data_sources/router.py#L197)|—|—|

<a id="aiwp-knowledge-center-router"></a>
## aiwp/knowledge_center/router.py

[制度文档怎样变成可核对的引用](../modules/knowledge.md) · [注册文件](../../../../backend/app/aiwp/knowledge_center/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/knowledge-center/meta`|[`meta`](../../../../backend/app/aiwp/knowledge_center/router.py#L211)|`Meta`|—|
|GET `/api/aiwp/v1/knowledge-center/providers/{provider_id}`|[`get_provider`](../../../../backend/app/aiwp/knowledge_center/router.py#L215)|`ProviderView`|—|
|POST `/api/aiwp/v1/knowledge-center/providers/{provider_id}/health-check`|[`check_provider`](../../../../backend/app/aiwp/knowledge_center/router.py#L219)|`ProviderView`|—|
|GET `/api/aiwp/v1/knowledge-center/bases`|[`bases`](../../../../backend/app/aiwp/knowledge_center/router.py#L223)|`Page[BaseView]`|—|
|POST `/api/aiwp/v1/knowledge-center/bases`|[`create_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L234)|`Receipt`|—|
|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`get_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L239)|`BaseView`|—|
|PATCH `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`patch_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L243)|`BaseView`|—|
|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}`|[`delete_base`](../../../../backend/app/aiwp/knowledge_center/router.py#L247)|`Receipt`|—|
|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents`|[`documents`](../../../../backend/app/aiwp/knowledge_center/router.py#L252)|`Page[DocumentView]`|—|
|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/upload`|[`upload`](../../../../backend/app/aiwp/knowledge_center/router.py#L256)|`Receipt`|—|
|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`get_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L289)|`DocumentView`|—|
|PATCH `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`patch_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L293)|`DocumentView`|—|
|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}/reprocess`|[`reprocess`](../../../../backend/app/aiwp/knowledge_center/router.py#L297)|`Receipt`|—|
|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/{document_id}`|[`delete_document`](../../../../backend/app/aiwp/knowledge_center/router.py#L302)|`Receipt`|—|
|GET `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants`|[`grants`](../../../../backend/app/aiwp/knowledge_center/router.py#L307)|`Page[GrantView]`|—|
|POST `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants`|[`grant`](../../../../backend/app/aiwp/knowledge_center/router.py#L311)|`GrantView`|—|
|DELETE `/api/aiwp/v1/knowledge-center/bases/{kb_id}/grants/{grant_id}`|[`revoke`](../../../../backend/app/aiwp/knowledge_center/router.py#L315)|—|—|
|GET `/api/aiwp/v1/knowledge-center/jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/knowledge_center/router.py#L320)|`JobView`|—|
|POST `/api/aiwp/v1/knowledge-center/jobs/{job_id}/retry`|[`retry`](../../../../backend/app/aiwp/knowledge_center/router.py#L324)|`Receipt`|—|
|POST `/api/aiwp/v1/knowledge-center/retrieval/search`|[`search`](../../../../backend/app/aiwp/knowledge_center/router.py#L328)|`SearchResult`|—|
|GET `/api/aiwp/v1/knowledge-center/sources/{source_handle}`|[`source`](../../../../backend/app/aiwp/knowledge_center/router.py#L332)|`SourceView`|—|
|GET `/api/aiwp/v1/knowledge-center/retrieval/traces/{search_id}`|[`trace`](../../../../backend/app/aiwp/knowledge_center/router.py#L338)|`TraceView`|—|

<a id="aiwp-organization-router-catalog"></a>
## aiwp/organization/router_catalog.py

[智能组织怎样把一项任务拆给多个岗位](../modules/organization.md) · [注册文件](../../../../backend/app/aiwp/organization/router_catalog.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|POST `/api/aiwp/v1/org/roles/import-from-agent`|[`import_role`](../../../../backend/app/aiwp/organization/router_catalog.py#L28)|—|—|
|POST `/api/aiwp/v1/org/tasks/preflight`|[`preflight`](../../../../backend/app/aiwp/organization/router_catalog.py#L34)|—|—|
|GET `/api/aiwp/v1/org/grant-subjects`|[`grant_subjects`](../../../../backend/app/aiwp/organization/router_catalog.py#L38)|—|—|
|GET `/api/aiwp/v1/org/roles`|[`list_assets`](../../../../backend/app/aiwp/organization/router_catalog.py#L49)|—|—|
|GET `/api/aiwp/v1/org/teams`|[`list_assets`](../../../../backend/app/aiwp/organization/router_catalog.py#L49)|—|—|
|POST `/api/aiwp/v1/org/roles`|[`create_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L61)|—|—|
|POST `/api/aiwp/v1/org/teams`|[`create_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L61)|—|—|
|GET `/api/aiwp/v1/org/roles/{identifier}`|[`get_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L65)|—|—|
|GET `/api/aiwp/v1/org/teams/{identifier}`|[`get_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L65)|—|—|
|PATCH `/api/aiwp/v1/org/roles/{identifier}`|[`patch_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L69)|—|—|
|PATCH `/api/aiwp/v1/org/teams/{identifier}`|[`patch_asset`](../../../../backend/app/aiwp/organization/router_catalog.py#L69)|—|—|
|POST `/api/aiwp/v1/org/roles/{identifier}/publish`|[`publish`](../../../../backend/app/aiwp/organization/router_catalog.py#L73)|—|—|
|POST `/api/aiwp/v1/org/teams/{identifier}/publish`|[`publish`](../../../../backend/app/aiwp/organization/router_catalog.py#L73)|—|—|
|POST `/api/aiwp/v1/org/roles/{identifier}/disable`|[`disable`](../../../../backend/app/aiwp/organization/router_catalog.py#L77)|—|—|
|POST `/api/aiwp/v1/org/teams/{identifier}/disable`|[`disable`](../../../../backend/app/aiwp/organization/router_catalog.py#L77)|—|—|
|GET `/api/aiwp/v1/org/roles/{identifier}/versions`|[`versions`](../../../../backend/app/aiwp/organization/router_catalog.py#L81)|—|—|
|GET `/api/aiwp/v1/org/teams/{identifier}/versions`|[`versions`](../../../../backend/app/aiwp/organization/router_catalog.py#L81)|—|—|
|PUT `/api/aiwp/v1/org/roles/{identifier}/grants`|[`grants`](../../../../backend/app/aiwp/organization/router_catalog.py#L85)|—|—|
|PUT `/api/aiwp/v1/org/teams/{identifier}/grants`|[`grants`](../../../../backend/app/aiwp/organization/router_catalog.py#L85)|—|—|

<a id="aiwp-organization-router-insights"></a>
## aiwp/organization/router_insights.py

[智能组织怎样把一项任务拆给多个岗位](../modules/organization.md) · [注册文件](../../../../backend/app/aiwp/organization/router_insights.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/org/metrics/runtime`|[`metrics`](../../../../backend/app/aiwp/organization/router_insights.py#L18)|—|—|
|GET `/api/aiwp/v1/org/scorecards/overview`|[`overview`](../../../../backend/app/aiwp/organization/router_insights.py#L22)|—|—|
|GET `/api/aiwp/v1/org/scorecards/teams/{team_id}`|[`team`](../../../../backend/app/aiwp/organization/router_insights.py#L26)|—|—|
|GET `/api/aiwp/v1/org/scorecards/roles/{role_id}`|[`role`](../../../../backend/app/aiwp/organization/router_insights.py#L30)|—|—|

<a id="aiwp-organization-router-learning"></a>
## aiwp/organization/router_learning.py

[智能组织怎样把一项任务拆给多个岗位](../modules/organization.md) · [注册文件](../../../../backend/app/aiwp/organization/router_learning.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/org/skills`|[`list_skills`](../../../../backend/app/aiwp/organization/router_learning.py#L19)|—|—|
|GET `/api/aiwp/v1/org/skills/{skill_id}/versions`|[`skill_versions`](../../../../backend/app/aiwp/organization/router_learning.py#L23)|—|—|
|POST `/api/aiwp/v1/org/learning-proposals/extract`|[`extract`](../../../../backend/app/aiwp/organization/router_learning.py#L27)|—|—|
|GET `/api/aiwp/v1/org/learning-proposals`|[`list_proposals`](../../../../backend/app/aiwp/organization/router_learning.py#L32)|—|—|
|GET `/api/aiwp/v1/org/learning-proposals/sources`|[`learning_sources`](../../../../backend/app/aiwp/organization/router_learning.py#L36)|—|—|
|GET `/api/aiwp/v1/org/learning-proposals/{proposal_id}`|[`proposal`](../../../../backend/app/aiwp/organization/router_learning.py#L40)|—|—|
|PATCH `/api/aiwp/v1/org/learning-proposals/{proposal_id}`|[`edit`](../../../../backend/app/aiwp/organization/router_learning.py#L44)|—|—|
|POST `/api/aiwp/v1/org/learning-proposals/{proposal_id}/approve`|[`approve`](../../../../backend/app/aiwp/organization/router_learning.py#L51)|—|—|
|POST `/api/aiwp/v1/org/learning-proposals/{proposal_id}/reject`|[`reject`](../../../../backend/app/aiwp/organization/router_learning.py#L55)|—|—|

<a id="aiwp-organization-router-tasks"></a>
## aiwp/organization/router_tasks.py

[智能组织怎样把一项任务拆给多个岗位](../modules/organization.md) · [注册文件](../../../../backend/app/aiwp/organization/router_tasks.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/org/meta`|[`get_meta`](../../../../backend/app/aiwp/organization/router_tasks.py#L22)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/operations/{operation_id}/confirm`|[`confirm_operation`](../../../../backend/app/aiwp/organization/router_tasks.py#L26)|—|—|
|GET `/api/aiwp/v1/org/tasks`|[`get_tasks`](../../../../backend/app/aiwp/organization/router_tasks.py#L35)|—|—|
|POST `/api/aiwp/v1/org/tasks`|[`create`](../../../../backend/app/aiwp/organization/router_tasks.py#L48)|—|—|
|POST `/api/aiwp/v1/org/tasks/attachments`|[`upload`](../../../../backend/app/aiwp/organization/router_tasks.py#L53)|—|—|
|DELETE `/api/aiwp/v1/org/tasks/attachments/{attachment_id}`|[`remove`](../../../../backend/app/aiwp/organization/router_tasks.py#L80)|—|—|
|GET `/api/aiwp/v1/org/tasks/{task_id}`|[`detail`](../../../../backend/app/aiwp/organization/router_tasks.py#L85)|—|—|
|GET `/api/aiwp/v1/org/tasks/{task_id}/events`|[`events`](../../../../backend/app/aiwp/organization/router_tasks.py#L89)|—|—|
|GET `/api/aiwp/v1/org/tasks/{task_id}/artifacts/{artifact_id}/download`|[`download`](../../../../backend/app/aiwp/organization/router_tasks.py#L93)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/assignments/{assignment_id}/clarify`|[`clarify`](../../../../backend/app/aiwp/organization/router_tasks.py#L109)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/assignments/{assignment_id}/rework`|[`rework`](../../../../backend/app/aiwp/organization/router_tasks.py#L113)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/gates/{stage_key}/decision`|[`gate`](../../../../backend/app/aiwp/organization/router_tasks.py#L117)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/comments`|[`comment`](../../../../backend/app/aiwp/organization/router_tasks.py#L121)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/accept`|[`accept`](../../../../backend/app/aiwp/organization/router_tasks.py#L125)|—|—|
|POST `/api/aiwp/v1/org/tasks/{task_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/organization/router_tasks.py#L129)|—|—|

<a id="aiwp-organization-router-units"></a>
## aiwp/organization/router_units.py

[智能组织怎样把一项任务拆给多个岗位](../modules/organization.md) · [注册文件](../../../../backend/app/aiwp/organization/router_units.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/org/units`|[`list_units`](../../../../backend/app/aiwp/organization/router_units.py#L21)|—|—|
|POST `/api/aiwp/v1/org/units`|[`create_unit`](../../../../backend/app/aiwp/organization/router_units.py#L25)|—|—|
|PATCH `/api/aiwp/v1/org/units/{unit_id}`|[`patch_unit`](../../../../backend/app/aiwp/organization/router_units.py#L29)|—|—|
|DELETE `/api/aiwp/v1/org/units/{unit_id}`|[`delete_unit`](../../../../backend/app/aiwp/organization/router_units.py#L33)|—|—|
|GET `/api/aiwp/v1/org/units/{unit_id}/members`|[`list_members`](../../../../backend/app/aiwp/organization/router_units.py#L38)|—|—|
|POST `/api/aiwp/v1/org/units/{unit_id}/members`|[`put_member`](../../../../backend/app/aiwp/organization/router_units.py#L42)|—|—|
|DELETE `/api/aiwp/v1/org/units/{unit_id}/members/{user_id}`|[`remove_member`](../../../../backend/app/aiwp/organization/router_units.py#L46)|—|—|

<a id="aiwp-router"></a>
## aiwp/router.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/aiwp/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/providers`|[`list_providers`](../../../../backend/app/aiwp/router.py#L73)|—|—|
|GET `/api/aiwp/v1/connections`|[`connections`](../../../../backend/app/aiwp/router.py#L77)|`ConnectionsResponse`|—|
|POST `/api/aiwp/v1/connections`|[`create`](../../../../backend/app/aiwp/router.py#L90)|`ConnectionResponse`|—|
|GET `/api/aiwp/v1/connections/{connection_id}`|[`detail`](../../../../backend/app/aiwp/router.py#L97)|`ConnectionResponse`|—|
|PATCH `/api/aiwp/v1/connections/{connection_id}`|[`patch`](../../../../backend/app/aiwp/router.py#L101)|`ConnectionResponse`|—|
|POST `/api/aiwp/v1/connections/{connection_id}/verify`|[`verify`](../../../../backend/app/aiwp/router.py#L105)|`ConnectionResponse`|—|
|POST `/api/aiwp/v1/connections/{connection_id}/discover`|[`discover`](../../../../backend/app/aiwp/router.py#L114)|`ConnectionResponse`|—|
|POST `/api/aiwp/v1/connections/{connection_id}/capability-tests`|[`test`](../../../../backend/app/aiwp/router.py#L120)|`ValidationJobResponse`|—|
|GET `/api/aiwp/v1/validation-jobs/{job_id}`|[`job`](../../../../backend/app/aiwp/router.py#L127)|`ValidationJobResponse`|—|
|POST `/api/aiwp/v1/validation-jobs/{job_id}/cancel`|[`cancel`](../../../../backend/app/aiwp/router.py#L131)|`ValidationJobResponse`|—|
|POST `/api/aiwp/v1/connections/{connection_id}/credentials/replace`|[`credentials`](../../../../backend/app/aiwp/router.py#L135)|`ConnectionResponse`|—|
|POST `/api/aiwp/v1/connections/{connection_id}/credentials/reveal`|[`reveal`](../../../../backend/app/aiwp/router.py#L139)|—|—|
|POST `/api/aiwp/v1/connections/{connection_id}/revoke`|[`revoke`](../../../../backend/app/aiwp/router.py#L146)|`ConnectionResponse`|—|
|DELETE `/api/aiwp/v1/connections/{connection_id}`|[`delete`](../../../../backend/app/aiwp/router.py#L150)|—|—|
|POST `/api/aiwp/v1/models`|[`model`](../../../../backend/app/aiwp/router.py#L155)|`ModelProfileResponse`|—|
|GET `/api/aiwp/v1/models/embedding`|[`embedding_models`](../../../../backend/app/aiwp/router.py#L159)|`EmbeddingModelsResponse`|—|
|PATCH `/api/aiwp/v1/models/{profile_id}`|[`model_patch`](../../../../backend/app/aiwp/router.py#L164)|`ModelProfileResponse`|—|
|POST `/api/aiwp/v1/models/{profile_id}/revoke`|[`model_revoke`](../../../../backend/app/aiwp/router.py#L168)|`ModelProfileResponse`|—|

<a id="aiwp-semantic-router"></a>
## aiwp/semantic/router.py

[业务语义从草稿到模型可用的口径](../modules/semantic.md) · [注册文件](../../../../backend/app/aiwp/semantic/router.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/aiwp/v1/semantic/scopes`|[`find_scope`](../../../../backend/app/aiwp/semantic/router.py#L153)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/ensure`|[`ensure_scope`](../../../../backend/app/aiwp/semantic/router.py#L157)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}`|[`get_scope`](../../../../backend/app/aiwp/semantic/router.py#L161)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/governance-backlog`|[`governance_backlog`](../../../../backend/app/aiwp/semantic/router.py#L165)|`GovernanceBacklogResponse`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/users`|[`list_users`](../../../../backend/app/aiwp/semantic/router.py#L175)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/compile-models`|[`list_compile_models`](../../../../backend/app/aiwp/semantic/router.py#L179)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/compile-plan`|[`compile_plan`](../../../../backend/app/aiwp/semantic/router.py#L183)|`CompilePlanResponse`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/sampling-policy`|[`get_sampling_policy`](../../../../backend/app/aiwp/semantic/router.py#L187)|`SamplingPolicyResponse`|—|
|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/sampling-policy`|[`update_sampling_policy`](../../../../backend/app/aiwp/semantic/router.py#L191)|`SamplingPolicyResponse`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/hidden-columns`|[`update_hidden_columns`](../../../../backend/app/aiwp/semantic/router.py#L195)|`HiddenColumnsUpdateResponse`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/embedding-models`|[`list_scope_embedding_models`](../../../../backend/app/aiwp/semantic/router.py#L199)|—|—|
|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/embedding-model`|[`update_embedding_model`](../../../../backend/app/aiwp/semantic/router.py#L203)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/index-status`|[`index_status`](../../../../backend/app/aiwp/semantic/router.py#L210)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/index/rebuild`|[`rebuild_index`](../../../../backend/app/aiwp/semantic/router.py#L214)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/versions`|[`list_versions`](../../../../backend/app/aiwp/semantic/router.py#L218)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/versions/{version_id}`|[`get_version`](../../../../backend/app/aiwp/semantic/router.py#L222)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/ensure`|[`ensure_draft`](../../../../backend/app/aiwp/semantic/router.py#L226)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/rebase`|[`rebase_draft`](../../../../backend/app/aiwp/semantic/router.py#L230)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/publish`|[`publish_direct`](../../../../backend/app/aiwp/semantic/router.py#L234)|`DraftDirectPublishResponse`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/compile`|[`submit_compile`](../../../../backend/app/aiwp/semantic/router.py#L238)|—|—|
|POST `/api/aiwp/v1/semantic/compile-jobs/{job_id}/resume`|[`resume_compile`](../../../../backend/app/aiwp/semantic/router.py#L243)|—|—|
|GET `/api/aiwp/v1/semantic/compile-jobs/{job_id}`|[`get_compile`](../../../../backend/app/aiwp/semantic/router.py#L248)|—|—|
|POST `/api/aiwp/v1/semantic/compile-jobs/{job_id}/cancel`|[`cancel_compile`](../../../../backend/app/aiwp/semantic/router.py#L252)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/items`|[`list_items`](../../../../backend/app/aiwp/semantic/router.py#L256)|—|—|
|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/items`|[`patch_items`](../../../../backend/app/aiwp/semantic/router.py#L270)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/validate-metric`|[`validate_metric`](../../../../backend/app/aiwp/semantic/router.py#L274)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/metrics/preview`|[`preview_metric`](../../../../backend/app/aiwp/semantic/router.py#L278)|`MetricLivePreviewResponse`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/relationships`|[`list_relationships`](../../../../backend/app/aiwp/semantic/router.py#L282)|—|—|
|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/relationships`|[`patch_relationships`](../../../../backend/app/aiwp/semantic/router.py#L296)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/conflicts`|[`list_conflicts`](../../../../backend/app/aiwp/semantic/router.py#L300)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/conflicts/resolve`|[`resolve_conflict`](../../../../backend/app/aiwp/semantic/router.py#L304)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/draft/diff`|[`get_draft_diff`](../../../../backend/app/aiwp/semantic/router.py#L308)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/submit`|[`submit_review`](../../../../backend/app/aiwp/semantic/router.py#L312)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/publish`|[`publish_review`](../../../../backend/app/aiwp/semantic/router.py#L316)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews/reject`|[`reject_review`](../../../../backend/app/aiwp/semantic/router.py#L320)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/rollback`|[`rollback`](../../../../backend/app/aiwp/semantic/router.py#L324)|—|—|
|GET `/api/aiwp/v1/semantic/reviews/pending`|[`list_pending_reviews`](../../../../backend/app/aiwp/semantic/router.py#L328)|—|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/reviews`|[`list_reviews`](../../../../backend/app/aiwp/semantic/router.py#L332)|—|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/preview-search`|[`preview_search`](../../../../backend/app/aiwp/semantic/router.py#L336)|—|—|
|POST `/api/aiwp/v1/semantic/feedback-proposals`|[`submit_feedback`](../../../../backend/app/aiwp/semantic/router.py#L340)|`FeedbackSubmitResponse`|—|
|GET `/api/aiwp/v1/semantic/feedback-proposals/mine`|[`my_feedback_submissions`](../../../../backend/app/aiwp/semantic/router.py#L347)|`FeedbackMySubmissionList`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals`|[`list_feedback_proposals`](../../../../backend/app/aiwp/semantic/router.py#L351)|`FeedbackProposalList`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}`|[`get_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L365)|`FeedbackProposalDetail`|—|
|PATCH `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}`|[`patch_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L369)|`FeedbackProposalDetail`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/refine`|[`refine_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L373)|`FeedbackProposalDetail`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/adopt`|[`adopt_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L378)|`FeedbackAdoptResponse`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback-proposals/{proposal_id}/reject`|[`reject_feedback_proposal`](../../../../backend/app/aiwp/semantic/router.py#L384)|`FeedbackProposalDetail`|—|
|POST `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback/mining-jobs`|[`submit_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L388)|`MiningJobDetail`|—|
|GET `/api/aiwp/v1/semantic/scopes/{scope_id}/feedback/mining-jobs`|[`list_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L392)|`MiningJobList`|—|
|GET `/api/aiwp/v1/semantic/feedback/mining-jobs/{job_id}`|[`get_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L396)|`MiningJobDetail`|—|
|POST `/api/aiwp/v1/semantic/feedback/mining-jobs/{job_id}/cancel`|[`cancel_feedback_mining`](../../../../backend/app/aiwp/semantic/router.py#L400)|`MiningJobDetail`|—|

<a id="aiwp-thread-settings"></a>
## aiwp/thread_settings.py

[从供应商连接到真实模型调用](../modules/models.md) · [注册文件](../../../../backend/app/aiwp/thread_settings.py)

|方法与路径|处理器|响应声明|显式权限装饰器|
|---|---|---|---|
|GET `/api/threads/{thread_id}/model-settings`|[`get`](../../../../backend/app/aiwp/thread_settings.py#L137)|`ThreadModelSettingsResponse`|require_permission(threads, read, owner_check=True)|
|PUT `/api/threads/{thread_id}/model-settings`|[`put`](../../../../backend/app/aiwp/thread_settings.py#L143)|`ThreadModelSettingsResponse`|require_permission(threads, write, owner_check=True)|
