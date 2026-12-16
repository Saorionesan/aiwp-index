# 从地址栏到工作区首屏

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

输入 `/workspace/chats/new` 时，最早出现的可能是启动遮罩、登录页、改密页或离线提示。先从根 layout 往里走。直接在输入框中加日志可能一次也进不去。

## 服务器选择外壳

```mermaid
flowchart TD
 R[RootLayout] --> T[ThemeProvider 和 WorkspaceEntryProvider]
 T --> W[WorkspaceLayout]
 T --> O[OrgLayout]
 W --> A[AuthenticatedShell]
 O --> A
 A --> L[加载词典和 Suspense]
 L --> U[getServerSideUser]
 U -->|已登录| P[AuthProvider]
 U -->|需要登录或设置| J[redirect]
 U -->|服务不可达| F[GatewayOfflineFallback]
 U -->|配置异常| E[抛出错误]
 P --> V[工作区或组织内容]
 F --> V
```

箭头表示组合与分支。图中的 Provider 是 React 组件。它们不会分别启动服务。两条布局都可以复用同一种外壳，路由切换时内部组件仍可能卸载。

1. [`app/layout.tsx · RootLayout`](../../../../frontend/src/app/layout.tsx#L32) 引入 globals.css，在 html 上设置默认语言与 data-sd-skin，head 中的初始化脚本处理首屏皮肤。ThemeProvider 和 WorkspaceEntryProvider 包住子树。根级没有直接创建 QueryClient 或获取所有业务数据。
2. [`workspace/layout.tsx · WorkspaceLayout`](../../../../frontend/src/app/workspace/layout.tsx#L8) 与 [`org/layout.tsx · OrgLayout`](../../../../frontend/src/app/org/layout.tsx#L17) 都显式使用 force-dynamic，先 await [`server.ts · detectLocaleServer`](../../../../frontend/src/core/i18n/server.ts#L6)。前者把 WorkspaceContent 的构造作为 renderContent 传给 [`authenticated-shell.tsx · AuthenticatedShell`](../../../../frontend/src/components/auth/authenticated-shell.tsx#L23)，后者传组织专属布局。这里的 renderContent 在服务端调用。
3. [`authenticated-shell.tsx · AuthenticatedContent`](../../../../frontend/src/components/auth/authenticated-shell.tsx#L47) 等待 [`server.ts · getServerSideUser`](../../../../frontend/src/core/auth/server.ts#L22) 的带 tag 结果，再决定 redirect、抛错、正常内容或 GatewayOfflineFallback。Suspense 的 fallback 在子树尚未就绪时有用，业务失败的处理仍由具体分支负责。详细矩阵见 [身份分册](../modules/identity.md)。
4. [`workspace-content.tsx · WorkspaceContent`](../../../../frontend/src/app/workspace/workspace-content.tsx#L32) 取 sidebar_state Cookie，组合查询、指标、模型、知识、业务、组织、浏览器、个人偏好等边界。内层还有启动协调、在线状态、插件启动、侧栏、顶层提示和设置宿主。组织页采用自己的 OrgWorkspaceProvider 与 OrgShell。不能假设工作区所有弹窗在组织页也挂载。
5. 普通聊天布局 [`[thread_id]/layout.tsx · ChatLayout`](../../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/layout.tsx#L15) 引入对话样式并挂 [`chat-providers.tsx · ChatProviders`](../../../../frontend/src/components/workspace/chats/chat-providers.tsx#L8)。四层依次是 SubtasksProvider、ArtifactsProvider、BrowserViewProvider 和 PromptInputProvider。[`[thread_id]/page.tsx · WorkspaceChatPage`](../../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/page.tsx#L3) 只把控制权交给 [`chat-page.tsx · ChatPage`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L109)。
6. ChatPage 再从当前线程向下提供会话指标、ThreadContext 和 SidecarProvider。[`chat-box.tsx · ChatBoxContent`](../../../../frontend/src/components/workspace/chats/chat-box.tsx#L132) 处理主体与右栏。DataQueryObserverProvider 位于消息区域，输入、消息和右栏各自读取上游状态，避免从 DOM 反查业务数据。

## 哪一层在客户端运行

看 [`workspace/layout.tsx`](../../../../frontend/src/app/workspace/layout.tsx) 中的 async function 与 [`chat-providers.tsx`](../../../../frontend/src/components/workspace/chats/chat-providers.tsx) 顶部 `"use client"`。前者在服务端读取本次请求信息。后者建立可以使用 Hook 和事件的客户端边界。客户端组件也可能有首屏 HTML，浏览器接管它时才绑定事件和 Effect。一个未写指令的文件如果由客户端模块导入，也可能进入客户端依赖树。索引只标文件声明，不据此推断实际产物大小。

React 在同一棵树中的相同位置可以保留组件状态，key 变化和条件卸载会打断这段生命周期。典型例子是 [`layout-shell.tsx · DataSourcesLayoutShell`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx#L16)。普通列表与详情都挂 DataSourcesWorkspace，语义子路由则只输出 children。切换来源和切到语义页对工作台状态的影响不同。

## 首屏就绪和后续刷新

[`workspace-entry-provider.tsx · WorkspaceEntryProvider`](../../../../frontend/src/components/workspace-startup/workspace-entry-provider.tsx#L47) 协调进入工作区时的可见状态。[`workspace-entry-bootstrap.tsx · WorkspaceEntryBootstrap`](../../../../frontend/src/components/workspace-startup/workspace-entry-bootstrap.tsx#L14) 在客户端布局 Effect 调 begin，首次接管前仍能显示 WorkspaceSplash。[`workspace-entry-ready.tsx · WorkspaceEntryReady`](../../../../frontend/src/components/workspace-startup/workspace-entry-ready.tsx#L39) 接受页面给出的 pending，跟踪到 CompleteEntry。它在当前仍有活跃首读请求时继续等候，随后用 requestAnimationFrame 在下一帧再确认。遇到遮罩一直显示时，先核对当前路由有没有就绪报告、哪条查询仍在 pending，再看服务端鉴权分支。

[`workspace-sidebar.tsx · WorkspaceSidebar`](../../../../frontend/src/components/workspace/workspace-sidebar.tsx#L31) 同时使用 useWorkspaceNavigation、useThreadActivity 和 useThreadRunStatusSync。移动端抽屉是否展开、桌面侧栏是否可见会影响同步条件。[`workspace-modules-hub.tsx`](../../../../frontend/src/components/workspace/workspace-modules-hub.tsx) 组装模块，[`workspace-settings-deep-link.tsx`](../../../../frontend/src/components/workspace/workspace-settings-deep-link.tsx) 负责设置深链。模块入口不一定是单独的 page.tsx。

调试从浏览器看文档请求与客户端请求，再回 Next 服务端断点。[`workspace-entry.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace-startup/workspace-entry.dom.test.tsx) 可核实冷启动表现。所有 page 和 layout 请查 [路由表](../appendices/routes.md)。
