# 领域源码与 Hook 索引

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

从静态声明逆查用途。下面覆盖 src/core 的直接子目录和顶层代码文件。计数取 ts、tsx、js、jsx，排除声明文件、MDX 正文和依赖包。Hook 区按顶层导出的 use 加大写字母命名约定收录，合并同文件同名重载。不包括组件文件的局部函数、别名转出或第三方 Hook。未判断某个符号是否在当前配置下被调用。

## 先按领域查找

|core 下的目录或文件|源码数|导出 Hook 数|阅读入口|单元测试目录或文件|
|---|---:|---:|---|---|
|[`admin`](../../../../frontend/src/core/admin)|6|5|[用户登录、页面权限与账号切换](../modules/identity.md)|[`admin`](../../../../frontend/tests/unit/core/admin)|
|[`agents`](../../../../frontend/src/core/agents)|7|8|[助手画廊、创建流程和专属聊天](../modules/agents.md)|[`agents`](../../../../frontend/tests/unit/core/agents)|
|[`api`](../../../../frontend/src/core/api)|7|0|[REST、SDK、WebSocket 和错误处理](../core/network.md)|[`api`](../../../../frontend/tests/unit/core/api)|
|[`artifacts`](../../../../frontend/src/core/artifacts)|13|3|[成果、工作区目录和文件预览](../modules/files.md)|[`artifacts`](../../../../frontend/tests/unit/core/artifacts)|
|[`auth`](../../../../frontend/src/core/auth)|15|2|[用户登录、页面权限与账号切换](../modules/identity.md)|[`auth`](../../../../frontend/tests/unit/core/auth)|
|[`background-tasks`](../../../../frontend/src/core/background-tasks)|4|3|[子任务时间线、批量条目和远端长任务](../modules/tasks.md)|[`background-tasks`](../../../../frontend/tests/unit/core/background-tasks)|
|[`blog`](../../../../frontend/src/core/blog)|1|0|[根页、公开内容、演示与本地路由](../modules/public.md)|见分册与集成测试|
|[`brand.ts`](../../../../frontend/src/core/brand.ts)|1|0|[根页、公开内容、演示与本地路由](../modules/public.md)|见分册与集成测试|
|[`browser-governance`](../../../../frontend/src/core/browser-governance)|8|16|[Live 浏览器、输入与人工交接](../modules/browser.md)|[`browser-governance`](../../../../frontend/tests/unit/core/browser-governance)|
|[`business-center`](../../../../frontend/src/core/business-center)|15|102|[业务系统管理、员工活动与聊天确认](../modules/business.md)|[`business-center`](../../../../frontend/tests/unit/core/business-center)|
|[`capabilities`](../../../../frontend/src/core/capabilities)|4|3|[能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)|见分册与集成测试|
|[`channels`](../../../../frontend/src/core/channels)|6|6|[渠道连接、授权轮询与来源标识](../modules/channels.md)|[`channels`](../../../../frontend/tests/unit/core/channels)|
|[`citations`](../../../../frontend/src/core/citations)|1|0|[从事件到用户看见的消息](../core/messages.md)|[`citations`](../../../../frontend/tests/unit/core/citations)|
|[`clipboard.ts`](../../../../frontend/src/core/clipboard.ts)|1|0|[样式、主题、语言和首屏性能](../core/presentation.md)|[`clipboard.ts`](../../../../frontend/tests/unit/core/clipboard.test.ts)|
|[`config`](../../../../frontend/src/core/config)|1|0|[REST、SDK、WebSocket 和错误处理](../core/network.md)|见分册与集成测试|
|[`conversation-metrics`](../../../../frontend/src/core/conversation-metrics)|7|5|[用量、上下文占用与用户反馈](../modules/metrics.md)|[`conversation-metrics`](../../../../frontend/tests/unit/core/conversation-metrics)|
|[`conversation-references`](../../../../frontend/src/core/conversation-references)|2|0|[从输入文字到可重试的提交](../modules/composer.md)|[`conversation-references`](../../../../frontend/tests/unit/core/conversation-references)|
|[`data-agent`](../../../../frontend/src/core/data-agent)|37|33|[Data Agent，从勾选数据库到报告证据](../modules/data-agent.md)|[`data-agent`](../../../../frontend/tests/unit/core/data-agent)|
|[`data-sources`](../../../../frontend/src/core/data-sources)|17|15|[数据源工作台与只读 SQL](../modules/sources.md)|[`data-sources`](../../../../frontend/tests/unit/core/data-sources)|
|[`demo-fixtures.ts`](../../../../frontend/src/core/demo-fixtures.ts)|1|0|[根页、公开内容、演示与本地路由](../modules/public.md)|[`demo-fixtures.ts`](../../../../frontend/tests/unit/core/demo-fixtures.test.ts)|
|[`dom`](../../../../frontend/src/core/dom)|1|2|[样式、主题、语言和首屏性能](../core/presentation.md)|[`dom`](../../../../frontend/tests/unit/core/dom)|
|[`execution-modes.ts`](../../../../frontend/src/core/execution-modes.ts)|1|0|[模型连接、目录和会话设置](../modules/models.md)|[`execution-modes.ts`](../../../../frontend/tests/unit/core/execution-modes.test.ts)|
|[`extensions`](../../../../frontend/src/core/extensions)|12|3|[前端插件怎样获得一个页面和一组动作](../modules/extensions.md)|[`extensions`](../../../../frontend/tests/unit/core/extensions)|
|[`features`](../../../../frontend/src/core/features)|3|12|[从地址栏到工作区首屏](../core/shell.md)|[`features`](../../../../frontend/tests/unit/core/features)|
|[`i18n`](../../../../frontend/src/core/i18n)|29|4|[样式、主题、语言和首屏性能](../core/presentation.md)|[`i18n`](../../../../frontend/tests/unit/core/i18n)|
|[`input-polish`](../../../../frontend/src/core/input-polish)|1|0|[从输入文字到可重试的提交](../modules/composer.md)|见分册与集成测试|
|[`integrations`](../../../../frontend/src/core/integrations)|5|7|[能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)|[`integrations`](../../../../frontend/tests/unit/core/integrations)|
|[`knowledge`](../../../../frontend/src/core/knowledge)|13|9|[知识库管理、聊天范围和可点击引用](../modules/knowledge.md)|[`knowledge`](../../../../frontend/tests/unit/core/knowledge)|
|[`mcp`](../../../../frontend/src/core/mcp)|7|6|[能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)|[`mcp`](../../../../frontend/tests/unit/core/mcp)|
|[`memory`](../../../../frontend/src/core/memory)|6|6|[设置、记忆和通知](../modules/settings.md)|[`memory`](../../../../frontend/tests/unit/core/memory)|
|[`messages`](../../../../frontend/src/core/messages)|12|0|[从事件到用户看见的消息](../core/messages.md)|[`messages`](../../../../frontend/tests/unit/core/messages)|
|[`model-connections`](../../../../frontend/src/core/model-connections)|8|1|[模型连接、目录和会话设置](../modules/models.md)|[`model-connections`](../../../../frontend/tests/unit/core/model-connections)|
|[`models`](../../../../frontend/src/core/models)|10|2|[模型连接、目录和会话设置](../modules/models.md)|[`models`](../../../../frontend/tests/unit/core/models)|
|[`notification`](../../../../frontend/src/core/notification)|1|1|[设置、记忆和通知](../modules/settings.md)|[`notification`](../../../../frontend/tests/unit/core/notification)|
|[`org`](../../../../frontend/src/core/org)|10|53|[智能组织、任务看板和人工决定](../modules/org.md)|[`org`](../../../../frontend/tests/unit/core/org)|
|[`projects`](../../../../frontend/src/core/projects)|5|16|[工作区首页、项目资料和回收站](../modules/projects.md)|[`projects`](../../../../frontend/tests/unit/core/projects)|
|[`scheduled-tasks`](../../../../frontend/src/core/scheduled-tasks)|17|15|[计划任务、运行历史和会话卡片](../modules/schedules.md)|[`scheduled-tasks`](../../../../frontend/tests/unit/core/scheduled-tasks)|
|[`semantic`](../../../../frontend/src/core/semantic)|12|53|[语义工作区、版本和反馈](../modules/semantic.md)|[`semantic`](../../../../frontend/tests/unit/core/semantic)|
|[`settings`](../../../../frontend/src/core/settings)|8|3|[设置、记忆和通知](../modules/settings.md)|[`settings`](../../../../frontend/tests/unit/core/settings)|
|[`sidecar`](../../../../frontend/src/core/sidecar)|6|0|[旁聊和会话引用](../modules/sidecar.md)|[`sidecar`](../../../../frontend/tests/unit/core/sidecar)|
|[`skills`](../../../../frontend/src/core/skills)|7|3|[能力中心、技能、个人 MCP 与 Lark](../modules/capabilities.md)|[`skills`](../../../../frontend/tests/unit/core/skills)|
|[`static-mode.ts`](../../../../frontend/src/core/static-mode.ts)|1|0|[根页、公开内容、演示与本地路由](../modules/public.md)|见分册与集成测试|
|[`streamdown`](../../../../frontend/src/core/streamdown)|9|3|[从事件到用户看见的消息](../core/messages.md)|[`streamdown`](../../../../frontend/tests/unit/core/streamdown)|
|[`subagent-batches`](../../../../frontend/src/core/subagent-batches)|4|4|[子任务时间线、批量条目和远端长任务](../modules/tasks.md)|[`subagent-batches`](../../../../frontend/tests/unit/core/subagent-batches)|
|[`subagents`](../../../../frontend/src/core/subagents)|4|5|[助手画廊、创建流程和专属聊天](../modules/agents.md)|[`subagents`](../../../../frontend/tests/unit/core/subagents)|
|[`suggestions`](../../../../frontend/src/core/suggestions)|3|1|[从输入文字到可重试的提交](../modules/composer.md)|[`suggestions`](../../../../frontend/tests/unit/core/suggestions)|
|[`tasks`](../../../../frontend/src/core/tasks)|10|3|[子任务时间线、批量条目和远端长任务](../modules/tasks.md)|[`tasks`](../../../../frontend/tests/unit/core/tasks)|
|[`threads`](../../../../frontend/src/core/threads)|20|19|[一条消息的发送、接纳、消费与恢复](../core/stream.md)|[`threads`](../../../../frontend/tests/unit/core/threads)|
|[`todos`](../../../../frontend/src/core/todos)|2|0|[从事件到用户看见的消息](../core/messages.md)|见分册与集成测试|
|[`tools`](../../../../frontend/src/core/tools)|1|0|[从事件到用户看见的消息](../core/messages.md)|见分册与集成测试|
|[`trash`](../../../../frontend/src/core/trash)|4|4|[工作区首页、项目资料和回收站](../modules/projects.md)|[`trash`](../../../../frontend/tests/unit/core/trash)|
|[`uploads`](../../../../frontend/src/core/uploads)|5|5|[从输入文字到可重试的提交](../modules/composer.md)|[`uploads`](../../../../frontend/tests/unit/core/uploads)|
|[`utils`](../../../../frontend/src/core/utils)|5|0|[样式、主题、语言和首屏性能](../core/presentation.md)|[`utils`](../../../../frontend/tests/unit/core/utils)|
|[`voice-input`](../../../../frontend/src/core/voice-input)|1|0|[从输入文字到可重试的提交](../modules/composer.md)|[`voice-input`](../../../../frontend/tests/unit/core/voice-input)|
|[`workspace-changes`](../../../../frontend/src/core/workspace-changes)|5|1|[成果、工作区目录和文件预览](../modules/files.md)|[`workspace-changes`](../../../../frontend/tests/unit/core/workspace-changes)|
|[`workspace-files`](../../../../frontend/src/core/workspace-files)|14|3|[成果、工作区目录和文件预览](../modules/files.md)|[`workspace-files`](../../../../frontend/tests/unit/core/workspace-files)|

## 导出定义

共 445 个命名入口。每行按定义所在文件排列。优先看调用者传入的 enabled、viewer、线程与编辑版本，再进入此处。表内两个同名资源的 queryKey 要另查 [状态索引](state.md)。

### admin

**admin/users/hooks.ts**

[`useAdminUsersQuery`](../../../../frontend/src/core/admin/users/hooks.ts#L80) · [`useUpdateAdminUserRole`](../../../../frontend/src/core/admin/users/hooks.ts#L101) · [`useUpdateAdminUserStatus`](../../../../frontend/src/core/admin/users/hooks.ts#L117) · [`useSsoProviderNames`](../../../../frontend/src/core/admin/users/hooks.ts#L140) · [`useFencedAction`](../../../../frontend/src/core/admin/users/hooks.ts#L193)

### agents

**agents/hooks.ts**

[`useAgentsApiEnabled`](../../../../frontend/src/core/agents/hooks.ts#L28) · [`useAgents`](../../../../frontend/src/core/agents/hooks.ts#L67) · [`useAgent`](../../../../frontend/src/core/agents/hooks.ts#L76) · [`useAgentToolGroups`](../../../../frontend/src/core/agents/hooks.ts#L89) · [`useCreateAgent`](../../../../frontend/src/core/agents/hooks.ts#L112) · [`useImportAgentPackage`](../../../../frontend/src/core/agents/hooks.ts#L127) · [`useUpdateAgent`](../../../../frontend/src/core/agents/hooks.ts#L145) · [`useDeleteAgent`](../../../../frontend/src/core/agents/hooks.ts#L161)

### artifacts

**artifacts/hooks.ts**

[`useArtifactContent`](../../../../frontend/src/core/artifacts/hooks.ts#L8) · [`useStandaloneArtifactContent`](../../../../frontend/src/core/artifacts/hooks.ts#L105)

**artifacts/use-delimited-preview.ts**

[`useDelimitedPreview`](../../../../frontend/src/core/artifacts/use-delimited-preview.ts#L24)

### auth

**auth/AuthProvider.tsx**

[`useAuth`](../../../../frontend/src/core/auth/AuthProvider.tsx#L216) · [`useRequireAuth`](../../../../frontend/src/core/auth/AuthProvider.tsx#L228)

### background-tasks

**background-tasks/hooks.ts**

[`useBackgroundTasks`](../../../../frontend/src/core/background-tasks/hooks.ts#L22) · [`useBackgroundTask`](../../../../frontend/src/core/background-tasks/hooks.ts#L36) · [`useCancelBackgroundTask`](../../../../frontend/src/core/background-tasks/hooks.ts#L53)

### browser-governance

**browser-governance/hooks.ts**

[`useBrowserGovViewer`](../../../../frontend/src/core/browser-governance/hooks.ts#L44) · [`useBrowserIdentityMismatchHandler`](../../../../frontend/src/core/browser-governance/hooks.ts#L60) · [`useBrowserAuthStates`](../../../../frontend/src/core/browser-governance/hooks.ts#L93) · [`useDeleteBrowserAuthStateByPolicy`](../../../../frontend/src/core/browser-governance/hooks.ts#L107) · [`useDeleteBrowserAuthStatesBySystem`](../../../../frontend/src/core/browser-governance/hooks.ts#L128) · [`useDeleteAllBrowserAuthStates`](../../../../frontend/src/core/browser-governance/hooks.ts#L149) · [`useBrowserAdminMeta`](../../../../frontend/src/core/browser-governance/hooks.ts#L171) · [`useBrowserAdminPolicies`](../../../../frontend/src/core/browser-governance/hooks.ts#L185) · [`useBrowserAdminPoliciesInfinite`](../../../../frontend/src/core/browser-governance/hooks.ts#L203) · [`useCreateBrowserPolicy`](../../../../frontend/src/core/browser-governance/hooks.ts#L238) · [`usePatchBrowserPolicy`](../../../../frontend/src/core/browser-governance/hooks.ts#L259) · [`useDeleteBrowserPolicy`](../../../../frontend/src/core/browser-governance/hooks.ts#L286) · [`useBrowserAdminSessions`](../../../../frontend/src/core/browser-governance/hooks.ts#L312) · [`useTerminateBrowserSession`](../../../../frontend/src/core/browser-governance/hooks.ts#L329) · [`useAdminRevokeBrowserAuthStates`](../../../../frontend/src/core/browser-governance/hooks.ts#L350) · [`useBrowserAuditLogs`](../../../../frontend/src/core/browser-governance/hooks.ts#L376)

### business-center

**business-center/hooks.ts**

[`useBusinessMeta`](../../../../frontend/src/core/business-center/hooks.ts#L118) · [`useThreadBusinessOperations`](../../../../frontend/src/core/business-center/hooks.ts#L128) · [`useBusinessGate`](../../../../frontend/src/core/business-center/hooks.ts#L166) · [`useBusinessOverview`](../../../../frontend/src/core/business-center/hooks.ts#L191) · [`useBusinessSystems`](../../../../frontend/src/core/business-center/hooks.ts#L201) · [`useBusinessSystem`](../../../../frontend/src/core/business-center/hooks.ts#L212) · [`useCreateSystem`](../../../../frontend/src/core/business-center/hooks.ts#L223) · [`usePatchSystem`](../../../../frontend/src/core/business-center/hooks.ts#L239) · [`useBusinessConnections`](../../../../frontend/src/core/business-center/hooks.ts#L258) · [`useBusinessConnection`](../../../../frontend/src/core/business-center/hooks.ts#L277) · [`useCreateConnection`](../../../../frontend/src/core/business-center/hooks.ts#L314) · [`usePatchConnection`](../../../../frontend/src/core/business-center/hooks.ts#L331) · [`usePatchConnectionById`](../../../../frontend/src/core/business-center/hooks.ts#L349) · [`useResetCircuitBreaker`](../../../../frontend/src/core/business-center/hooks.ts#L372) · [`useTestConnection`](../../../../frontend/src/core/business-center/hooks.ts#L418) · [`useDiscoverTools`](../../../../frontend/src/core/business-center/hooks.ts#L448) · [`useImportOpenApi`](../../../../frontend/src/core/business-center/hooks.ts#L463) · [`useBusinessCapabilities`](../../../../frontend/src/core/business-center/hooks.ts#L490) · [`useBusinessCapability`](../../../../frontend/src/core/business-center/hooks.ts#L513) · [`useSystemCapabilities`](../../../../frontend/src/core/business-center/hooks.ts#L530) · [`useCapabilityVersions`](../../../../frontend/src/core/business-center/hooks.ts#L567) · [`useToolVersionPages`](../../../../frontend/src/core/business-center/hooks.ts#L587) · [`useCreateCapability`](../../../../frontend/src/core/business-center/hooks.ts#L631) · [`usePatchCapability`](../../../../frontend/src/core/business-center/hooks.ts#L650) · [`useSetGrants`](../../../../frontend/src/core/business-center/hooks.ts#L668) · [`usePublishCapability`](../../../../frontend/src/core/business-center/hooks.ts#L690) · [`useSetCapabilityStatus`](../../../../frontend/src/core/business-center/hooks.ts#L711) · [`useUpstreamCheck`](../../../../frontend/src/core/business-center/hooks.ts#L746) · [`useTestCapability`](../../../../frontend/src/core/business-center/hooks.ts#L767) · [`useBusinessExecutions`](../../../../frontend/src/core/business-center/hooks.ts#L795) · [`useBusinessExecutionPages`](../../../../frontend/src/core/business-center/hooks.ts#L809) · [`useBusinessExecution`](../../../../frontend/src/core/business-center/hooks.ts#L829) · [`useBusinessOperation`](../../../../frontend/src/core/business-center/hooks.ts#L849) · [`useBusinessWriteConflict`](../../../../frontend/src/core/business-center/hooks.ts#L943) · [`useResolveUnknownOperation`](../../../../frontend/src/core/business-center/hooks.ts#L968) · [`useOperationDecision`](../../../../frontend/src/core/business-center/hooks.ts#L1004) · [`useAvailableCapabilities`](../../../../frontend/src/core/business-center/hooks.ts#L1095) · [`useAvailableCapabilityPages`](../../../../frontend/src/core/business-center/hooks.ts#L1121) · [`useAllAvailableCapabilities`](../../../../frontend/src/core/business-center/hooks.ts#L1148) · [`useBusinessAuthorization`](../../../../frontend/src/core/business-center/hooks.ts#L1199) · [`useUserCredential`](../../../../frontend/src/core/business-center/hooks.ts#L1214) · [`useCheckUserCredentialStatus`](../../../../frontend/src/core/business-center/hooks.ts#L1237) · [`useConnectionAuthorizations`](../../../../frontend/src/core/business-center/hooks.ts#L1291) · [`useStartAuthorization`](../../../../frontend/src/core/business-center/hooks.ts#L1317) · [`useDisconnectAuthorization`](../../../../frontend/src/core/business-center/hooks.ts#L1337) · [`useReportTemplates`](../../../../frontend/src/core/business-center/hooks.ts#L1357) · [`useReportTemplateSources`](../../../../frontend/src/core/business-center/hooks.ts#L1371) · [`useReportTasks`](../../../../frontend/src/core/business-center/hooks.ts#L1383) · [`useReportTask`](../../../../frontend/src/core/business-center/hooks.ts#L1394) · [`useReportRuns`](../../../../frontend/src/core/business-center/hooks.ts#L1405) · [`useReportRun`](../../../../frontend/src/core/business-center/hooks.ts#L1422) · [`useCreateReportTask`](../../../../frontend/src/core/business-center/hooks.ts#L1444) · [`useSetReportTaskStatus`](../../../../frontend/src/core/business-center/hooks.ts#L1462) · [`useTriggerReportTask`](../../../../frontend/src/core/business-center/hooks.ts#L1493) · [`useAcknowledgeReportRun`](../../../../frontend/src/core/business-center/hooks.ts#L1514) · [`useCreateReportTemplate`](../../../../frontend/src/core/business-center/hooks.ts#L1536) · [`usePatchReportTemplate`](../../../../frontend/src/core/business-center/hooks.ts#L1551) · [`useDeleteReportTemplate`](../../../../frontend/src/core/business-center/hooks.ts#L1578) · [`useSystemStatus`](../../../../frontend/src/core/business-center/hooks.ts#L1600) · [`useClientRequestId`](../../../../frontend/src/core/business-center/hooks.ts#L1608) · [`useSystemImpact`](../../../../frontend/src/core/business-center/hooks.ts#L1640) · [`useConnectionImpact`](../../../../frontend/src/core/business-center/hooks.ts#L1651) · [`useSystemContext`](../../../../frontend/src/core/business-center/hooks.ts#L1673) · [`useSaveSystemContext`](../../../../frontend/src/core/business-center/hooks.ts#L1684) · [`useSystemImageUrl`](../../../../frontend/src/core/business-center/hooks.ts#L1708) · [`useUploadSystemImage`](../../../../frontend/src/core/business-center/hooks.ts#L1740) · [`useRemoveSystemImage`](../../../../frontend/src/core/business-center/hooks.ts#L1762) · [`useSyncConnectionTools`](../../../../frontend/src/core/business-center/hooks.ts#L1785) · [`useHttpOperations`](../../../../frontend/src/core/business-center/hooks.ts#L1826) · [`useCreateHttpOperation`](../../../../frontend/src/core/business-center/hooks.ts#L1840) · [`usePatchHttpOperation`](../../../../frontend/src/core/business-center/hooks.ts#L1860) · [`useTestHttpOperation`](../../../../frontend/src/core/business-center/hooks.ts#L1875) · [`useSaveHttpOperation`](../../../../frontend/src/core/business-center/hooks.ts#L1890) · [`useRunHttpOperationTest`](../../../../frontend/src/core/business-center/hooks.ts#L1929) · [`useDeriveTool`](../../../../frontend/src/core/business-center/hooks.ts#L1960) · [`usePreviewOpenApiFile`](../../../../frontend/src/core/business-center/hooks.ts#L1983) · [`usePreviewOpenApiUrl`](../../../../frontend/src/core/business-center/hooks.ts#L1996) · [`useApplyOpenApiImport`](../../../../frontend/src/core/business-center/hooks.ts#L2009) · [`useBusinessTools`](../../../../frontend/src/core/business-center/hooks.ts#L2040) · [`useBusinessTool`](../../../../frontend/src/core/business-center/hooks.ts#L2054) · [`usePatchTool`](../../../../frontend/src/core/business-center/hooks.ts#L2083) · [`useIdempotencyWaivers`](../../../../frontend/src/core/business-center/hooks.ts#L2134) · [`useRequestWriteWaiver`](../../../../frontend/src/core/business-center/hooks.ts#L2148) · [`useDecideWriteWaiver`](../../../../frontend/src/core/business-center/hooks.ts#L2172) · [`useRevokeWriteWaiver`](../../../../frontend/src/core/business-center/hooks.ts#L2202) · [`useTestTool`](../../../../frontend/src/core/business-center/hooks.ts#L2232) · [`usePublishTool`](../../../../frontend/src/core/business-center/hooks.ts#L2247) · [`useSetToolStatus`](../../../../frontend/src/core/business-center/hooks.ts#L2258) · [`useBatchPublishTools`](../../../../frontend/src/core/business-center/hooks.ts#L2272) · [`useCheckToolUpstream`](../../../../frontend/src/core/business-center/hooks.ts#L2302) · [`useToolGrants`](../../../../frontend/src/core/business-center/hooks.ts#L2315) · [`useBatchToolGrants`](../../../../frontend/src/core/business-center/hooks.ts#L2334) · [`useConnectorPackages`](../../../../frontend/src/core/business-center/hooks.ts#L2361) · [`useConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2375) · [`usePreviewConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2410) · [`useRegisterConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2423) · [`useReviewConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2438) · [`useInstallConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2462) · [`useDisableConnectorPackage`](../../../../frontend/src/core/business-center/hooks.ts#L2477) · [`useConnectorVersionPreview`](../../../../frontend/src/core/business-center/hooks.ts#L2492) · [`useSwitchConnectorVersion`](../../../../frontend/src/core/business-center/hooks.ts#L2505) · [`useBusinessDirectory`](../../../../frontend/src/core/business-center/hooks.ts#L2536)

### capabilities

**capabilities/hooks.ts**

[`useCapabilityCatalog`](../../../../frontend/src/core/capabilities/hooks.ts#L26) · [`useCapabilityInstallations`](../../../../frontend/src/core/capabilities/hooks.ts#L33) · [`useInstallCapability`](../../../../frontend/src/core/capabilities/hooks.ts#L37)

### channels

**channels/hooks.ts**

[`useChannelProviders`](../../../../frontend/src/core/channels/hooks.ts#L18) · [`useChannelConnections`](../../../../frontend/src/core/channels/hooks.ts#L31) · [`useConnectChannelProvider`](../../../../frontend/src/core/channels/hooks.ts#L39) · [`useConfigureChannelProvider`](../../../../frontend/src/core/channels/hooks.ts#L88) · [`useDisconnectChannelConnection`](../../../../frontend/src/core/channels/hooks.ts#L107) · [`useDisconnectChannelProvider`](../../../../frontend/src/core/channels/hooks.ts#L121)

### conversation-metrics

**conversation-metrics/context.tsx**

[`useConversationMetricsContext`](../../../../frontend/src/core/conversation-metrics/context.tsx#L78)

**conversation-metrics/hooks.ts**

[`useConversationMetrics`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L52) · [`useTurnMetricsBatch`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L208) · [`useTurnMetrics`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L246) · [`useMetricsPages`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L266)

### data-agent

**data-agent/hooks.ts**

[`useDataAgentCapabilities`](../../../../frontend/src/core/data-agent/hooks.ts#L53) · [`useDataStarterPrompts`](../../../../frontend/src/core/data-agent/hooks.ts#L69) · [`useAnalysisContexts`](../../../../frontend/src/core/data-agent/hooks.ts#L102) · [`useScanJob`](../../../../frontend/src/core/data-agent/hooks.ts#L132) · [`usePrepareContext`](../../../../frontend/src/core/data-agent/hooks.ts#L162) · [`useContextPolicy`](../../../../frontend/src/core/data-agent/hooks.ts#L222) · [`usePutPolicy`](../../../../frontend/src/core/data-agent/hooks.ts#L233) · [`useSnapshotDiff`](../../../../frontend/src/core/data-agent/hooks.ts#L241) · [`useContextSchemaPage`](../../../../frontend/src/core/data-agent/hooks.ts#L266) · [`useAnnotationsPage`](../../../../frontend/src/core/data-agent/hooks.ts#L368) · [`usePatchAnnotations`](../../../../frontend/src/core/data-agent/hooks.ts#L416) · [`useThreadDataQueryDetail`](../../../../frontend/src/core/data-agent/hooks.ts#L447) · [`useRunSnapshot`](../../../../frontend/src/core/data-agent/hooks.ts#L520) · [`useBusinessContext`](../../../../frontend/src/core/data-agent/hooks.ts#L562) · [`useSaveBusinessContext`](../../../../frontend/src/core/data-agent/hooks.ts#L582) · [`useBusinessContextAssets`](../../../../frontend/src/core/data-agent/hooks.ts#L605) · [`useBusinessContextAssetPoll`](../../../../frontend/src/core/data-agent/hooks.ts#L676) · [`useUploadBusinessContextAsset`](../../../../frontend/src/core/data-agent/hooks.ts#L712) · [`useRetryBusinessContextAsset`](../../../../frontend/src/core/data-agent/hooks.ts#L730) · [`useDeleteBusinessContextAsset`](../../../../frontend/src/core/data-agent/hooks.ts#L748) · [`useBusinessContextAssetText`](../../../../frontend/src/core/data-agent/hooks.ts#L770) · [`useBusinessContextVersions`](../../../../frontend/src/core/data-agent/hooks.ts#L826) · [`useBusinessContextVersion`](../../../../frontend/src/core/data-agent/hooks.ts#L876) · [`useBusinessContextPreview`](../../../../frontend/src/core/data-agent/hooks.ts#L906) · [`useRunBusinessContextSources`](../../../../frontend/src/core/data-agent/hooks.ts#L940)

**data-agent/observer-context.tsx**

[`useDataQueryObserver`](../../../../frontend/src/core/data-agent/observer-context.tsx#L83) · [`useDataQuery`](../../../../frontend/src/core/data-agent/observer-context.tsx#L92)

**data-agent/thread-analysis.ts**

[`useThreadAnalysis`](../../../../frontend/src/core/data-agent/thread-analysis.ts#L68)

**data-agent/trial-binding.ts**

[`useTrialBinding`](../../../../frontend/src/core/data-agent/trial-binding.ts#L6)

**data-agent/use-analysis-deliveries.ts**

[`useArtifactRefreshEpoch`](../../../../frontend/src/core/data-agent/use-analysis-deliveries.ts#L34) · [`useAnalysisDeliveries`](../../../../frontend/src/core/data-agent/use-analysis-deliveries.ts#L131) · [`useDeliveryFileHashes`](../../../../frontend/src/core/data-agent/use-analysis-deliveries.ts#L339)

**data-agent/use-data-query-export.ts**

[`useDataQueryExport`](../../../../frontend/src/core/data-agent/use-data-query-export.ts#L42)

### data-sources

**data-sources/hooks.ts**

[`useViewer`](../../../../frontend/src/core/data-sources/hooks.ts#L32) · [`useDataSourceTypes`](../../../../frontend/src/core/data-sources/hooks.ts#L42) · [`useDataSources`](../../../../frontend/src/core/data-sources/hooks.ts#L53) · [`useDataSource`](../../../../frontend/src/core/data-sources/hooks.ts#L79) · [`useDataSourceStorage`](../../../../frontend/src/core/data-sources/hooks.ts#L91) · [`useDatabases`](../../../../frontend/src/core/data-sources/hooks.ts#L109) · [`useSchemas`](../../../../frontend/src/core/data-sources/hooks.ts#L144) · [`useObjects`](../../../../frontend/src/core/data-sources/hooks.ts#L181) · [`useObjectDetail`](../../../../frontend/src/core/data-sources/hooks.ts#L222)

**data-sources/preview.ts**

[`useTablePreview`](../../../../frontend/src/core/data-sources/preview.ts#L79)

**data-sources/query-run.ts**

[`useQueryRun`](../../../../frontend/src/core/data-sources/query-run.ts#L126)

**data-sources/sql-run.ts**

[`useSqlRun`](../../../../frontend/src/core/data-sources/sql-run.ts#L27)

**data-sources/workspace-state.ts**

[`useDebouncedValue`](../../../../frontend/src/core/data-sources/workspace-state.ts#L27) · [`useRetryAfter`](../../../../frontend/src/core/data-sources/workspace-state.ts#L41) · [`useConnectionFlow`](../../../../frontend/src/core/data-sources/workspace-state.ts#L115)

### dom

**dom/render-activity.ts**

[`useRenderActivity`](../../../../frontend/src/core/dom/render-activity.ts#L67) · [`usePrefersReducedMotion`](../../../../frontend/src/core/dom/render-activity.ts#L90)

### extensions

**extensions/hooks.ts**

[`useFrontendExtensions`](../../../../frontend/src/core/extensions/hooks.ts#L11) · [`useFrontendServices`](../../../../frontend/src/core/extensions/hooks.ts#L31)

**extensions/use-mentions.ts**

[`useExtensionMentions`](../../../../frontend/src/core/extensions/use-mentions.ts#L12)

### features

**features/hooks.ts**

[`useAboutDeploymentBadge`](../../../../frontend/src/core/features/hooks.ts#L25) · [`useBrowserControlFeature`](../../../../frontend/src/core/features/hooks.ts#L38) · [`useBrowserControlEnabled`](../../../../frontend/src/core/features/hooks.ts#L58) · [`useMcpTasksEnabled`](../../../../frontend/src/core/features/hooks.ts#L73) · [`useSubagentBatchesCapability`](../../../../frontend/src/core/features/hooks.ts#L88) · [`useConversationReferencesCapability`](../../../../frontend/src/core/features/hooks.ts#L104) · [`useKnowledgeBaseEnabled`](../../../../frontend/src/core/features/hooks.ts#L122) · [`useBusinessCenterFeature`](../../../../frontend/src/core/features/hooks.ts#L147) · [`useScheduledTasksFeature`](../../../../frontend/src/core/features/hooks.ts#L161) · [`useThreadActivityFeature`](../../../../frontend/src/core/features/hooks.ts#L184) · [`useWorkspaceFilesFeature`](../../../../frontend/src/core/features/hooks.ts#L199) · [`useOrganizationFeature`](../../../../frontend/src/core/features/hooks.ts#L221)

### i18n

**i18n/context.tsx**

[`useI18nContext`](../../../../frontend/src/core/i18n/context.tsx#L38)

**i18n/hooks.ts**

[`useI18n`](../../../../frontend/src/core/i18n/hooks.ts#L19)

**i18n/locale-context.ts**

[`useLocaleContext`](../../../../frontend/src/core/i18n/locale-context.ts#L21)

**i18n/use-catalog-state.ts**

[`useCatalogState`](../../../../frontend/src/core/i18n/use-catalog-state.ts#L8)

### integrations

**integrations/lark/hooks.ts**

[`useLarkIntegrationStatus`](../../../../frontend/src/core/integrations/lark/hooks.ts#L14) · [`useInstallLarkIntegration`](../../../../frontend/src/core/integrations/lark/hooks.ts#L21) · [`useStartLarkAuthorization`](../../../../frontend/src/core/integrations/lark/hooks.ts#L36) · [`useStartLarkConfiguration`](../../../../frontend/src/core/integrations/lark/hooks.ts#L42) · [`useCompleteLarkConfiguration`](../../../../frontend/src/core/integrations/lark/hooks.ts#L48) · [`useSetLarkAppCredentials`](../../../../frontend/src/core/integrations/lark/hooks.ts#L54) · [`useCompleteLarkAuthorization`](../../../../frontend/src/core/integrations/lark/hooks.ts#L60)

### knowledge

**knowledge/center-hooks.ts**

[`useKnowledgeViewer`](../../../../frontend/src/core/knowledge/center-hooks.ts#L32) · [`useKnowledgeQuery`](../../../../frontend/src/core/knowledge/center-hooks.ts#L48) · [`useKnowledgeScopeBases`](../../../../frontend/src/core/knowledge/center-hooks.ts#L62) · [`useKnowledgeBaseDirectory`](../../../../frontend/src/core/knowledge/center-hooks.ts#L91) · [`useKnowledgeAccessRefresh`](../../../../frontend/src/core/knowledge/center-hooks.ts#L126) · [`useAcceptedKnowledgeJob`](../../../../frontend/src/core/knowledge/center-hooks.ts#L149) · [`useRecordKnowledgeJob`](../../../../frontend/src/core/knowledge/center-hooks.ts#L156) · [`useKnowledgeWrite`](../../../../frontend/src/core/knowledge/center-hooks.ts#L167) · [`useKnowledgeCacheCleanup`](../../../../frontend/src/core/knowledge/center-hooks.ts#L197)

### mcp

**mcp/hooks.ts**

[`useMCPConfig`](../../../../frontend/src/core/mcp/hooks.ts#L26) · [`useMCPOAuthStatuses`](../../../../frontend/src/core/mcp/hooks.ts#L38) · [`useStartMCPOAuth`](../../../../frontend/src/core/mcp/hooks.ts#L50) · [`useDisconnectMCPOAuth`](../../../../frontend/src/core/mcp/hooks.ts#L59) · [`useEnableMCPServer`](../../../../frontend/src/core/mcp/hooks.ts#L107) · [`useMCPServerMutation`](../../../../frontend/src/core/mcp/hooks.ts#L155)

### memory

**memory/hooks.ts**

[`useMemory`](../../../../frontend/src/core/memory/hooks.ts#L17) · [`useClearMemory`](../../../../frontend/src/core/memory/hooks.ts#L25) · [`useDeleteMemoryFact`](../../../../frontend/src/core/memory/hooks.ts#L36) · [`useImportMemory`](../../../../frontend/src/core/memory/hooks.ts#L47) · [`useCreateMemoryFact`](../../../../frontend/src/core/memory/hooks.ts#L58) · [`useUpdateMemoryFact`](../../../../frontend/src/core/memory/hooks.ts#L69)

### model-connections

**model-connections/conversation-settings.ts**

[`useConversationModelSettings`](../../../../frontend/src/core/model-connections/conversation-settings.ts#L24)

### models

**models/hooks.ts**

[`useModels`](../../../../frontend/src/core/models/hooks.ts#L10)

**models/use-model-favorites.ts**

[`useModelFavorites`](../../../../frontend/src/core/models/use-model-favorites.ts#L14)

### notification

**notification/hooks.ts**

[`useNotification`](../../../../frontend/src/core/notification/hooks.ts#L22)

### org

**org/grant-subjects.ts**

[`useOrgGrantSubjectSearch`](../../../../frontend/src/core/org/grant-subjects.ts#L15) · [`useOrgGrantSubjectLabels`](../../../../frontend/src/core/org/grant-subjects.ts#L37)

**org/hooks.ts**

[`useOrgViewer`](../../../../frontend/src/core/org/hooks.ts#L80) · [`useOrgMeta`](../../../../frontend/src/core/org/hooks.ts#L92) · [`useOrgUnits`](../../../../frontend/src/core/org/hooks.ts#L105) · [`useOrgUnitMembers`](../../../../frontend/src/core/org/hooks.ts#L118) · [`useCreateOrgUnit`](../../../../frontend/src/core/org/hooks.ts#L129) · [`usePatchOrgUnit`](../../../../frontend/src/core/org/hooks.ts#L145) · [`useDeleteOrgUnit`](../../../../frontend/src/core/org/hooks.ts#L166) · [`useUpsertUnitMember`](../../../../frontend/src/core/org/hooks.ts#L182) · [`useRemoveUnitMember`](../../../../frontend/src/core/org/hooks.ts#L214) · [`useOrgRoles`](../../../../frontend/src/core/org/hooks.ts#L241) · [`useOrgRole`](../../../../frontend/src/core/org/hooks.ts#L254) · [`useCreateOrgRole`](../../../../frontend/src/core/org/hooks.ts#L264) · [`useImportRoleFromAgent`](../../../../frontend/src/core/org/hooks.ts#L279) · [`usePatchOrgRole`](../../../../frontend/src/core/org/hooks.ts#L297) · [`usePublishOrgRole`](../../../../frontend/src/core/org/hooks.ts#L318) · [`useDisableOrgRole`](../../../../frontend/src/core/org/hooks.ts#L341) · [`useUpdateOrgRoleGrants`](../../../../frontend/src/core/org/hooks.ts#L357) · [`useOrgTeams`](../../../../frontend/src/core/org/hooks.ts#L390) · [`useOrgTeam`](../../../../frontend/src/core/org/hooks.ts#L403) · [`useCreateOrgTeam`](../../../../frontend/src/core/org/hooks.ts#L413) · [`usePatchOrgTeam`](../../../../frontend/src/core/org/hooks.ts#L428) · [`usePublishOrgTeam`](../../../../frontend/src/core/org/hooks.ts#L449) · [`useDisableOrgTeam`](../../../../frontend/src/core/org/hooks.ts#L472) · [`useUpdateOrgTeamGrants`](../../../../frontend/src/core/org/hooks.ts#L488) · [`useOrgTasks`](../../../../frontend/src/core/org/hooks.ts#L521) · [`useOrgTask`](../../../../frontend/src/core/org/hooks.ts#L548) · [`useTaskPreflight`](../../../../frontend/src/core/org/hooks.ts#L561) · [`useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592) · [`useCreateOrgTask`](../../../../frontend/src/core/org/hooks.ts#L814) · [`useClarifyAssignment`](../../../../frontend/src/core/org/hooks.ts#L825) · [`useReworkAssignment`](../../../../frontend/src/core/org/hooks.ts#L843) · [`useSubmitGateDecision`](../../../../frontend/src/core/org/hooks.ts#L861) · [`useAcceptOrgTask`](../../../../frontend/src/core/org/hooks.ts#L879) · [`useCancelOrgTask`](../../../../frontend/src/core/org/hooks.ts#L895) · [`usePostTaskComment`](../../../../frontend/src/core/org/hooks.ts#L911) · [`useOrgScorecardsOverview`](../../../../frontend/src/core/org/hooks.ts#L927) · [`useOrgTeamScorecard`](../../../../frontend/src/core/org/hooks.ts#L941) · [`useOrgRoleScorecard`](../../../../frontend/src/core/org/hooks.ts#L956) · [`useOrgRoleVersions`](../../../../frontend/src/core/org/hooks.ts#L971) · [`useOrgTeamVersions`](../../../../frontend/src/core/org/hooks.ts#L985) · [`useConfirmBusinessOperation`](../../../../frontend/src/core/org/hooks.ts#L1001) · [`useOrgLearningSources`](../../../../frontend/src/core/org/hooks.ts#L1026) · [`useOrgSkills`](../../../../frontend/src/core/org/hooks.ts#L1042) · [`useOrgSkillVersions`](../../../../frontend/src/core/org/hooks.ts#L1055) · [`useOrgLearningProposals`](../../../../frontend/src/core/org/hooks.ts#L1069) · [`useOrgLearningProposal`](../../../../frontend/src/core/org/hooks.ts#L1096) · [`useExtractLearningProposal`](../../../../frontend/src/core/org/hooks.ts#L1110) · [`usePatchLearningProposal`](../../../../frontend/src/core/org/hooks.ts#L1130) · [`useApproveLearningProposal`](../../../../frontend/src/core/org/hooks.ts#L1154) · [`useRejectLearningProposal`](../../../../frontend/src/core/org/hooks.ts#L1191)

**org/workspace-prefs.tsx**

[`useOrgWorkspacePrefs`](../../../../frontend/src/core/org/workspace-prefs.tsx#L109)

### projects

**projects/composer-attach.ts**

[`useStagedProjectAttachments`](../../../../frontend/src/core/projects/composer-attach.ts#L147)

**projects/hooks.ts**

[`useProjects`](../../../../frontend/src/core/projects/hooks.ts#L63) · [`useProjectsConfig`](../../../../frontend/src/core/projects/hooks.ts#L81) · [`useProject`](../../../../frontend/src/core/projects/hooks.ts#L95) · [`useInfiniteProjectThreads`](../../../../frontend/src/core/projects/hooks.ts#L116) · [`useCreateProject`](../../../../frontend/src/core/projects/hooks.ts#L147) · [`usePatchProject`](../../../../frontend/src/core/projects/hooks.ts#L157) · [`useArchiveProject`](../../../../frontend/src/core/projects/hooks.ts#L173) · [`useRestoreProject`](../../../../frontend/src/core/projects/hooks.ts#L183) · [`useDeleteProject`](../../../../frontend/src/core/projects/hooks.ts#L193) · [`useInfiniteProjectDocuments`](../../../../frontend/src/core/projects/hooks.ts#L210) · [`useInfiniteProjectThreadFiles`](../../../../frontend/src/core/projects/hooks.ts#L246) · [`useUploadProjectDocument`](../../../../frontend/src/core/projects/hooks.ts#L280) · [`usePromoteThreadFile`](../../../../frontend/src/core/projects/hooks.ts#L294) · [`useAttachProjectDocument`](../../../../frontend/src/core/projects/hooks.ts#L308) · [`useDeleteProjectDocument`](../../../../frontend/src/core/projects/hooks.ts#L325)

### scheduled-tasks

**scheduled-tasks/events.ts**

[`useThreadScheduledTaskEvents`](../../../../frontend/src/core/scheduled-tasks/events.ts#L126)

**scheduled-tasks/hooks.ts**

[`useScheduledTasks`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L78) · [`useThreadScheduledTasks`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L87) · [`useScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L106) · [`useScheduleToolResultRefresh`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L154) · [`useInView`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L204) · [`useCreateScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L227) · [`useUpdateScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L237) · [`usePauseScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L248) · [`useResumeScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L258) · [`useTriggerScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L279) · [`useDeleteScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L289) · [`useSchedulePreview`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L314)

**scheduled-tasks/run-history.ts**

[`useLatestScheduledTaskRuns`](../../../../frontend/src/core/scheduled-tasks/run-history.ts#L51) · [`useScheduledTaskRunHistory`](../../../../frontend/src/core/scheduled-tasks/run-history.ts#L65)

### semantic

**semantic/hooks.ts**

[`useSemanticDraftWritePending`](../../../../frontend/src/core/semantic/hooks.ts#L90) · [`useSemanticScopeByContext`](../../../../frontend/src/core/semantic/hooks.ts#L156) · [`useSemanticScope`](../../../../frontend/src/core/semantic/hooks.ts#L174) · [`useSemanticUsers`](../../../../frontend/src/core/semantic/hooks.ts#L188) · [`useSemanticCompileModels`](../../../../frontend/src/core/semantic/hooks.ts#L210) · [`useSemanticCompilePlan`](../../../../frontend/src/core/semantic/hooks.ts#L225) · [`useSemanticGovernanceBacklog`](../../../../frontend/src/core/semantic/hooks.ts#L241) · [`useSemanticEmbeddingModels`](../../../../frontend/src/core/semantic/hooks.ts#L262) · [`useSemanticSamplingPolicy`](../../../../frontend/src/core/semantic/hooks.ts#L277) · [`useSemanticIndexStatus`](../../../../frontend/src/core/semantic/hooks.ts#L297) · [`useSemanticVersions`](../../../../frontend/src/core/semantic/hooks.ts#L350) · [`useSemanticVersionDetail`](../../../../frontend/src/core/semantic/hooks.ts#L365) · [`useSemanticReviews`](../../../../frontend/src/core/semantic/hooks.ts#L382) · [`useSemanticReviewsInfinite`](../../../../frontend/src/core/semantic/hooks.ts#L397) · [`useSemanticDraftDiff`](../../../../frontend/src/core/semantic/hooks.ts#L419) · [`useSemanticPendingReviews`](../../../../frontend/src/core/semantic/hooks.ts#L442) · [`useSemanticDraftItems`](../../../../frontend/src/core/semantic/hooks.ts#L462) · [`useSemanticDraftRelationships`](../../../../frontend/src/core/semantic/hooks.ts#L520) · [`useSemanticDraftConflicts`](../../../../frontend/src/core/semantic/hooks.ts#L570) · [`useSemanticCompileJob`](../../../../frontend/src/core/semantic/hooks.ts#L603) · [`useEnsureSemanticScope`](../../../../frontend/src/core/semantic/hooks.ts#L705) · [`useEnsureSemanticDraft`](../../../../frontend/src/core/semantic/hooks.ts#L729) · [`useRebaseSemanticDraft`](../../../../frontend/src/core/semantic/hooks.ts#L743) · [`useStartSemanticCompile`](../../../../frontend/src/core/semantic/hooks.ts#L768) · [`useCancelSemanticCompileJob`](../../../../frontend/src/core/semantic/hooks.ts#L844) · [`useResumeSemanticCompileJob`](../../../../frontend/src/core/semantic/hooks.ts#L849) · [`usePatchSemanticDraftItems`](../../../../frontend/src/core/semantic/hooks.ts#L864) · [`useValidateSemanticMetric`](../../../../frontend/src/core/semantic/hooks.ts#L877) · [`usePreviewSemanticMetric`](../../../../frontend/src/core/semantic/hooks.ts#L886) · [`usePatchSemanticDraftRelationships`](../../../../frontend/src/core/semantic/hooks.ts#L895) · [`useResolveSemanticConflict`](../../../../frontend/src/core/semantic/hooks.ts#L908) · [`useSubmitSemanticReview`](../../../../frontend/src/core/semantic/hooks.ts#L921) · [`useDirectPublishSemanticDraft`](../../../../frontend/src/core/semantic/hooks.ts#L936) · [`usePublishSemanticReview`](../../../../frontend/src/core/semantic/hooks.ts#L953) · [`useRejectSemanticReview`](../../../../frontend/src/core/semantic/hooks.ts#L969) · [`useRollbackSemanticVersion`](../../../../frontend/src/core/semantic/hooks.ts#L982) · [`usePreviewSemanticSearch`](../../../../frontend/src/core/semantic/hooks.ts#L995) · [`useUpdateScopeEmbeddingModel`](../../../../frontend/src/core/semantic/hooks.ts#L1004) · [`useRebuildSemanticIndex`](../../../../frontend/src/core/semantic/hooks.ts#L1029) · [`useUpdateSemanticSamplingPolicy`](../../../../frontend/src/core/semantic/hooks.ts#L1050) · [`useUpdateSemanticHiddenColumns`](../../../../frontend/src/core/semantic/hooks.ts#L1075) · [`useMyFeedbackProposals`](../../../../frontend/src/core/semantic/hooks.ts#L1141) · [`useFeedbackProposals`](../../../../frontend/src/core/semantic/hooks.ts#L1161) · [`useFeedbackProposalDetail`](../../../../frontend/src/core/semantic/hooks.ts#L1185) · [`useCreateFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1202) · [`usePatchFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1283) · [`useRefineFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1290) · [`useAdoptFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1297) · [`useRejectFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1363) · [`useStartFeedbackMiningJob`](../../../../frontend/src/core/semantic/hooks.ts#L1370) · [`useScopeFeedbackMiningJobs`](../../../../frontend/src/core/semantic/hooks.ts#L1384) · [`useFeedbackMiningJob`](../../../../frontend/src/core/semantic/hooks.ts#L1405) · [`useCancelFeedbackMiningJob`](../../../../frontend/src/core/semantic/hooks.ts#L1451)

### settings

**settings/hooks.ts**

[`useLocalSettings`](../../../../frontend/src/core/settings/hooks.ts#L17) · [`useThreadSettings`](../../../../frontend/src/core/settings/hooks.ts#L31)

**settings/user-preferences.ts**

[`useSyncLocalePreference`](../../../../frontend/src/core/settings/user-preferences.ts#L39)

### skills

**skills/hooks.ts**

[`useSkills`](../../../../frontend/src/core/skills/hooks.ts#L7) · [`useEnableSkill`](../../../../frontend/src/core/skills/hooks.ts#L16) · [`useUploadSkillArchive`](../../../../frontend/src/core/skills/hooks.ts#L34)

### streamdown

**streamdown/safe-children.ts**

[`useSafeStreamdownChildren`](../../../../frontend/src/core/streamdown/safe-children.ts#L26) · [`useSafeStreamdownMarkdown`](../../../../frontend/src/core/streamdown/safe-children.ts#L32)

**streamdown/use-katex-styles.ts**

[`useKatexStyles`](../../../../frontend/src/core/streamdown/use-katex-styles.ts#L6)

### subagent-batches

**subagent-batches/hooks.ts**

[`useSubagentBatches`](../../../../frontend/src/core/subagent-batches/hooks.ts#L23) · [`useSubagentBatchItems`](../../../../frontend/src/core/subagent-batches/hooks.ts#L39) · [`useControlSubagentBatch`](../../../../frontend/src/core/subagent-batches/hooks.ts#L68) · [`useRetrySubagentBatchItem`](../../../../frontend/src/core/subagent-batches/hooks.ts#L84)

### subagents

**subagents/hooks.ts**

[`useSubagents`](../../../../frontend/src/core/subagents/hooks.ts#L20) · [`useSubagentOptions`](../../../../frontend/src/core/subagents/hooks.ts#L33) · [`useCreateManagedSubagent`](../../../../frontend/src/core/subagents/hooks.ts#L42) · [`useUpdateManagedSubagent`](../../../../frontend/src/core/subagents/hooks.ts#L52) · [`useDeleteManagedSubagent`](../../../../frontend/src/core/subagents/hooks.ts#L67)

### suggestions

**suggestions/hooks.ts**

[`useSuggestionsConfig`](../../../../frontend/src/core/suggestions/hooks.ts#L5)

### tasks

**tasks/context.tsx**

[`useSubtaskContext`](../../../../frontend/src/core/tasks/context.tsx#L43) · [`useSubtask`](../../../../frontend/src/core/tasks/context.tsx#L53) · [`useUpdateSubtask`](../../../../frontend/src/core/tasks/context.tsx#L58)

### threads

**threads/activity.ts**

[`useThreadActivity`](../../../../frontend/src/core/threads/activity.ts#L282) · [`useMarkThreadRead`](../../../../frontend/src/core/threads/activity.ts#L377)

**threads/archive.ts**

[`useArchiveThread`](../../../../frontend/src/core/threads/archive.ts#L25)

**threads/hooks.ts**

[`useCoalescedStreamMessages`](../../../../frontend/src/core/threads/hooks.ts#L1633) · [`useThreadStream`](../../../../frontend/src/core/threads/hooks.ts#L1947) · [`useThreadHistory`](../../../../frontend/src/core/threads/hooks.ts#L3746) · [`useThreadRuns`](../../../../frontend/src/core/threads/hooks.ts#L3847) · [`useThreadMetadata`](../../../../frontend/src/core/threads/hooks.ts#L3867) · [`useThreadTokenUsage`](../../../../frontend/src/core/threads/hooks.ts#L3897) · [`useBranchThread`](../../../../frontend/src/core/threads/hooks.ts#L3919) · [`useRunDetail`](../../../../frontend/src/core/threads/hooks.ts#L3948)

**threads/list-hooks.ts**

[`useThreads`](../../../../frontend/src/core/threads/list-hooks.ts#L51) · [`useInfiniteThreads`](../../../../frontend/src/core/threads/list-hooks.ts#L285) · [`usePinThread`](../../../../frontend/src/core/threads/list-hooks.ts#L316) · [`useMoveThreadToProject`](../../../../frontend/src/core/threads/list-hooks.ts#L350) · [`useDeleteThread`](../../../../frontend/src/core/threads/list-hooks.ts#L515) · [`useRenameThread`](../../../../frontend/src/core/threads/list-hooks.ts#L576)

**threads/run-status.ts**

[`useThreadRunStatusSync`](../../../../frontend/src/core/threads/run-status.ts#L44) · [`useThreadRunning`](../../../../frontend/src/core/threads/run-status.ts#L63)

### trash

**trash/hooks.ts**

[`useInfiniteTrashDocuments`](../../../../frontend/src/core/trash/hooks.ts#L39) · [`useRestoreDocument`](../../../../frontend/src/core/trash/hooks.ts#L65) · [`usePurgeDocument`](../../../../frontend/src/core/trash/hooks.ts#L80) · [`useEmptyTrash`](../../../../frontend/src/core/trash/hooks.ts#L90)

### uploads

**uploads/hooks.ts**

[`useUploadLimits`](../../../../frontend/src/core/uploads/hooks.ts#L23) · [`useUploadFiles`](../../../../frontend/src/core/uploads/hooks.ts#L36) · [`useUploadedFiles`](../../../../frontend/src/core/uploads/hooks.ts#L54) · [`useDeleteUploadedFile`](../../../../frontend/src/core/uploads/hooks.ts#L65) · [`useUploadFilesOnSubmit`](../../../../frontend/src/core/uploads/hooks.ts#L84)

### workspace-changes

**workspace-changes/hooks.ts**

[`useWorkspaceChanges`](../../../../frontend/src/core/workspace-changes/hooks.ts#L21)

### workspace-files

**workspace-files/hooks.ts**

[`useWorkspaceFilesCatalog`](../../../../frontend/src/core/workspace-files/hooks.ts#L73) · [`useWorkspaceDirectory`](../../../../frontend/src/core/workspace-files/hooks.ts#L123) · [`useWorkspaceFilesGate`](../../../../frontend/src/core/workspace-files/hooks.ts#L171)
