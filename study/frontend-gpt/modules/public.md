# 根页、公开内容、演示与本地路由

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

访问根地址直接进入工作区，源码却能搜到完整的营销首页。这是理解“文件存在”和“实际放行”区别的好例子。

## 逐个看入口

|路径|实际源码和条件|
|---|---|
|/|[`app/page.tsx · LandingPage`](../../../../frontend/src/app/page.tsx#L16) 看 [`brand.ts · PUBLIC_CONTENT_ENABLED`](../../../../frontend/src/core/brand.ts#L9)。当前 false 时 redirect 到 /workspace，未走下方介绍页面|
|/[lang]/docs/…|[`docs/layout.tsx`](../../../../frontend/src/app/%5Blang%5D/docs/layout.tsx) 在公开内容关闭时 notFound。页面实现位于 [可选多段页面](../../../../frontend/src/app/%5Blang%5D/docs/%5B%5B...mdxPath%5D%5D/page.tsx)，MDX 组件入口 [`mdx-components.ts`](../../../../frontend/src/mdx-components.ts)|
|/blog、/blog/posts、/blog/tags/[tag]|[`blog/layout.tsx`](../../../../frontend/src/app/blog/layout.tsx) 同样检查公开开关。[`blog/index.ts · getBlogIndexData`](../../../../frontend/src/core/blog/index.ts#L277) 处理索引、语言与标签，无需把文章内容当架构依据|
|/showcase/[thread_id]|[`[thread_id]/layout.tsx`](../../../../frontend/src/app/showcase/%5Bthread_id%5D/layout.tsx) 检查内容开关，[`[thread_id]/page.tsx`](../../../../frontend/src/app/showcase/%5Bthread_id%5D/page.tsx) 另验证示例线程白名单并复用 ChatPage|
|/github-stars|[`github-stars/route.ts · GET`](../../../../frontend/src/app/github-stars/route.ts#L13) 在关闭时给 404，其他条件如缺少可用配置可给 204。服务端获取的统计不应带出授权信息|

## 哪些路径是演示

[`proxy.ts · proxy`](../../../../frontend/src/proxy.ts#L5) 使用 [`demo-fixtures.ts · demoFixturesEnabled`](../../../../frontend/src/core/demo-fixtures.ts#L1) 判定 mock、demo 及匹配到的图片请求。开发环境、显式 DEMO_FIXTURES_ENABLED=1 或 NEXT_PUBLIC_STATIC_WEBSITE_ONLY=true 都可能令夹具可用。静态模式另由 [`static-mode.ts · isStaticWebsiteOnly`](../../../../frontend/src/core/static-mode.ts#L3) 确定，它还影响 [`workspace/page.tsx`](../../../../frontend/src/app/workspace/page.tsx)、[`server.ts`](../../../../frontend/src/core/auth/server.ts) 和 [`api-client.ts · createStaticClient`](../../../../frontend/src/core/api/api-client.ts#L595)。

选择一个例子。进入静态工作区，[`static-demo.ts · DEMO_THREAD_IDS`](../../../../frontend/src/core/threads/static-demo.ts#L6) 提供候选，[`static-response.ts`](../../../../frontend/src/core/api/static-response.ts) 给部分 REST 请求返回本地结果或转到 mock。[`history/route.ts`](../../../../frontend/src/app/mock/api/threads/%5Bthread_id%5D/history/route.ts) 处理示例历史，[`static-demo.ts · resolveStaticDemoArtifact`](../../../../frontend/src/core/threads/static-demo.ts#L99) 约束允许读取的成果。真实 Gateway 聊天的权限与数据持久性无法由该交互证明。

另有 [`memory/route.ts`](../../../../frontend/src/app/api/memory/route.ts) 和 [`[...path]/route.ts`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts) 使用服务端 fetch 转发请求。它们是代理实现，未归入模拟数据。统一入口下请先核对 [`Nginx 路由`](../../../../docker/nginx/nginx.local.conf#L147)。

修改演示内容入口时看 [`proxy.test.ts`](../../../../frontend/tests/unit/proxy.test.ts)、[`demo-fixtures.test.ts`](../../../../frontend/tests/unit/core/demo-fixtures.test.ts)、[`static-demo.test.ts`](../../../../frontend/tests/unit/core/threads/static-demo.test.ts) 和 [`static-mode.test.ts`](../../../../frontend/tests/unit/core/api/static-mode.test.ts)。

**要点**　先核对公开内容常量、夹具准入和静态模式，再解释某个 URL 的结果。

**自测**　开发环境允许读取 mock 能推出博客已发布吗？两者由不同判断控制。
