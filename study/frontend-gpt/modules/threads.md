# 会话列表、已读状态、分支和删除

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户在聊天里重命名线程，回首页却还看到旧标题。先比较侧栏、首页、项目页和详情页的查询键。页面相同的标题可能来自不同的查询结果。

## 列表和执行状态的三条通路

|用途|入口与存储|失败时观察|
|---|---|---|
|查会话|[`chats/page.tsx`](../../../../frontend/src/app/workspace/chats/page.tsx) → [`list-hooks.ts · useInfiniteThreads`](../../../../frontend/src/core/threads/list-hooks.ts#L285) → [`list-hooks.ts · fetchInfiniteThreadsPage`](../../../../frontend/src/core/threads/list-hooks.ts#L107)，SDK threads.search 或归档搜索|检查 params、offset、归档筛选和是否排除旁聊。列表页大小常量为 50。源码先按服务端原始行数推进 offset，再过滤旁聊等条目，可能多取一页补足可见行|
|未读变化|[`workspace-sidebar.tsx · WorkspaceSidebar`](../../../../frontend/src/components/workspace/workspace-sidebar.tsx#L31) → [`activity.ts · useThreadActivity`](../../../../frontend/src/core/threads/activity.ts#L282)，[`activity.ts · fetchThreadActivity`](../../../../frontend/src/core/threads/activity.ts#L131) 拉取变化|区分上次同步游标与当前用户已经阅读的水位。源码轮询常量为 15 秒，写已读有 1 秒防抖|
|是否运行|[`run-status.ts · useThreadRunStatusSync`](../../../../frontend/src/core/threads/run-status.ts#L44)、[`run-status.ts · useThreadRunning`](../../../../frontend/src/core/threads/run-status.ts#L63)|先看当前侧栏是否展开和同步是否启用。运行中与未读是两种状态|

[`use-mark-open-thread-read.ts`](../../../../frontend/src/components/workspace/chats/use-mark-open-thread-read.ts) 负责打开的线程。[`本轮结束`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L329) 还会标记阅读并按焦点与页面可见性处理通知。卡片颜色不能代替 Run 详情。[`thread-list-model.ts`](../../../../frontend/src/core/threads/thread-list-model.ts) 和 [`thread-search-query.ts`](../../../../frontend/src/core/threads/thread-search-query.ts) 适合查看筛选问题。

侧栏行不应各有一个网络定时器。[`run-status.ts · useThreadRunStatusSync`](../../../../frontend/src/core/threads/run-status.ts#L44) 在具备 threads:read 等条件时统一按 running 状态查线程，[`run-status.ts · useThreadRunning`](../../../../frontend/src/core/threads/run-status.ts#L63) 使用 enabled=false 观察同一键，通过 select 只取当前行是否正在运行。没有缓存值时才参考行上的 busy 或 running。新运行开始还会通过 markThreadRunning 抵消尚未完成的旧轮询。

## 追一次改名或置顶

1. 找 [`list-hooks.ts · useRenameThread`](../../../../frontend/src/core/threads/list-hooks.ts#L576)、[`list-hooks.ts · usePinThread`](../../../../frontend/src/core/threads/list-hooks.ts#L316) 与 [`archive.ts · useArchiveThread`](../../../../frontend/src/core/threads/archive.ts#L25)。先看输入到底是标题、pin 还是 archived，避免将旧响应的整个 metadata 写回。
2. [`threads/api.ts · patchThreadMetadata`](../../../../frontend/src/core/threads/api.ts#L113) 调用 `PATCH /api/threads/{thread_id}`。观察收到的 thread_id、metadata 和 display_name，沿 [`threads.py · patch_thread`](../../../../backend/app/gateway/routers/threads.py#L1376) 核对在服务器上允许修改的字段。
3. [`list-hooks.ts · setThreadMetadataInCaches`](../../../../frontend/src/core/threads/list-hooks.ts#L265)、[`list-hooks.ts · setThreadTitleInCaches`](../../../../frontend/src/core/threads/list-hooks.ts#L275) 处理列表和详情缓存。项目成员或移动变化还要检查 PROJECTS_QUERY_KEY。若快速连续操作导致旧值覆盖新值，先比较两次响应顺序与合并字段。
4. 移入项目经 [`threads/api.ts · moveThreadToProject`](../../../../frontend/src/core/threads/api.ts#L161) 调 `POST …/move`。删除从 [`list-hooks.ts · useDeleteThread`](../../../../frontend/src/core/threads/list-hooks.ts#L515)、[`list-hooks.ts · findSidecarThreadIdsForParent`](../../../../frontend/src/core/threads/list-hooks.ts#L430) 和 [`use-thread-chat.ts · resetThreadChatAfterDelete`](../../../../frontend/src/components/workspace/chats/use-thread-chat.ts#L17) 核对当前显示的线程与关联旁聊。失败时不能先把未被删除的记录当成成功永久隐藏。

## 分支、重跑和导出

[`threads/hooks.ts · useBranchThread`](../../../../frontend/src/core/threads/hooks.ts#L3919) → [`threads/api.ts · branchThreadFromTurn`](../../../../frontend/src/core/threads/api.ts#L85) 使用 `POST /api/threads/{thread_id}/branches`，成功后是另一个 thread_id，分支树见 [`thread-branch-tree.ts`](../../../../frontend/src/core/threads/thread-branch-tree.ts)。编辑重生成在 [`编辑入口`](../../../../frontend/src/core/threads/hooks.ts#L3445) 使用准备好的状态继续，目标消息以及被替代 Run 的可见性要分别看。[`export.ts`](../../../../frontend/src/core/threads/export.ts) 负责会话导出，成果压缩另查 [`artifact-archive.ts`](../../../../frontend/src/core/messages/artifact-archive.ts)。

验证 [`infinite.test.ts`](../../../../frontend/tests/unit/core/threads/infinite.test.ts)、[`rename-thread.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/rename-thread.dom.test.tsx)、[`archive.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/archive.dom.test.tsx)、[`delete-thread.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/delete-thread.dom.test.tsx)、[`mark-read.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/mark-read.dom.test.tsx)。

**要点**　从写入字段反推哪些页面的缓存需要同步。

**自测**　置顶返回时同时收到了更新的标题，要用服务端旧 metadata 全量覆盖吗？应检查对应操作真正拥有的字段和更新路径。
