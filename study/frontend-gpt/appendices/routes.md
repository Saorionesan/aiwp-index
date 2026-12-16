# 路由、布局和本地接口

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

按 [`src/app`](../../../../frontend/src/app) 的实际文件整理。圆括号路由组不出现在 URL，方括号代表动态段，双层方括号表示可选多段。标记“客户端”表示入口文件声明了 use client，“默认”仅描述本文件未声明该指令，内部可以渲染客户端子树。组件列选取入口中可静态定位的直接依赖。静态存在不等于已放行。

## 页面入口

|地址模式|页面符号|声明|首个阅读点与条件|分册|
|---|---|---|---|---|
|`/auth/callback`|[`AuthCallbackPage`](../../../../frontend/src/app/%28auth%29/auth/callback/page.tsx)|客户端|浏览器处理成功回跳或登录错误|[用户登录、页面权限与账号切换](../modules/identity.md)|
|`/change-password`|[`ChangePasswordPage`](../../../../frontend/src/app/%28auth%29/change-password/page.tsx)|默认|[`ChangePasswordForm`](../../../../frontend/src/components/auth/change-password-form.tsx)|[用户登录、页面权限与账号切换](../modules/identity.md)|
|`/login`|[`LoginPage`](../../../../frontend/src/app/%28auth%29/login/page.tsx)|客户端|[`AuthShell`](../../../../frontend/src/components/auth/auth-shell.tsx) · [`RememberSessionOption`](../../../../frontend/src/components/auth/remember-session-option.tsx)|[用户登录、页面权限与账号切换](../modules/identity.md)|
|`/setup`|[`SetupPage`](../../../../frontend/src/app/%28auth%29/setup/page.tsx)|客户端|[`AuthShell`](../../../../frontend/src/components/auth/auth-shell.tsx) · [`RememberSessionOption`](../../../../frontend/src/components/auth/remember-session-option.tsx)|[用户登录、页面权限与账号切换](../modules/identity.md)|
|`/[lang]/docs/[[...mdxPath]]`|[`Page`](../../../../frontend/src/app/%5Blang%5D/docs/%5B%5B...mdxPath%5D%5D/page.tsx)|默认|布局检查公开内容开关|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/artifacts/view`|[`ArtifactViewerPage`](../../../../frontend/src/app/artifacts/view/page.tsx)|默认|按独立目标解析查询参数并复核身份 · [`ArtifactViewer`](../../../../frontend/src/components/workspace/artifacts/artifact-viewer.tsx)|[成果、工作区目录和文件预览](../modules/files.md)|
|`/blog/[[...mdxPath]]`|[`Page`](../../../../frontend/src/app/blog/%5B%5B...mdxPath%5D%5D/page.tsx)|默认|布局检查公开内容开关 · [`PostList`](../../../../frontend/src/components/landing/post-list.tsx)|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/blog/posts`|[`PostsPage`](../../../../frontend/src/app/blog/posts/page.tsx)|默认|布局检查公开内容开关 · [`PostList`](../../../../frontend/src/components/landing/post-list.tsx)|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/blog/tags/[tag]`|[`TagPage`](../../../../frontend/src/app/blog/tags/%5Btag%5D/page.tsx)|默认|布局检查公开内容开关 · [`PostList`](../../../../frontend/src/components/landing/post-list.tsx)|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/org/insights`|[`OrgInsightsPage`](../../../../frontend/src/app/org/insights/page.tsx)|默认|[`InsightsView`](../../../../frontend/src/components/org/insights-view.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/org`|[`OrgIndexPage`](../../../../frontend/src/app/org/page.tsx)|默认|转 /org/tasks|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/org/roles`|[`OrgRolesPage`](../../../../frontend/src/app/org/roles/page.tsx)|默认|[`RolesView`](../../../../frontend/src/components/org/roles-view.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/org/tasks/[taskId]`|[`OrgTaskDetailPage`](../../../../frontend/src/app/org/tasks/%5BtaskId%5D/page.tsx)|默认|[`TasksWorkspace`](../../../../frontend/src/components/org/tasks-workspace.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/org/tasks`|[`OrgTasksPage`](../../../../frontend/src/app/org/tasks/page.tsx)|默认|[`TasksWorkspace`](../../../../frontend/src/components/org/tasks-workspace.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/org/teams`|[`OrgTeamsPage`](../../../../frontend/src/app/org/teams/page.tsx)|默认|[`TeamsView`](../../../../frontend/src/components/org/teams-view.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/`|[`LandingPage`](../../../../frontend/src/app/page.tsx)|默认|PUBLIC_CONTENT_ENABLED 关闭时转工作区 · [`Footer`](../../../../frontend/src/components/landing/footer.tsx) · [`Header`](../../../../frontend/src/components/landing/header.tsx)|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/showcase/[thread_id]`|[`PublicShowcasePage`](../../../../frontend/src/app/showcase/%5Bthread_id%5D/page.tsx)|默认|布局检查公开内容开关 · [`ChatPage`](../../../../frontend/src/components/workspace/chats/chat-page.tsx)|[根页、公开内容、演示与本地路由](../modules/public.md)|
|`/workspace/admin/browser-use`|[`AdminBrowserUsePage`](../../../../frontend/src/app/workspace/admin/browser-use/page.tsx)|默认|[`BrowserAdminPage`](../../../../frontend/src/components/workspace/admin/browser-use/browser-admin-page.tsx)|[Live 浏览器、输入与人工交接](../modules/browser.md)|
|`/workspace/admin/business-systems/[system_id]/capabilities`|[`BusinessSystemCapabilitiesRedirect`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/capabilities/page.tsx)|默认|兼容路径转 tools|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/connections`|[`BusinessSystemConnectionsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/connections/page.tsx)|客户端|[`ConnectionsView`](../../../../frontend/src/components/workspace/business-center/connections-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/executions`|[`BusinessSystemExecutionsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/executions/page.tsx)|客户端|[`ExecutionsView`](../../../../frontend/src/components/workspace/business-center/executions-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/grants`|[`BusinessSystemGrantsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/grants/page.tsx)|客户端|[`GrantsView`](../../../../frontend/src/components/workspace/business-center/grants-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/http-operations`|[`BusinessSystemHttpOperationsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/http-operations/page.tsx)|客户端|[`HttpOperationsView`](../../../../frontend/src/components/workspace/business-center/http-operations-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/overview`|[`BusinessSystemOverviewPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/overview/page.tsx)|客户端|[`SystemOverviewView`](../../../../frontend/src/components/workspace/business-center/system-overview-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]`|[`BusinessSystemIndexPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/page.tsx)|默认|转 overview|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/settings`|[`BusinessSystemSettingsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/settings/page.tsx)|客户端|[`SystemSettingsView`](../../../../frontend/src/components/workspace/business-center/system-settings-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/[system_id]/tools`|[`BusinessSystemToolsPage`](../../../../frontend/src/app/workspace/admin/business-systems/%5Bsystem_id%5D/tools/page.tsx)|客户端|[`ToolsView`](../../../../frontend/src/components/workspace/business-center/tools-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/connectors`|[`BusinessConnectorsPage`](../../../../frontend/src/app/workspace/admin/business-systems/connectors/page.tsx)|客户端|[`ConnectorsView`](../../../../frontend/src/components/workspace/business-center/connectors-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/guide`|[`BusinessGuidePage`](../../../../frontend/src/app/workspace/admin/business-systems/guide/page.tsx)|客户端|[`GuideView`](../../../../frontend/src/components/workspace/business-center/guide-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems`|[`BusinessSystemsPage`](../../../../frontend/src/app/workspace/admin/business-systems/page.tsx)|客户端|[`BusinessSystemsBoard`](../../../../frontend/src/components/workspace/business-center/business-systems-board.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/business-systems/systems`|[`BusinessSystemsListPage`](../../../../frontend/src/app/workspace/admin/business-systems/systems/page.tsx)|客户端|[`SystemsListView`](../../../../frontend/src/components/workspace/business-center/systems-list-view.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/admin/org-units`|[`AdminOrgUnitsPage`](../../../../frontend/src/app/workspace/admin/org-units/page.tsx)|默认|[`OrgUnitsPage`](../../../../frontend/src/components/org/admin/org-units-page.tsx)|[智能组织、任务看板和人工决定](../modules/org.md)|
|`/workspace/admin/users`|[`AdminUsersPage`](../../../../frontend/src/app/workspace/admin/users/page.tsx)|默认|[`UsersForbidden`](../../../../frontend/src/components/workspace/admin/users/users-forbidden.tsx) · [`UsersPage`](../../../../frontend/src/components/workspace/admin/users/users-page.tsx)|[用户登录、页面权限与账号切换](../modules/identity.md)|
|`/workspace/agents/[agent_name]/chats/[thread_id]`|[`AgentChatPage`](../../../../frontend/src/app/workspace/agents/%5Bagent_name%5D/chats/%5Bthread_id%5D/page.tsx)|客户端|独立页面调用 useThreadStream · [`AgentSigil`](../../../../frontend/src/components/workspace/agent-sigil.tsx) · [`AgentWelcome`](../../../../frontend/src/components/workspace/agent-welcome.tsx)|[助手画廊、创建流程和专属聊天](../modules/agents.md)|
|`/workspace/agents/new`|[`NewAgentPage`](../../../../frontend/src/app/workspace/agents/new/page.tsx)|客户端|名称检查与引导式创建 · [`PromptInput`](../../../../frontend/src/components/ai-elements/prompt-input.tsx)|[助手画廊、创建流程和专属聊天](../modules/agents.md)|
|`/workspace/agents`|[`AgentsPage`](../../../../frontend/src/app/workspace/agents/page.tsx)|默认|[`AgentGallery`](../../../../frontend/src/components/workspace/agents/agent-gallery.tsx)|[助手画廊、创建流程和专属聊天](../modules/agents.md)|
|`/workspace/business-activity`|[`BusinessActivityRoutePage`](../../../../frontend/src/app/workspace/business-activity/page.tsx)|默认|[`BusinessActivityPage`](../../../../frontend/src/components/workspace/business-center/business-activity-page.tsx)|[业务系统管理、员工活动与聊天确认](../modules/business.md)|
|`/workspace/capabilities`|[`CapabilitiesPage`](../../../../frontend/src/app/workspace/capabilities/page.tsx)|默认|extensions 标签另验管理员 · [`CapabilityCenter`](../../../../frontend/src/components/workspace/capabilities/capability-center.tsx)|[能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)|
|`/workspace/chats/[thread_id]`|[`WorkspaceChatPage`](../../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/page.tsx)|默认|new 和已有 ID 共用页面 · [`ChatPage`](../../../../frontend/src/components/workspace/chats/chat-page.tsx)|[一条消息的发送、接纳、消费与恢复](../core/stream.md)|
|`/workspace/chats`|[`ChatsPage`](../../../../frontend/src/app/workspace/chats/page.tsx)|客户端|页面内直接组装历史、操作与列表|[会话列表、已读状态、分支和删除](../modules/threads.md)|
|`/workspace/data-sources/[data_source_id]`|[`DataSourceDetailPage`](../../../../frontend/src/app/workspace/data-sources/%5Bdata_source_id%5D/page.tsx)|默认|页面返回 null，实际工作台看父布局 · [`DataSourcesLayoutShell`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx)|[数据源工作台与只读 SQL](../modules/sources.md)|
|`/workspace/data-sources/[data_source_id]/semantic`|[`DataSourceSemanticPage`](../../../../frontend/src/app/workspace/data-sources/%5Bdata_source_id%5D/semantic/page.tsx)|默认|[`SemanticWorkspacePage`](../../../../frontend/src/components/workspace/semantic/semantic-workspace-page.tsx)|[语义工作区、版本和反馈](../modules/semantic.md)|
|`/workspace/data-sources`|[`DataSourcesPage`](../../../../frontend/src/app/workspace/data-sources/page.tsx)|默认|由上层 DataSourcesLayoutShell 保持工作台 · [`DataSourcesLayoutShell`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx)|[数据源工作台与只读 SQL](../modules/sources.md)|
|`/workspace/extensions/[namespace]/[surface_id]`|[`ExtensionPage`](../../../../frontend/src/app/workspace/extensions/%5Bnamespace%5D/%5Bsurface_id%5D/page.tsx)|默认|[`PluginPage`](../../../../frontend/src/components/workspace/plugin-page.tsx)|[前端插件怎样获得一个页面和一组动作](../modules/extensions.md)|
|`/workspace/knowledge/[kb_id]/documents/[document_id]`|[`Page`](../../../../frontend/src/app/workspace/knowledge/%5Bkb_id%5D/documents/%5Bdocument_id%5D/page.tsx)|默认|[`KnowledgeBasePage`](../../../../frontend/src/components/workspace/knowledge/base-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/knowledge/[kb_id]/members`|[`Page`](../../../../frontend/src/app/workspace/knowledge/%5Bkb_id%5D/members/page.tsx)|默认|复用知识库页面的成员视图 · [`KnowledgeBasePage`](../../../../frontend/src/components/workspace/knowledge/base-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/knowledge/[kb_id]`|[`Page`](../../../../frontend/src/app/workspace/knowledge/%5Bkb_id%5D/page.tsx)|默认|[`KnowledgeBasePage`](../../../../frontend/src/components/workspace/knowledge/base-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/knowledge/debug`|[`Page`](../../../../frontend/src/app/workspace/knowledge/debug/page.tsx)|默认|[`KnowledgeDebugPage`](../../../../frontend/src/components/workspace/knowledge/debug-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/knowledge`|[`Page`](../../../../frontend/src/app/workspace/knowledge/page.tsx)|默认|[`KnowledgeBasesPage`](../../../../frontend/src/components/workspace/knowledge/bases-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/knowledge/provider`|[`Page`](../../../../frontend/src/app/workspace/knowledge/provider/page.tsx)|默认|[`KnowledgeProviderPage`](../../../../frontend/src/components/workspace/knowledge/provider-page.tsx)|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|
|`/workspace/models/[connection_id]`|[`Page`](../../../../frontend/src/app/workspace/models/%5Bconnection_id%5D/page.tsx)|默认|[`ConnectionDetailPage`](../../../../frontend/src/components/workspace/model-connections/connection-detail-page.tsx)|[模型连接、目录和会话设置](../modules/models.md)|
|`/workspace/models/new`|[`NewConnectionPage`](../../../../frontend/src/app/workspace/models/new/page.tsx)|默认|[`NewConnectionPage`](../../../../frontend/src/components/workspace/model-connections/new-connection-page.tsx)|[模型连接、目录和会话设置](../modules/models.md)|
|`/workspace/models`|[`ConnectionsPage`](../../../../frontend/src/app/workspace/models/page.tsx)|默认|[`ConnectionsPage`](../../../../frontend/src/components/workspace/model-connections/connections-page.tsx)|[模型连接、目录和会话设置](../modules/models.md)|
|`/workspace`|[`WorkspacePage`](../../../../frontend/src/app/workspace/page.tsx)|默认|静态模式转示例线程，正常为 WorkspaceHome · [`WorkspaceBody`](../../../../frontend/src/components/workspace/workspace-container.tsx) · [`WorkspaceHome`](../../../../frontend/src/components/workspace/workspace-home.tsx)|[工作区首页、项目资料和回收站](../modules/projects.md)|
|`/workspace/projects/[id]`|[`ProjectPage`](../../../../frontend/src/app/workspace/projects/%5Bid%5D/page.tsx)|客户端|从页面内的 Hook 和 JSX 读起|[工作区首页、项目资料和回收站](../modules/projects.md)|
|`/workspace/scheduled-tasks`|[`ScheduledTasksPage`](../../../../frontend/src/app/workspace/scheduled-tasks/page.tsx)|客户端|列表、筛选、表单和运行详情在页面协调|[计划任务、运行历史和会话卡片](../modules/schedules.md)|
|`/workspace/trash`|[`TrashPage`](../../../../frontend/src/app/workspace/trash/page.tsx)|客户端|[`TrashView`](../../../../frontend/src/components/workspace/trash/trash-view.tsx) · [`WorkspaceBody`](../../../../frontend/src/components/workspace/workspace-container.tsx)|[工作区首页、项目资料和回收站](../modules/projects.md)|

## 布局与作用域

布局的第一列保留文件系统路由组，点开可查看它实际挂载的 Provider 和样式。

|布局目录|导出|声明|直接导入的样式|
|---|---|---|---|
|[`(auth)`](../../../../frontend/src/app/%28auth%29/layout.tsx)|AuthLayout|默认|auth.css|
|[`[lang]/docs`](../../../../frontend/src/app/%5Blang%5D/docs/layout.tsx)|DocLayout|默认|application.css|
|[`artifacts/view`](../../../../frontend/src/app/artifacts/view/layout.tsx)|ArtifactViewerLayout|默认|application.css, styles.css|
|[`blog`](../../../../frontend/src/app/blog/layout.tsx)|BlogLayout|默认|application.css|
|[`.`](../../../../frontend/src/app/layout.tsx)|RootLayout|默认|globals.css|
|[`org`](../../../../frontend/src/app/org/layout.tsx)|OrgLayout|默认|application.css|
|[`showcase/[thread_id]`](../../../../frontend/src/app/showcase/%5Bthread_id%5D/layout.tsx)|PublicShowcaseLayout|默认|application.css, styles.css|
|[`workspace/admin/business-systems`](../../../../frontend/src/app/workspace/admin/business-systems/layout.tsx)|BusinessSystemsRouteLayout|默认|application.css|
|[`workspace/agents/[agent_name]/chats/[thread_id]`](../../../../frontend/src/app/workspace/agents/%5Bagent_name%5D/chats/%5Bthread_id%5D/layout.tsx)|AgentChatLayout|客户端|styles.css|
|[`workspace/agents`](../../../../frontend/src/app/workspace/agents/layout.tsx)|AgentsLayout|客户端|application.css|
|[`workspace/chats/[thread_id]`](../../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/layout.tsx)|ChatLayout|默认|conversation.css, styles.css|
|[`workspace/data-sources`](../../../../frontend/src/app/workspace/data-sources/layout.tsx)|DataSourcesLayout|默认|application.css|
|[`workspace/knowledge`](../../../../frontend/src/app/workspace/knowledge/layout.tsx)|Layout|默认|application.css|
|[`workspace`](../../../../frontend/src/app/workspace/layout.tsx)|WorkspaceLayout|默认|见父级或下层|
|[`workspace/models`](../../../../frontend/src/app/workspace/models/layout.tsx)|ModelsLayout|默认|application.css|

## Route Handler

表中是 Next 进程能处理的本地路由。[`proxy.ts`](../../../../frontend/src/proxy.ts) 的 matcher、[`next.config.js`](../../../../frontend/next.config.js) 的条件重写及 Nginx 入口共同决定是否会走到这里。

|路径|方法与实现|作用|
|---|---|---|
|`/api/memory/[...path]`|[`GET`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts#L31) · [`POST`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts#L38) · [`DELETE`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts#L45) · [`PATCH`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts#L52)|服务端代理|
|`/api/memory`|[`GET`](../../../../frontend/src/app/api/memory/route.ts#L31) · [`DELETE`](../../../../frontend/src/app/api/memory/route.ts#L35)|服务端代理|
|`/github-stars`|[`GET`](../../../../frontend/src/app/github-stars/route.ts#L13)|公开站点开关|
|`/mock/api/integrations/lark/auth/complete`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/auth/complete/route.ts#L1)|夹具|
|`/mock/api/integrations/lark/auth/start`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/auth/start/route.ts#L1)|夹具|
|`/mock/api/integrations/lark/config/complete`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/config/complete/route.ts#L1)|夹具|
|`/mock/api/integrations/lark/config/credentials`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/config/credentials/route.ts#L1)|夹具|
|`/mock/api/integrations/lark/config/start`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/config/start/route.ts#L1)|夹具|
|`/mock/api/integrations/lark/install`|[`POST`](../../../../frontend/src/app/mock/api/integrations/lark/install/route.ts#L3)|夹具|
|`/mock/api/integrations/lark/status`|[`GET`](../../../../frontend/src/app/mock/api/integrations/lark/status/route.ts#L33)|夹具|
|`/mock/api/mcp/config`|[`GET`](../../../../frontend/src/app/mock/api/mcp/config/route.ts#L1)|夹具|
|`/mock/api/models`|[`GET`](../../../../frontend/src/app/mock/api/models/route.ts#L1)|夹具|
|`/mock/api/skills`|[`GET`](../../../../frontend/src/app/mock/api/skills/route.ts#L1)|夹具|
|`/mock/api/threads/[thread_id]/artifacts/[[...artifact_path]]`|[`GET`](../../../../frontend/src/app/mock/api/threads/%5Bthread_id%5D/artifacts/%5B%5B...artifact_path%5D%5D/route.ts#L5)|夹具|
|`/mock/api/threads/[thread_id]/history`|[`POST`](../../../../frontend/src/app/mock/api/threads/%5Bthread_id%5D/history/route.ts#L5)|夹具|
|`/mock/api/threads/search`|[`POST`](../../../../frontend/src/app/mock/api/threads/search/route.ts#L15)|夹具|

## 页面以外的入口

[`not-found.tsx`](../../../../frontend/src/app/not-found.tsx) 处理缺失页。[`workspace-nav-chat-list.tsx · useWorkspaceNavigation`](../../../../frontend/src/components/workspace/workspace-nav-chat-list.tsx#L45) 是侧栏可见性入口，[`workspace-settings-deep-link.tsx`](../../../../frontend/src/components/workspace/workspace-settings-deep-link.tsx) 处理设置参数，[`command-palette.tsx`](../../../../frontend/src/components/workspace/command-palette.tsx) 管命令面板。插件子页面需要运行时贡献，普通聊天和自定义助手的 new 由动态段处理。
