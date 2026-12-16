# AIWP 前端技术架构与源码阅读指南

**适合第一次进入仓库的 Java Web 开发者**　核对日期为 2026-12-16。当前分支 `v4_newDataAgent`，提交 `b6af55950ad9`。从实际代码、配置、锁文件和测试独立整理。正文中的用户、会话、工单和数据是教学示例，不代表真实系统的访问记录。

[一页全景](#overview) · [学习路线](#learn) · [技术栈与源码地图](#structure) · [本地启动](#runtime) · [React 读法](#react) · [首屏与身份](#shell) · [一次聊天](#chat) · [业务确认案例](#business) · [排障](#debug) · [完整目录](#index)

<a id="overview"></a>

## 1　先跟一个用户动作

员工在首页输入“查一下我负责的未关闭工单”，进入聊天后确认发送。**首页保存草稿，聊天页组织本次请求，SDK 消费运行事件，业务卡再按资源 ID 读取详情。** 如果你在首页搜索 runs/stream，或者在卡片组件里寻找远端工单 URL，都会错过真正的调用方。

```mermaid
flowchart TD
 U[浏览器与 React 组件] --> N[Nginx 2026]
 N -->|页面和资源| F[Next.js 3000]
 N -->|普通 API| G[Gateway 8001]
 N -->|重写聊天 API 前缀| G
 F -->|服务端身份和页面准备| G
 G --> A[内嵌运行时及业务服务]
 A --> D[(应用数据 图状态 文件)]
 A --> X[模型 远端业务 知识或数据源]
```

箭头表示请求方向，响应沿原连接返回。页面路由和服务端渲染在 Next.js 进程，交互逻辑在浏览器。常用统一入口下，普通业务请求与聊天流经 Nginx 到 Gateway。Next.js 也能单独开发和处理本地 Route Handler。[`nginx.local.conf`](../../../docker/nginx/nginx.local.conf)、[`next.config.js`](../../../frontend/next.config.js)、[`config/index.ts`](../../../frontend/src/core/config/index.ts) 是查路径的三处依据。

|看到的现象|先从这里开始|
|---|---|
|首次进入页面一直显示启动画面|[`authenticated-shell.tsx · AuthenticatedContent`](../../../frontend/src/components/auth/authenticated-shell.tsx#L47) 和 [`workspace-entry-ready.tsx · CompleteEntry`](../../../frontend/src/components/workspace-startup/workspace-entry-ready.tsx#L14)|
|点击发送没有网络请求|[`输入框提交`](../../../frontend/src/components/workspace/input-box.tsx#L1779) → [`页面提交`](../../../frontend/src/components/workspace/chats/chat-page.tsx#L431) → [`发送函数`](../../../frontend/src/core/threads/hooks.ts#L2896)|
|Network 有消息，页面没有|[`message-order.ts · mergeMessages`](../../../frontend/src/core/threads/message-order.ts#L211) 与 [`message-list.tsx · MessageList`](../../../frontend/src/components/workspace/messages/message-list.tsx#L385)|
|业务操作仍在等待确认|[`business-cards.tsx · BusinessOperationCard`](../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 核验 operation_id、thread_id、run_id、revision|
|知道 URL，找不到页面实现|[页面与布局索引](appendices/routes.md)，留意重导出、空页面和共享布局|
|只知道 Gateway 路径|[前后端请求对照](appendices/requests.md)，按资源名查调用点和后端方法|

<a id="learn"></a>

## 2　按时间选择读法

|可用时间|阅读顺序|能独立完成的检查|
|---|---|---|
|半小时|第 1、3、6 节，再读第 7 节时序图|画出浏览器、Next、Nginx 和 Gateway，说出 SSR 请求为什么可能不出现在浏览器面板|
|半天|第 5 至 8 节 → [IDE 跟读](walkthroughs/chat.md) → [消息分组](core/messages.md) → [工单转派](walkthroughs/tickets.md)|找出输入、线程 ID、首帧、重连、卡片和终态分别在哪里处理|
|准备接小需求|[缓存与并发](core/state.md) → [新增只读展示](walkthroughs/change.md) → [样式和多语言](core/presentation.md) → [测试入口](appendices/testing.md)|决定需要改动的文件，能设计越权、空结果、重复提交和切换用户的验证|

初读时建议同时打开 IDE 和浏览器。每查一个界面现象，分别回答“谁创建这个状态”“哪段代码写入它”“切换线程、用户或刷新时它怎样失效”。

<a id="structure"></a>

## 3　从仓库定位技术栈与代码归属

[`package.json`](../../../frontend/package.json) 声明包名 deer-flow-frontend，[`brand.ts`](../../../frontend/src/core/brand.ts) 定义展示品牌 IntegerAI。[`pnpm-lock.yaml`](../../../frontend/pnpm-lock.yaml) 锁定本基线的 Next.js 16.3.8、React 19.2.4、TypeScript 5.9.3、TanStack React Query 5.90.20、LangGraph SDK 1.6.0 和 Tailwind CSS 4.1.18。版本是当前 checkout 的信息。遇到 SDK 选项和运行表现不符时，先确认依赖解析结果。

```mermaid
flowchart TD
 A[src/app 页面与布局] --> B[components 业务组件]
 A --> C[core 领域模块]
 B --> D[ui 与 ai-elements]
 B --> C
 C --> Q[TanStack Query 和 React 状态]
 C --> S[LangGraph SDK]
 C --> Z[REST 与 Zod 校验]
 B --> P[样式 词典 浏览器接口]
```

箭头为常见导入或使用关系。图中省略了交叉调用。路由本身也可能有客户端状态和调用，core 内也有 React Provider。实际入口看 import、导出和调用点，不要按目录深度分配服务。

|位置|承担什么|第一次建议打开|
|---|---|---|
|[`src/app`](../../../frontend/src/app)|App Router 的地址、布局、重定向、Route Handler 与部分页面逻辑|[`workspace/layout.tsx`](../../../frontend/src/app/workspace/layout.tsx) 和 [`[thread_id]/page.tsx`](../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/page.tsx)|
|[`components/workspace`](../../../frontend/src/components/workspace)|工作区组件、输入框、消息、设置、业务页面和详情面板|[`chat-page.tsx`](../../../frontend/src/components/workspace/chats/chat-page.tsx) 与 [`chat-box.tsx`](../../../frontend/src/components/workspace/chats/chat-box.tsx)|
|[`components/org`](../../../frontend/src/components/org)|组织单元、团队、任务、学习与复盘|[`tasks-workspace.tsx`](../../../frontend/src/components/org/tasks-workspace.tsx)|
|[`components/ui`](../../../frontend/src/components/ui)、[`components/ai-elements`](../../../frontend/src/components/ai-elements)|基础交互组件与聊天控件|[`prompt-input.tsx`](../../../frontend/src/components/ai-elements/prompt-input.tsx)|
|[`src/core`](../../../frontend/src/core)|资源请求、公共类型、领域判断、缓存和 Hook|[`projects/api.ts`](../../../frontend/src/core/projects/api.ts)、[`projects/hooks.ts`](../../../frontend/src/core/projects/hooks.ts)、[`threads/hooks.ts`](../../../frontend/src/core/threads/hooks.ts)|
|[`styles`](../../../frontend/src/styles)、[`core/i18n`](../../../frontend/src/core/i18n)|视觉变量、按路由收集的样式、语言和业务提示|[`globals.css`](../../../frontend/src/styles/globals.css)、[`workspace-provider.tsx`](../../../frontend/src/core/i18n/workspace-provider.tsx)|
|[`src/hooks`](../../../frontend/src/hooks)、[`src/lib`](../../../frontend/src/lib)|快捷键、移动布局、输入法和共用函数|[`use-global-shortcuts.ts`](../../../frontend/src/hooks/use-global-shortcuts.ts)、[`ime.ts`](../../../frontend/src/lib/ime.ts)|
|[`tests`](../../../frontend/tests)、[`scripts`](../../../frontend/scripts)|纯函数和 DOM 测试、浏览器测试、契约同步与构建检查|[`rstest.config.ts`](../../../frontend/rstest.config.ts)、[`playwright.config.ts`](../../../frontend/playwright.config.ts)|

`@/core/threads` 从哪里来？[`tsconfig.json`](../../../frontend/tsconfig.json) 将 @/* 映射到 src/*。目录导入先打开 index.ts 看导出，再跳到真正定义。遇到 `import type` 代表只使用类型信息，不应从它推断浏览器会执行该模块。有关模块归属见 [领域和 Hook 索引](appendices/hooks.md)。

<a id="runtime"></a>

## 4　启动路径和调试前提

以下是读者在隔离开发环境可用的命令。本次只运行定向测试和文档检查，未启动应用。新仓库先按 [`Makefile`](../../../Makefile) 准备环境。已有配置不要重复初始化。

```bash
# 仓库根目录
make check
make config
make install
# 准备本地可用的模型和隔离存储后执行
make dev
```

[`check.py`](../../../scripts/check.py) 检查 Node.js 22 以上、pnpm、uv、Nginx 等，[`package.json`](../../../frontend/package.json) 固定 pnpm 10.26.2。[`serve.sh`](../../../scripts/serve.sh) 拉起本地各服务。服务端启动可能涉及数据库初始化，应使用隔离数据。预期从 `http://localhost:2026` 进入。统一入口打不开时先看仓库根 logs/frontend.log、logs/gateway.log 和代理状态。

只需开发页面时，从 frontend 目录使用 `pnpm dev`。[`dev.mjs`](../../../frontend/scripts/dev.mjs) 默认 webpack，可用 DEER_FLOW_DEV_BUNDLER 选择 turbo。仅启动前端不产生登录服务和模型。已有 Gateway 时可核对 3000 直连的重写配置，纯组件测试可不启动 Nginx、模型、数据库与远端应用。生产镜像使用 [`Dockerfile`](../../../frontend/Dockerfile) 的 standalone 与 node server.js，和开发脚本是不同入口。

|地址来源|决定位置|注意事项|
|---|---|---|
|页面服务端获取用户|[`gateway-config.ts · getGatewayConfig`](../../../frontend/src/core/auth/gateway-config.ts#L12)|内部地址默认回环 8001。容器里要从 Next 进程视角判断可达性|
|浏览器 REST|[`config/index.ts · getBackendBaseURL`](../../../frontend/src/core/config/index.ts#L16)|无公共覆盖时用相对路径 /api/…|
|聊天 SDK|[`config/index.ts · getLangGraphBaseURL`](../../../frontend/src/core/config/index.ts#L26)|默认当前 origin 加 /api/langgraph，经代理去掉多余的 langgraph 层|
|静态演示|[`static-mode.ts`](../../../frontend/src/core/static-mode.ts) 与 [`proxy.ts`](../../../frontend/src/proxy.ts)|静态模式、模拟数据和实际认证是不同条件。根页的公开内容开关另见 [`brand.ts · PUBLIC_CONTENT_ENABLED`](../../../frontend/src/core/brand.ts#L9)|

详细的重写、构建和本地 API 见 [运行环境](core/runtime.md)。

<a id="react"></a>

## 5　先用一个普通查询学会读 React

假设要给项目页添加“会话更新时间”。入口为 `/workspace/projects/[id]`。[`项目页`](../../../frontend/src/app/workspace/projects/%5Bid%5D/page.tsx#L72) 取得 projectId 后读主资源，再决定何时加载会话。

### 5.1 一个 Hook 返回的不是一行数据库记录

[`projects/hooks.ts · useProject`](../../../frontend/src/core/projects/hooks.ts#L95) 的精简摘录，省略代码注释。

```tsx
export function useProject(id: string) {
  return useQuery<Project>({
    queryKey: [...PROJECTS_QUERY_KEY, "detail", id],
    queryFn: () => getProject(id),
    retry: false,
    enabled: !isStaticWebsiteOnly(),
  });
}
```

`id: string` 表达编译期参数，`useQuery<Project>` 告诉 TypeScript 预期数据类型。queryKey 用于查缓存，queryFn 是可被调度的请求函数，enabled 表示当前是否可自动执行。组件拿到的还有加载、失败、刷新等状态。把它当成同步 Service 方法，会在第一次渲染时误用尚不存在的 data。

[`projects/api.ts · getProject`](../../../frontend/src/core/projects/api.ts#L121) 发出 `GET /api/projects/{project_id}`。[`projects.py · get_project`](../../../backend/app/gateway/routers/projects.py#L149) 按当前用户查项目，不可见和不存在均可为 404。当前 Hook 禁用重试，页面可及时切换为未找到状态。成功再读 [`projects/hooks.ts · useInfiniteProjectThreads`](../../../frontend/src/core/projects/hooks.ts#L116)，将查询对象作为 props 传给 [`project-threads-section.tsx · ProjectThreadsSection`](../../../frontend/src/components/workspace/projects/project-threads-section.tsx#L14)。子组件展开 pages 并渲染，分页不需要每条会话发一个请求。

### 5.2 把熟悉的概念换成这里的执行方式

|项目中遇到的问题|React 或 Next 概念|对 Java 开发者的提醒|
|---|---|---|
|URL 参数在哪里进入代码|App Router 动态段、useParams|类似路径变量。页面组件负责渲染，真正的 HTTP 资源授权仍在 Gateway|
|父组件如何交给子组件数据|Props 与 JSX|传入查询、值或回调。回调只有在某个交互或生命周期触发时才执行|
|同一页面为什么多次进入函数|Render 和 useState|渲染按当前状态计算 UI，不能每次渲染都直接写网络或启动定时器|
|异步响应回来时已切线程怎么办|useRef、useEffect 和清理函数|[`页面提交代次`](../../../frontend/src/components/workspace/chats/chat-page.tsx#L424) 检查是否仍是原范围，AbortController 负责可取消请求|
|下层如何取得当前用户或资源|Context 与 Provider|类似作用域依赖。它取决于组件树、生命周期和最近的提供者，不能承担服务端鉴权|
|为什么要有 useMemo 和 useCallback|派生值、函数引用复用|用于减少重复计算和稳定依赖。它们不能保证一个写操作恰好执行一次|
|为什么有 Query 和 Mutation 两种入口|读取和变更|同一业务对象可被多个页面观察。修改成功后要更新或失效对应键|
|为什么页面已经出现但按钮还未响应|服务器渲染与 Hydration|首屏 HTML 与浏览器接管是两个时刻。需要区分服务器和浏览器断点|

### 5.3 状态为什么没有放在一个地方

[`query-client-provider.tsx`](../../../frontend/src/components/query-client-provider.tsx) 在模块层创建 QueryClient。项目详情、模型、知识库等可按资源复用缓存。输入框文本、对话框是否打开可留在组件。连续事件和历史主要由 SDK 与 [`threads/hooks.ts · useThreadStream`](../../../frontend/src/core/threads/hooks.ts#L1947) 协作。[`settings/hooks.ts · useLocalSettings`](../../../frontend/src/core/settings/hooks.ts#L17) 还通过 useSyncExternalStore 订阅外部设置。把这些数据强行合成一份 store 会掩盖真实的恢复来源。

例如切换账号，[`data-sources/cache-boundary.tsx · DataSourceCacheBoundary`](../../../frontend/src/core/data-sources/cache-boundary.tsx#L16) 清理旧查询，并按用户和角色重挂本地状态。[`business-center/cache-boundary.tsx · BusinessCenterCacheBoundary`](../../../frontend/src/core/business-center/cache-boundary.tsx#L31) 会观察是否真的发生账号或角色切换。不能假设所有 Query Key 都已经含用户 ID。看 [状态速查](appendices/state.md) 的实际范围。

<a id="shell"></a>

## 6　打开页面后，谁决定能否进入

```mermaid
sequenceDiagram
 participant U as 浏览器
 participant N as Next 服务端
 participant G as Gateway
 participant C as 客户端组件
 U->>N: 请求工作区页面
 N->>N: 解析布局 语言和主题
 N->>G: 含会话时读取当前用户
 G-->>N: 身份或错误
 alt 已登录
  N-->>U: 带初始用户的页面
  U->>C: Hydration
  C->>G: 当前页面需要的资源
  C->>C: 首次读取完成并关闭遮罩
 else 需要登录或改密
  N-->>U: 重定向
 else 网关暂不可达
  N-->>U: 离线回退
 end
```

图略去 Nginx、无 Cookie 时的 setup-status、静态身份和配置异常。浏览器 Network 看不到由 Next 自身发往内部 Gateway 的全部请求。

1. [`app/layout.tsx · RootLayout`](../../../frontend/src/app/layout.tsx#L32) 提供主题、皮肤初始化和首次进入协调。根路径 [`app/page.tsx · LandingPage`](../../../frontend/src/app/page.tsx#L16) 在当前公开站点常量关闭时重定向至 /workspace。
2. [`workspace/layout.tsx · WorkspaceLayout`](../../../frontend/src/app/workspace/layout.tsx#L8) 与 [`org/layout.tsx · OrgLayout`](../../../frontend/src/app/org/layout.tsx#L17) 在服务端取 locale，进入 [`authenticated-shell.tsx · AuthenticatedShell`](../../../frontend/src/components/auth/authenticated-shell.tsx#L23)。getServerSideUser 的结果 tag 决定认证、初始化、改密、停用、登录或离线。[`proxy.ts`](../../../frontend/src/proxy.ts) 用来限制演示路由，并不接管上述所有登录逻辑。
3. [`workspace-content.tsx · WorkspaceContent`](../../../frontend/src/app/workspace/workspace-content.tsx#L32) 挂查询及各业务范围的边界，再挂侧栏、提示、设置和扩展。[`workspace-nav-chat-list.tsx · useWorkspaceNavigation`](../../../frontend/src/components/workspace/workspace-nav-chat-list.tsx#L45) 根据可用功能生成入口。看不到界面时先对比权限、功能和实际布局。
4. [`workspace-entry-bootstrap.tsx · WorkspaceEntryBootstrap`](../../../frontend/src/components/workspace-startup/workspace-entry-bootstrap.tsx#L14) 触发进入流程，[`workspace-entry-ready.tsx · CompleteEntry`](../../../frontend/src/components/workspace-startup/workspace-entry-ready.tsx#L14) 在页面未明确 pending 且活跃观察者没有首次读取时，等下一帧再确认。已有数据的后台刷新不会自动成为全部页面的启动阻塞。
5. 浏览器里的 [`fetcher.ts · fetch`](../../../frontend/src/core/api/fetcher.ts#L64) 对写请求补充可用的 CSRF 头，包含 Cookie。401 和账户生命周期 403 的处理与普通业务拒绝不同。具体见 [请求边界](core/network.md)。隐藏某个入口并不能防止直接请求 API。

<a id="chat"></a>

## 7　一次聊天从按键到显示最终答案

### 7.1 用五个标识抓住本轮

|标识|谁产生|在哪里有用|
|---|---|---|
|userId，示意 u-demo|认证结果和 [`AuthProvider.tsx`](../../../frontend/src/core/auth/AuthProvider.tsx)|用户资源、预期身份、模型目录与本地草稿范围|
|thread_id，示意 th-demo|[`use-thread-chat.ts · useThreadChat`](../../../frontend/src/components/workspace/chats/use-thread-chat.ts#L32) 对 new 产生候选 UUID，服务器确认线程|URL、项目、历史、文件和多次 Run|
|humanMessageId，示意 local-human-h1|[`客户端发送`](../../../frontend/src/core/threads/hooks.ts#L2925)|乐观占位与消息回显。附加 __user 的人类消息会做身份归一化|
|run_id，示意 run-1|Gateway 接纳后从响应头或事件获得|续接、停止、反馈、用量、操作与运行详情|
|tool_call_id，示意 call-1|结构化工具请求与工具结果关联|步骤、消息分组与卡片。业务结果有独立 execution_id、query_id 或 operation_id|

### 7.2 先看页面怎样拼起来

[`[thread_id]/layout.tsx`](../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/layout.tsx) → [`chat-providers.tsx · ChatProviders`](../../../frontend/src/components/workspace/chats/chat-providers.tsx#L8) → [`[thread_id]/page.tsx`](../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/page.tsx) → [`chat-page.tsx · ChatPage`](../../../frontend/src/components/workspace/chats/chat-page.tsx#L109)。布局提供子任务、成果、浏览器视图和输入上下文，页面协调模型、知识库、项目与数据分析。[`chat-box.tsx · ChatBoxContent`](../../../frontend/src/components/workspace/chats/chat-box.tsx#L132) 负责主区域与右栏，[`input-box.tsx`](../../../frontend/src/components/workspace/input-box.tsx) 负责编辑，[`message-list.tsx`](../../../frontend/src/components/workspace/messages/message-list.tsx) 渲染消息。

首页 [`startChat`](../../../frontend/src/components/workspace/workspace-home.tsx#L486) 保存草稿和可选范围，然后导航。新路径 /workspace/chats/new 的 new 是状态标记。传给 useThreadStream 的 threadId 可能仍为空，displayThreadId 已经是目标线程。[`显示身份`](../../../frontend/src/core/threads/hooks.ts#L1962) 让用户第一条消息在 new 被替换成真实路径时保持顺序。

### 7.3 把一次发送拆成三条线

```mermaid
sequenceDiagram
 participant I as InputBox
 participant P as ChatPage
 participant H as useThreadStream
 participant S as SDK
 participant G as Gateway
 participant V as MessageList
 I->>P: 提交草稿与引用
 P->>H: 当前范围检查后发送
 H-->>V: 先显示乐观输入
 H->>G: 上传与模型或分析预检
 H->>S: thread.submit
 S->>G: POST runs/stream
 G-->>S: 创建响应与运行 ID
 S-->>H: onCreated
 H-->>P: onStart 更新 URL
 loop 消息和节点更新
  G-->>S: SSE
  S-->>H: SDK 消息与项目回调
  H-->>V: 合并并分组
 end
 H-->>P: onFinish 或 onError
```

图把输入准备、网络执行和显示放在一起。附件、预检与是否需要创建线程由当前条件决定。onCreated 可以早于任何可见的助手文本。

|次序|源码跳转与状态变化|
|---|---|
|① 输入|[`输入框`](../../../frontend/src/components/workspace/input-box.tsx#L1779) 阻止重复提交、压缩和正在加载的引用。收集文本、文件、技能和聊天引用。对应草稿由 onSent 清理|
|② 选范围|[`ChatPage.handleSubmit`](../../../frontend/src/components/workspace/chats/chat-page.tsx#L431) 捕获知识快照、项目与提交代次。项目聊天可先调用 [`threads/api.ts · createThread`](../../../frontend/src/core/threads/api.ts#L137)，等待后再次确认仍属于同一界面|
|③ 本地回显|[`sendMessage`](../../../frontend/src/core/threads/hooks.ts#L2896) 记住发送前的历史与当前人类消息 ID，构造乐观消息。onSend 可关闭欢迎态，不代表 Run 已经创建|
|④ 提交准备|[`uploads/api.ts · uploadFiles`](../../../frontend/src/core/uploads/api.ts#L126) 上传新文件，[`thread-settings.ts · prepareModelRun`](../../../frontend/src/core/model-connections/thread-settings.ts#L45) 核对选中模型和设置修订，[`prepare-run.ts · prepareDataAnalysisRun`](../../../frontend/src/core/data-agent/prepare-run.ts#L112) 按需验证绑定。预检错误应保留可重试的输入|
|⑤ 正式提交|[`threads/hooks.ts · buildThreadSubmitMessages`](../../../frontend/src/core/threads/hooks.ts#L260) 和 [`threads/hooks.ts · buildRunContext`](../../../frontend/src/core/threads/hooks.ts#L306) 准备消息和参数，调用 thread.submit。普通发送和需要等知识范围准入的发送清理草稿时机不同|
|⑥ 浏览器到 Gateway|[`api-client.ts · createCompatibleClient`](../../../frontend/src/core/api/api-client.ts#L454) 包装 RunsClient，[`stream-mode.ts · forceChatRunStreamOptions`](../../../frontend/src/core/api/stream-mode.ts#L88) 处理模式。`POST /api/langgraph/threads/th-demo/runs/stream` 经代理到 [`thread_runs.py · stream_run`](../../../backend/app/gateway/routers/thread_runs.py#L982)|
|⑦ 接纳和页面身份|SDK 解析 Content-Location 后触发 [`onCreated`](../../../frontend/src/core/threads/hooks.ts#L2229)，写入运行标识和列表，[`页面 onStart`](../../../frontend/src/components/workspace/chats/chat-page.tsx#L322) 更新地址和新线程标志|
|⑧ 流式显示|SDK 组装消息片段，[`stream-state.ts · reduceThreadStateUpdates`](../../../frontend/src/core/threads/stream-state.ts#L103) 合并标题、成果、todos、goal 等。[`自定义事件`](../../../frontend/src/core/threads/hooks.ts#L2348) 另处理业务提议、浏览器交接、子任务和重试提示|
|⑨ 历史与排序|[`threads/hooks.ts · useThreadHistory`](../../../frontend/src/core/threads/hooks.ts#L3746) 取持久消息，[`message-order.ts · mergeMessages`](../../../frontend/src/core/threads/message-order.ts#L211) 对齐历史、当前流与乐观副本，按需要修复提交时或重开的消息顺序|
|⑩ 结束|[`onFinish`](../../../frontend/src/core/threads/hooks.ts#L2512)、[`onError`](../../../frontend/src/core/threads/hooks.ts#L2460) 处理不同结果。检查已读、列表、用量、业务卡和输入恢复。最终状态仍可从 [`thread_runs.py · get_run`](../../../backend/app/gateway/routers/thread_runs.py#L1246) 读取|

### 7.4 读一份简化请求和响应

以下是教学快照。为便于对照代码省略模型名、额外元数据和认证信息。真实请求的 ID 使用实际响应值。

```json
{
  "assistant_id":"lead_agent",
  "input":{"messages":[{"type":"human","id":"local-human-h1","content":[{"type":"text","text":"列出工作区文件"}],"additional_kwargs":{}}]},
  "stream_mode":["messages-tuple","updates","custom"],
  "on_disconnect":"continue"
}
```

[`项目提交`](../../../frontend/src/core/threads/hooks.ts#L3132) 给 SDK 的 streamResumable=true 会先影响 SDK 对 onDisconnect 的默认选择，随后才被本项目的 sanitizeRunStreamOptions 删除。用户关闭标签页后任务仍可能运行。后端在请求缺少该字段时使用的默认值与这里实际传出的 continue 可以不同。详见 [SDK 转换顺序](core/stream.md)。

```text
event: metadata
data: {"run_id":"run-1","thread_id":"th-demo"}
id: 1797408000000-0

event: end
data: null

```

两帧之间省略了模型、工具与状态消息。服务端 [`services.py · sse_consumer`](../../../backend/app/gateway/services.py#L2860) 负责生成 SSE，SDK 处理消息。用户没有看见回复时分别确认响应头、帧和最终 MessageList 数据。end 只表示流边界，业务成功还要看实际资源。

### 7.5 为什么刷新后顺序仍然正确

```mermaid
flowchart TD
 H[历史分页] --> M[按消息身份合并]
 S[SDK 当前消息] --> M
 O[乐观占位] --> M
 M --> Q[提交锚点与可信序号]
 Q --> G[稳定消息分组]
 G --> T[普通文字与推理]
 G --> C[工具和业务卡片]
 G --> A[成果与引用]
```

图中箭头都是前端派生，不会因为重新分组而执行工具。[`message-order.ts · messageIdentity`](../../../frontend/src/core/threads/message-order.ts#L41) 处理工具 ID 和人类消息后缀。[`derived-state.ts · deriveStableMessageGroups`](../../../frontend/src/core/messages/derived-state.ts#L89) 尽量复用稳定组，再由 [`virtual-message-list.tsx · VirtualMessageList`](../../../frontend/src/components/workspace/messages/virtual-message-list.tsx#L69) 处理长列表。相同文本的两次用户输入可以拥有不同 ID。不能按文字去重。

- **重连**　同标签页有 lg:stream 指针时交 SDK。没有指针但读到活跃 Run 时，[`主动续接`](../../../frontend/src/core/threads/hooks.ts#L2589) 尝试 join。两者要避免同时连接。
- **缺口**　[`恢复分支`](../../../frontend/src/core/api/api-client.ts#L360) 先比对 run_id，读取持久图状态，必要时补回刚提交的输入，再从保留游标续读。恢复时可以看见 values，即使初始聊天流移除了持续的 values 模式。
- **取消**　[`threads/hooks.ts · stopThreadAndInvalidateCaches`](../../../frontend/src/core/threads/hooks.ts#L1873) 与 [`取消包装`](../../../frontend/src/core/api/api-client.ts#L524) 区分运行已经结束和其他冲突。不能从按钮变成可点击推断服务端已停止。
- **重跑**　重新生成与编辑重跑会使用服务端准备接口的输入和检查点，需核对被替代的消息与本轮范围。查 [聊天断点实操](walkthroughs/chat.md)。

<a id="business"></a>

## 8　完整案例，查工单后转派给小王

假定企业系统已经配置可用的工单查询和转派能力，u-demo 当前登录、能读写工单 T-17，源系统可以唯一识别小王。该例说明通用业务 UI，不假定仓库里已经绑定某套客户系统。

**管理员准备。** 从 [`business-systems/layout.tsx`](../../../frontend/src/app/workspace/admin/business-systems/layout.tsx) 打开系统管理，[`business-center/hooks.ts · useBusinessGate`](../../../frontend/src/core/business-center/hooks.ts#L166) 检查 ready、角色、读写可用性和契约版本。在 [`http-operations-view.tsx`](../../../frontend/src/components/workspace/business-center/http-operations-view.tsx) 定义接口或通过 OpenAPI 导入，在 [`tools-view.tsx`](../../../frontend/src/components/workspace/business-center/tools-view.tsx) 核对派生能力和版本。[`grants-view.tsx`](../../../frontend/src/components/workspace/business-center/grants-view.tsx) 处理用户授权。员工可能还需要自己的连接凭据。HTTP 定义、已发布工具和运行中的执行记录要分开看。

**第一轮读取。** 用户在 th-demo 提交“查我负责的未关闭工单”。消息进入后台后，[`runtime.py · awrap_tool_call`](../../../backend/app/aiwp/business/runtime.py#L517) 和 [`service.py · read`](../../../backend/app/aiwp/business/service.py#L684) 决定能否调用源系统。浏览器收到一个 business_read 定位，假设 execution_id=exec-17。[`tool-artifact.ts · businessArtifactOf`](../../../frontend/src/core/business-center/tool-artifact.ts#L21) 识别种类，[`business-cards.tsx · BusinessReadCard`](../../../frontend/src/components/workspace/messages/business-cards.tsx#L237) 再调用 useBusinessExecution 读取详情。行预览、完整性和覆盖范围决定能否声称“只有一张”。

**第二轮提出写入。** 用户要求转派。后台冻结变更，[`自定义事件分支`](../../../frontend/src/core/threads/hooks.ts#L2384) 按当前用户和线程记录 operation_id。页面刷新时，[`business-center/hooks.ts · useThreadBusinessOperations`](../../../frontend/src/core/business-center/hooks.ts#L128) 从线程 state 的中断恢复候选。卡片仍要去取最新操作详情。

**用户决定。** [`business-cards.tsx · BusinessOperationCard`](../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 检查返回的 thread_id 是否属于当前页。V2 契约且 run_id 可用时才构造线程绑定，按钮还由 allowed_actions 决定。[`business-center/hooks.ts · useOperationDecision`](../../../frontend/src/core/business-center/hooks.ts#L1004) 禁用自动重试，确认或取消调用 decideInThread。假设当前操作 op-17，版本为 4。

```http
POST /api/aiwp/v1/business/threads/th-demo/operations/op-17/confirm HTTP/1.1
Content-Type: application/json

{"run_id":"run-3","revision":4}
```

示例省略实际请求必需的会话、预期身份和安全头。[`构造入口`](../../../frontend/src/core/business-center/api.ts#L1181) 与 [`router.py · thread_decision`](../../../backend/app/aiwp/business/router.py#L611) 对应。用户取消时路径末段为 cancel。提交以后不直接在本地把状态改成 succeeded，而是根据服务端返回与复查刷新。

**怎样收尾。** [`status.ts · OPERATION_STATUS`](../../../frontend/src/core/business-center/status.ts#L46) 定义展示语义，pending_verification 需要继续核对，outcome_unknown 可能停止常规轮询。源端结果、线程恢复和用户看到最终说明仍需分别确认。网络超时时查原操作，不另发一次新的转派。完整时序与拒绝分支见 [两轮工单跟读](walkthroughs/tickets.md)。

<a id="debug"></a>

## 9　按故障找第一处断点

|现象|第一处检查|下一步|
|---|---|---|
|刷新未登录，直接调用 API 却可访问|[`server.ts · getServerSideUser`](../../../frontend/src/core/auth/server.ts#L22)|看服务端内部地址、会话 Cookie、响应 Schema 与生命周期 tag|
|侧栏没有业务入口|[`workspace-nav-chat-list.tsx · useWorkspaceNavigation`](../../../frontend/src/components/workspace/workspace-nav-chat-list.tsx#L45)|核对功能读取、用户角色、是否处在静态模式，再看页面自己的访问条件|
|消息发了两遍或顺序跳动|[`message-order.ts · messageIdentity`](../../../frontend/src/core/threads/message-order.ts#L41)|比较真实 POST 数、人类消息后缀、localTurnAnchor 和合并结果|
|有历史但当前运行不再更新|[`api-client.ts · clearReconnectRun`](../../../frontend/src/core/api/api-client.ts#L307)|查指针、活跃 Run、join 的游标和 gap 恢复|
|点了发送又回到草稿|[`模型检查`](../../../frontend/src/core/threads/hooks.ts#L2827)|再查知识快照、分析 revision、附件和服务端是否创建了 Run|
|知识库有文档却没有引用|[`use-chat-knowledge.tsx · useChatKnowledge`](../../../frontend/src/components/workspace/knowledge/use-chat-knowledge.tsx#L52)|检查本次实际范围、解析状态、证据标识和来源回读|
|SQL 已成功卡片却在等待|[`query-projection.ts · needsPolling`](../../../frontend/src/core/data-agent/query-projection.ts#L32)|查 publication_state 和本次运行的查询匹配|
|成果页打开后空白|[`loader.ts · loadArtifactContent`](../../../frontend/src/core/artifacts/loader.ts#L50)|核对路径编码、响应大小、类型、授权和 HTML 框架消息|
|业务确认按钮消失|[`business-cards.tsx · BusinessOperationCard`](../../../frontend/src/components/workspace/messages/business-cards.tsx#L404)|核对绑定、revision、allowed_actions 和当前线程|
|系统图片上传出现方法错误|[`business-center/api.ts · sendMultipart`](../../../frontend/src/core/business-center/api.ts#L293)|当前前端发 POST，[`router.py · system_image_upload`](../../../backend/app/aiwp/business/router.py#L178) 声明 PUT。仅静态发现，未实发验证|
|组织看板进度比详情新|[`org/hooks.ts · useOrgTaskEvents`](../../../frontend/src/core/org/hooks.ts#L592)|比较 task_revision、详情 revision、after_seq 和标签页可见性|
|账号切换后出现旧值|[`business-center/cache-boundary.tsx`](../../../frontend/src/core/business-center/cache-boundary.tsx)|看具体领域的查询键、清理、组件 key 及异步响应保护|
|同一组件只在聊天页缺样式|[`conversation.css`](../../../frontend/src/styles/conversation.css)|检查 @source、当前布局样式与主题变量|

<a id="index"></a>

## 10　完整目录与开发任务索引

### 基础机制

[进程和构建](core/runtime.md) · [路由、外壳和启动](core/shell.md) · [请求与错误](core/network.md) · [状态与并发](core/state.md) · [聊天流与恢复](core/stream.md) · [历史、消息和渲染](core/messages.md) · [视觉、语言与性能](core/presentation.md)

### 业务分册

|任务|分册|
|---|---|
|处理登录、改密、管理员权限、语言、记忆、通知|[身份和账号](modules/identity.md) · [设置](modules/settings.md)|
|改首页、项目资料、聊天列表、分支和回收|[首页和项目](modules/projects.md) · [线程](modules/threads.md)|
|调整输入、文件引用、语音与旁聊|[输入框](modules/composer.md) · [旁聊](modules/sidecar.md)|
|新增助手或支持模型参数|[助手](modules/agents.md) · [模型](modules/models.md)|
|接入技能、MCP、Lark 或动态插件页面|[能力中心](modules/capabilities.md) · [扩展](modules/extensions.md)|
|管理业务系统、授权读写、固定报告和知识来源|[业务中心](modules/business.md) · [知识库](modules/knowledge.md)|
|数据库连接、执行 SQL、维护口径与查看报告证据|[数据源](modules/sources.md) · [语义](modules/semantic.md) · [Data Agent](modules/data-agent.md)|
|工作区、文件预览、下载和浏览器接管|[成果与文件](modules/files.md) · [浏览器](modules/browser.md)|
|主子任务、MCP 长任务、计划与消息渠道|[任务](modules/tasks.md) · [调度](modules/schedules.md) · [渠道](modules/channels.md)|
|岗位、团队、业务决定、工件和学习|[智能组织](modules/org.md)|
|查模型用量、上下文和评分|[指标与反馈](modules/metrics.md)|
|公开内容、展示、夹具和静态模式|[演示入口](modules/public.md)|

### 场景跟读

[IDE 和 Network 调试聊天](walkthroughs/chat.md) · [工单查询与转派](walkthroughs/tickets.md) · [供应商对照制度](walkthroughs/supplier.md) · [销售表报告](walkthroughs/files.md) · [数据库分析](walkthroughs/database.md) · [每周一汇总](walkthroughs/schedule.md) · [组织任务](walkthroughs/organization.md) · [只读功能开发](walkthroughs/change.md)

### 附录

[术语](appendices/glossary.md) · [路由和布局](appendices/routes.md) · [请求与 Gateway](appendices/requests.md) · [领域和 Hook](appendices/hooks.md) · [状态与事件](appendices/state.md) · [测试入口](appendices/testing.md) · [覆盖清单](appendices/coverage.md) · [核对记录](appendices/verification.md)
