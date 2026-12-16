# 前端插件怎样获得一个页面和一组动作

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户打开扩展地址能看到外壳，正文却提示不可用。先看服务端向当前用户发布了什么，再看这个模块是否成功载入和声明了目标界面。

## 发现与装载

1. [`workspace-content.tsx`](../../../../frontend/src/app/workspace/workspace-content.tsx) 挂载 [`extensions/hooks.ts · ExtensionPageBootstrap`](../../../../frontend/src/core/extensions/hooks.ts#L27)。[`extensions/hooks.ts · useFrontendExtensions`](../../../../frontend/src/core/extensions/hooks.ts#L11) 以用户为条件，使用 frontend-extensions 加 user.id 的查询键。[`extensions/api.ts · fetchFrontendExtensions`](../../../../frontend/src/core/extensions/api.ts#L23) 请求 `GET /api/plugins`，禁止 HTTP 缓存，用 Zod 检查 namespace、entry、module、settings 等字段。
2. [`registry.ts · loadFrontendExtensions`](../../../../frontend/src/core/extensions/registry.ts#L35) 按 transport 处理 inline-v1 和 assets-v1。前者核验已安装模块路径，读取内容，用临时 Blob URL 导入并释放。后者交给 [`asset-module.ts · importAssetModule`](../../../../frontend/src/core/extensions/asset-module.ts#L2)。不支持的 transport、模块不兼容或 surface 描述非法，都可能使特定贡献无法激活。仅安装 Python 包不能证明浏览器交互已经注册。
3. [`registry.ts · activeFrontendExtensions`](../../../../frontend/src/core/extensions/registry.ts#L162)、[`pages.ts · pluginPages`](../../../../frontend/src/core/extensions/pages.ts#L17) 从有效贡献选择页面。[`[surface_id]/page.tsx · ExtensionPage`](../../../../frontend/src/app/workspace/extensions/%5Bnamespace%5D/%5Bsurface_id%5D/page.tsx#L5) 获取两个地址段，传给 [`plugin-page.tsx · PluginPage`](../../../../frontend/src/components/workspace/plugin-page.tsx#L16)。它按 namespace 和 surface.id 同时匹配，处理中间加载和不可用状态，再交 [`plugin-surfaces.tsx`](../../../../frontend/src/components/workspace/plugin-surfaces.tsx) 渲染。

## 页面以外的接入点

- 导航看 [`plugin-navigation.tsx`](../../../../frontend/src/components/workspace/plugin-navigation.tsx)，会话工具栏和操作看 [`conversation-extension-actions.tsx`](../../../../frontend/src/components/workspace/conversation-extension-actions.tsx)、[`thread-extension-actions.tsx`](../../../../frontend/src/components/workspace/thread-extension-actions.tsx)、[`actions.ts · resolveConversationActions`](../../../../frontend/src/core/extensions/actions.ts#L11)。页面入口有效不保证所有动作在当前会话都能运行。
- [`services.ts · bindFrontendServices`](../../../../frontend/src/core/extensions/services.ts#L16) 绑定宿主提供的操作和后端动作。网络入口为 [`Gateway 插件路由`](../../../../backend/app/gateway/routers/plugins.py) 的 `POST /api/plugins/{namespace}/actions/{action_name}`。[`services.ts · conversationText`](../../../../frontend/src/core/extensions/services.ts#L47) 会走可见会话投影。客户端贡献不是服务端授权记录。
- 提及候选见 [`use-mentions.ts`](../../../../frontend/src/core/extensions/use-mentions.ts) 与 [`mentions.ts`](../../../../frontend/src/core/extensions/mentions.ts)。输入的展示文本和结构化元数据必须分开看。[`Agent Teams 安装入口`](../../../../backend/extensions/sources/deerflow-extension-agent-teams/deerflow_extension_agent_teams/__init__.py#L43) 可以作为服务端声明样例，是否启用需要部署配置。

第一处断点放 fetchFrontendExtensions，记录当前 viewer、namespace、transport、surfaceId 和加载错误类型。禁止记录模块私有数据。对照 [`registry.test.ts`](../../../../frontend/tests/unit/core/extensions/registry.test.ts)、[`pages.test.ts`](../../../../frontend/tests/unit/core/extensions/pages.test.ts)、[`actions.dom.test.tsx`](../../../../frontend/tests/unit/core/extensions/actions.dom.test.tsx)、[`mentions.dom.test.ts`](../../../../frontend/tests/unit/core/extensions/mentions.dom.test.ts)。

**要点**　路由、模块装载和动作权限各有独立失败点。

**自测**　猜出某个 namespace 就能显示对应页吗？PluginPage 还会匹配当前已加载贡献中的 surface。
