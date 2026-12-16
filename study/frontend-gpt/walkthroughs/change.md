# 接到一个只读需求，怎样从接口改到页面

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

假设用户希望在项目会话区更清楚地看到最近更新时间。先找有无现成字段。本文只讲改动方案，不修改产品界面。

## 对照真实功能

```mermaid
sequenceDiagram
 participant P as 项目详情页
 participant H as useInfiniteProjectThreads
 participant A as listProjectThreads
 participant G as Gateway
 participant L as ProjectThreadsSection
 P->>H: projectId 与 enabled
 H->>A: limit 和 offset
 A->>G: GET 项目会话
 G-->>A: 可访问的线程数组
 A-->>H: ProjectThread 列表
 H-->>P: 分页查询结果
 P->>L: query 属性
 L->>L: 虚拟列表与时间格式化
```

箭头中特别要看 query 属性。容器决定何时读取，展示组件接收已经创建的查询。给每一行再加请求会重复读取。

|步骤|断点和验证|
|---|---|
|1|[`项目页`](../../../../frontend/src/app/workspace/projects/%5Bid%5D/page.tsx#L76) 的 projectId 简写 proj-demo，检查项目详情成功后是否允许请求线程|
|2|[`projects/hooks.ts · useInfiniteProjectThreads`](../../../../frontend/src/core/projects/hooks.ts#L116) 的查询键为 `["projects","threads","proj-demo"]`。首个 offset=0、limit=100。完整页后用所有已加载页长度求下一次偏移|
|3|[`projects/api.ts · listProjectThreads`](../../../../frontend/src/core/projects/api.ts#L228) 向 `GET /api/projects/proj-demo/threads?limit=100&offset=0` 请求数组。异常调用 readProjectAPIError，成功使用 TypeScript 类型断言。它没有逐项执行 Zod 校验|
|4|[`projects.py · list_project_threads`](../../../../backend/app/gateway/routers/projects.py#L194) 同时要求 projects 和 threads 的 read 权限，核对父项目并筛选活动线程。[`projects/types.ts · ProjectThread`](../../../../frontend/src/core/projects/types.ts#L35) 已声明 updated_at。示意行 `{"thread_id":"th-demo","display_name":"销售复盘","updated_at":"2026-12-14T01:00:00Z"}`|
|5|[`project-threads-section.tsx · ProjectThreadsSection`](../../../../frontend/src/components/workspace/projects/project-threads-section.tsx#L14) 展开 query.data.pages，交给 [`thread-list-virtualizer.tsx`](../../../../frontend/src/components/workspace/thread-list-virtualizer.tsx)。看已有的 formatTimeAgo、标题回退和 pathOfThread，先复用现有显示逻辑|

## 设计这次小改动

- 要求若只是显示精确更新时间，可使用现有 updated_at 字段，在可访问的附加信息中展示本地化时间。保留缺值回退，并用 [`datetime.ts`](../../../../frontend/src/core/utils/datetime.ts) 的现有格式化方式。现有数据可满足时，无需新建后端接口。
- 若要求跨所有页按最近活跃排序，不能在当前已加载的 100 条上排序后声称得到全局次序。先核对服务器实际排序与并列规则，必要时再扩展查询契约。新增影响结果的筛选字段还要进入 Query Key。
- 若增加新的只读业务查询，可参考 [`business-center/api.ts · request`](../../../../frontend/src/core/business-center/api.ts#L151) 对未知响应做运行时校验，在 [`business-center/query-keys.ts`](../../../../frontend/src/core/business-center/query-keys.ts) 加入可被当前账号清理的键，[`business-center/hooks.ts · useBusinessSystems`](../../../../frontend/src/core/business-center/hooks.ts#L201) 管加载与失效，页面仅呈现结果。业务域已有对应服务时沿已有授权与缓存路径扩展，不凭页面隐藏实现权限。
- 文案同步中英文，窄屏检查长时间表达和换行。保留虚拟行的稳定键，别用当前页索引替代 thread_id。
- 失败样例包括外部项目 404、空列表、加载下一页失败、切项目后旧响应返回和用户角色变化。对应 [`projects-page.dom.test.tsx`](../../../../frontend/tests/unit/app/projects-page.dom.test.tsx)、[`project-threads-section.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/projects/project-threads-section.dom.test.tsx)、[`服务端权限测试`](../../../../backend/tests/test_projects_router.py#L252)。

在 frontend 中可用下列命令单独验证相关组件。这两份文件已纳入本次第三组定向测试，运行范围见 [核对记录](../appendices/verification.md)。

```bash
pnpm rstest run tests/unit/app/projects-page.dom.test.tsx tests/unit/components/workspace/projects/project-threads-section.dom.test.tsx
```

**自测**　列表滚动时只渲染十几行，接口却给了 100 条，数据丢了吗？先比较缓存条数和虚拟窗口的可见范围。
