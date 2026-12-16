# 状态归谁，刷新后从哪里恢复

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

标题改过了，侧栏还是旧值。先看两处是否读相同的 Query Key，再看标题被更新到了哪些缓存。一个页面可以同时订阅 SDK、Query、Context 和浏览器存储，它们有不同的失效时机。

## 用模型列表认识 TanStack Query

在 [`models/hooks.ts · useModels`](../../../../frontend/src/core/models/hooks.ts#L10) 中找到如下摘录。三行来自同一个查询选项对象。

```ts
queryKey: [...MODELS_QUERY_KEY, user?.id, user?.system_role],
queryFn: ({ signal }) => loadModels(signal),
enabled: enabled && !!user,
```

这里的 Hook 是组件每次渲染时按稳定的调用顺序使用的函数。queryKey 是缓存身份，queryFn 是实际取值方法，enabled 决定此次观察是否允许发请求。给定 u-demo 和 user，示意键为 `["models","u-demo","user"]`。同一个客户端下，多处观察可共享结果。用户与角色不同就不能视为同一组数据。

- [`客户端实例`](../../../../frontend/src/components/query-client-provider.tsx#L8) 定义在模块层。进入某个页面通常会新增观察者，未必新建缓存。Context Provider 把实例交给后代，不等价于后端容器中的跨请求单例。
- 模型列表规定 staleTime 为 30 秒，可在窗口重新聚焦时触发重新获取，非 UnauthorizedError 最多重试一次。isLoading 与 isFetching 的区别在这里很实用。已有模型时的重新获取不宜遮掉整张页面。
- [`发送前复核`](../../../../frontend/src/core/threads/hooks.ts#L2827) 仍主动调用 loadModels，并按模型缓存前缀写回。页面能展示列表和某次发送获准使用模型是两次判定。

## 四类更新不要混淆

|操作|本仓库场景|易错点|
|---|---|---|
|setQueryData / setQueriesData|[`预建项目线程`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L390) 写元数据，发送前更新已有模型集合|单键与前缀匹配的目标不同|
|invalidateQueries|[`Run 创建后`](../../../../frontend/src/core/threads/hooks.ts#L2229) 通知详情、用量或列表重新读取|标记失效并不等于服务端已经写完所有衍生内容|
|cancelQueries|[`business-center/cache-boundary.tsx · BusinessCenterCacheBoundary`](../../../../frontend/src/core/business-center/cache-boundary.tsx#L31) 取消前用户的查询|信号是否传到 fetch 影响实际网络工作，不能撤销已经提交的 Mutation|
|removeQueries|[`data-sources/cache-boundary.tsx · DataSourceCacheBoundary`](../../../../frontend/src/core/data-sources/cache-boundary.tsx#L16) 清除目标范围|组件本地表单、定时器和浏览器存储仍有自己的寿命|

## 身份变化时的时序

```mermaid
sequenceDiagram
 participant A as 旧页面
 participant Q as QueryClient
 participant I as 身份边界
 participant B as 新页面
 A->>Q: 以旧用户和资源启动读取
 I->>I: 提交新用户或角色
 I->>Q: 按域取消并清理旧查询
 I->>B: 新 key 挂载本地状态
 Q-->>B: 新身份的查询结果
```

图只描述隔离目的，React 提交、布局 Effect 和普通 Effect 的实际时机要看实现。[`business-center/cache-boundary.tsx`](../../../../frontend/src/core/business-center/cache-boundary.tsx) 用最新 viewer 引用判断用户或角色是否真的变了，挂载时还移除外来缓存。同一用户只是从工作区进入组织时，不能无条件丢弃跨页共用的业务数据。[`org/cache-boundary.tsx`](../../../../frontend/src/core/org/cache-boundary.tsx) 也要看这一分支。[`data-sources/cache-boundary.tsx`](../../../../frontend/src/core/data-sources/cache-boundary.tsx) 则在清理函数中按 userId 移除数据源与语义键，并通过 Fragment key 令草稿在切换身份时重置。不同域不能机械套用相同的卸载策略。

## 组件内部还有三只时钟

1. **渲染快照**。useState 更新会安排新渲染，当前函数闭包仍可能看到之前的值。看 [`提交代次`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L424) 如何在 await 后发现项目、线程或用户已变化。
2. **可变引用**。useRef.current 能跨渲染保存 AbortController、正在提交的标记或最新 ID，单独修改它不会请求重绘。[`发送互斥`](../../../../frontend/src/core/threads/hooks.ts#L2673) 借此防止重复进入。
3. **外部存储**。[`settings/hooks.ts · useLocalSettings`](../../../../frontend/src/core/settings/hooks.ts#L17) 用 useSyncExternalStore 订阅 [`store.ts · subscribe`](../../../../frontend/src/core/settings/store.ts#L189)，组件读取快照。浏览器存储只是持久化的一部分，修改 localStorage 未必通知同标签页的订阅者。

从 [状态索引](../appendices/state.md) 查具体键。对照 [`api.test.ts`](../../../../frontend/tests/unit/core/models/api.test.ts)、[`cache-boundary.dom.test.tsx`](../../../../frontend/tests/unit/core/business-center/cache-boundary.dom.test.tsx)、[`cache-boundary.dom.test.tsx`](../../../../frontend/tests/unit/core/org/cache-boundary.dom.test.tsx) 和 [`cache-boundary.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/cache-boundary.dom.test.tsx)。
