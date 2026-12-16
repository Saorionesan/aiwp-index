# 前端术语与 Java 开发者对照

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

术语按调试时通常遇到的顺序排列。对应关系用于定位代码，生命周期仍以项目实现为准。

|问题|中文与英文|项目里看哪里|
|---|---|---|
|地址对应哪个文件|应用路由 App Router|[`[thread_id]/page.tsx`](../../../../frontend/src/app/workspace/chats/%5Bthread_id%5D/page.tsx)，文件夹表达路径，动态段提供参数|
|为什么路由变了但工作台还在|共享布局 Layout|[`layout-shell.tsx`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx) 保留或替换工作区子树|
|谁在服务端生成页面|服务端组件 Server Component|[`workspace/layout.tsx`](../../../../frontend/src/app/workspace/layout.tsx) 可用 async 函数并读取服务器环境|
|谁接收点击和输入|客户端组件 Client Component|[`chat-page.tsx`](../../../../frontend/src/components/workspace/chats/chat-page.tsx) 中的状态、浏览器事件与路由切换|
|为什么服务端已有 HTML 还要加载 JS|水合 Hydration|[`workspace-entry-bootstrap.tsx`](../../../../frontend/src/components/workspace-startup/workspace-entry-bootstrap.tsx) 交接启动遮罩，客户端随后绑定事件与状态|
|等待数据时展示什么|挂起边界 Suspense|[`authenticated-shell.tsx`](../../../../frontend/src/components/auth/authenticated-shell.tsx) 在受保护内容完成前展示回退|
|为何同一个 /api 有多个实现|路由处理器 Route Handler 和重写 Rewrite|[`memory/route.ts`](../../../../frontend/src/app/api/memory/route.ts) 是本地处理器，[`next.config.js`](../../../../frontend/next.config.js) 可按条件转发，统一入口还要看 Nginx|
|为什么在 TS 中能直接写组件标签|TSX 与 JSX|[`project-threads-section.tsx`](../../../../frontend/src/components/workspace/projects/project-threads-section.tsx) 接收查询对象，按状态返回元素树|
|父组件如何传值和回调|属性 Props|[`chat-page.tsx`](../../../../frontend/src/components/workspace/chats/chat-page.tsx) 把 onSubmit 等给输入框，回调在交互时运行|
|为什么函数里的变量会在下一次渲染变化|状态 State 与渲染快照 Render snapshot|[`tasks-workspace.tsx`](../../../../frontend/src/components/org/tasks-workspace.tsx) 管 viewMode 等状态，渲染使用当次快照|
|如何跨次渲染保留标识但不重新绘制|引用 Ref|[`发送互斥标志`](../../../../frontend/src/core/threads/hooks.ts#L2673)。修改 current 不会自动更新视图|
|怎样避免每次计算整段消息|记忆化 Memoization|[`derived-state.ts`](../../../../frontend/src/core/messages/derived-state.ts) 复用稳定部分。useMemo 是优化，不能当事务或可靠存储|
|异步结果何时作废|副作用 Effect 和清理 Cleanup|[`org/hooks.ts · useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592) 切换任务时取消旧请求、清理定时器|
|多个组件如何共享同一值|上下文 Context 与提供者 Provider|[`chat-providers.tsx`](../../../../frontend/src/components/workspace/chats/chat-providers.tsx) 指定作用域，和 Spring 全局 Bean 的生命周期不同|
|怎样订阅模块外的数据|外部存储 External store|[`settings/hooks.ts · useLocalSettings`](../../../../frontend/src/core/settings/hooks.ts#L17) 用 useSyncExternalStore 读取和订阅|
|相同数据怎样复用|查询 Query 和查询键 Query Key|[`models/hooks.ts · useModels`](../../../../frontend/src/core/models/hooks.ts#L10) 将用户与角色纳入查询身份|
|写完为什么还要刷新|变更 Mutation 和失效 Invalidation|[`projects/hooks.ts · usePatchProject`](../../../../frontend/src/core/projects/hooks.ts#L157) 触发服务端更新和相关缓存处理|
|为何页面先显示发送中的气泡|乐观更新 Optimistic update|[`threads/hooks.ts · getVisibleOptimisticMessages`](../../../../frontend/src/core/threads/hooks.ts#L1534) 只在正式消息尚未接手时展示本地副本|
|如何逐页向上加载|无限查询 Infinite query 与游标 Cursor|[`threads/hooks.ts · useThreadHistory`](../../../../frontend/src/core/threads/hooks.ts#L3746) 使用 next_before_seq。项目列表则按 offset|
|为什么接口返回也要检查结构|运行时模式校验 Runtime schema validation|[`business-center/api.ts · request`](../../../../frontend/src/core/business-center/api.ts#L151) 用 Zod safeParse，而普通 TS 类型断言不会执行相同校验|
|用户关页后能否终止执行|取消信号 AbortSignal|[`observer.ts`](../../../../frontend/src/core/data-agent/observer.ts) 取消本地读取，远端 SQL 或 Run 需要另发取消动作|
|一条消息和一次运行怎样区分|会话 Thread、运行 Run、对话轮 Turn|[`threads/types.ts`](../../../../frontend/src/core/threads/types.ts) 和 [`selectors.ts`](../../../../frontend/src/core/conversation-metrics/selectors.ts)，多个回调、工具调用可能属于同一轮|
|如何持续接收模型结果|服务器发送事件 Server-Sent Events|[`api-client.ts`](../../../../frontend/src/core/api/api-client.ts) 包装异步生成器，消费端逐帧等待 HTTP 响应|
|实时浏览器怎样收发指令|双向连接 WebSocket|[`use-browser-stream.ts`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts) 同一连接包含帧和控制信息|
|页面只有少量节点，长历史去哪里了|虚拟列表 Virtualization|[`virtual-message-list.tsx`](../../../../frontend/src/components/workspace/messages/virtual-message-list.tsx) 按窗口挂载，缓存的数据量和 DOM 数量不同|
|报告下载为什么出现临时链接|二进制对象 Blob 与 Object URL|[`export-download.ts`](../../../../frontend/src/core/data-agent/export-download.ts) 创建和释放地址，持久定位应使用资源 ID|
|同一张卡为什么会显示不同动作|服务端投影 Projection|[`business-cards.tsx · BusinessOperationCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 读取最新状态和 allowed_actions|
|如何防止旧页面覆盖新编辑|修订 Revision 和比较后写入|[`thread-settings.ts · prepareModelRun`](../../../../frontend/src/core/model-connections/thread-settings.ts#L45) 先读版本，相同值复用，冲突需要重新读取|
|怎样安全关联重试|幂等键 Idempotency key|[`center-api.ts · knowledgeCenterApi`](../../../../frontend/src/core/knowledge/center-api.ts#L40) 给提交动作带稳定键。重试是否复用结果仍由具体服务决定|
|为什么插件无需新增固定页面|动态导入 Dynamic import|[`registry.ts · loadFrontendExtensions`](../../../../frontend/src/core/extensions/registry.ts#L35) 加载服务端声明，[`plugin-page.tsx`](../../../../frontend/src/components/workspace/plugin-page.tsx) 再按 namespace 与 surface 匹配|
