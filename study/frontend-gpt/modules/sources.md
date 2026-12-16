# 数据源工作台与只读 SQL

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户在两个来源间切换，回到原标签发现查询结果还在。先查工作台有没有卸载，再确认结果对应的来源、数据库、SQL 和 query_id。

## 为什么 page.tsx 返回空值

[`data-sources/page.tsx`](../../../../frontend/src/app/workspace/data-sources/page.tsx) 和 [`[data_source_id]/page.tsx`](../../../../frontend/src/app/workspace/data-sources/%5Bdata_source_id%5D/page.tsx) 都返回 null。[`layout-shell.tsx · DataSourcesLayoutShell`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx#L16) 根据布局段决定是否保留 [`data-sources-page.tsx · DataSourcesWorkspace`](../../../../frontend/src/components/workspace/data-sources/data-sources-page.tsx#L187)。普通列表和详情共用工作台。语义页换成 children，但仍位于 DataSourceCacheBoundary 内。桌面树、移动端抽屉、表格和 SQL 标签需要共享选择状态。[`tabs.ts`](../../../../frontend/src/core/data-sources/tabs.ts)、[`tree.ts`](../../../../frontend/src/core/data-sources/tree.ts) 和 [`workspace-state.ts`](../../../../frontend/src/core/data-sources/workspace-state.ts) 是比 page 更有效的断点。

## 配置一条连接

1. [`connection-dialog.tsx`](../../../../frontend/src/components/workspace/data-sources/connection-dialog.tsx)、[`connection-form.tsx`](../../../../frontend/src/components/workspace/data-sources/connection-form.tsx) 收集协议、地址和凭据。在 [`connection-flow.ts · connectionFlowSteps`](../../../../frontend/src/core/data-sources/connection-flow.ts#L119) 看本次 intent 对应哪些步骤。草稿测试、只保存、保存并测试、保存测试启用分别有不同次序，文件源还可能插入 upload。
2. [`workspace-state.ts · useConnectionFlow`](../../../../frontend/src/core/data-sources/workspace-state.ts#L115) → [`connection-flow.ts · runConnectionFlow`](../../../../frontend/src/core/data-sources/connection-flow.ts#L159) 执行步骤，[`data-sources/api.ts`](../../../../frontend/src/core/data-sources/api.ts) 发送 `/api/aiwp/v1/data-sources` 下的请求。测试结果要核对 ok，成功接收 HTTP 响应不等于连接测试通过。测试未通过时不能宣称已启用。
3. 连接版本、名称修订与凭据不是同一更新。[`connection-flow.ts · planDataSourceInvalidation`](../../../../frontend/src/core/data-sources/connection-flow.ts#L314) 将变化映射到需要刷新的目录与查询。敏感值只在需要的表单中暂存，不能进 URL 或 Query Key。[`secrets.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/secrets.dom.test.tsx) 是验证入口。
4. 展开对象树时从 [`catalog-tree.tsx`](../../../../frontend/src/components/workspace/data-sources/catalog-tree.tsx) 跟到 [`data-sources/hooks.ts`](../../../../frontend/src/core/data-sources/hooks.ts) 和 [`router.py · catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141)。目录接口按 database、schema、objects 和 object 分层。看筛选、展开节点、版本和分页，不要把空结果解释为连接已失效。

## 查询与分页是两件事

```mermaid
sequenceDiagram
 participant U as SQL 标签
 participant R as useQueryRun
 participant G as Gateway
 U->>R: 冻结目标和当前 SQL
 R->>G: POST queries
 G-->>R: query_id 与状态
 loop 尚未终止
  R->>G: GET 状态
  G-->>R: 当前状态
 end
 U->>G: GET rows
 G-->>U: 当前页和截断信息
```

箭头省略用户取消、网络丢失与来源切换。[`sql-query-tab.tsx`](../../../../frontend/src/components/workspace/data-sources/sql-query-tab.tsx) 与 [`sql-run.ts · useSqlRun`](../../../../frontend/src/core/data-sources/sql-run.ts#L27) 先冻结目标。[`query-run.ts · useQueryRun`](../../../../frontend/src/core/data-sources/query-run.ts#L126) 维护已提交请求和状态，首轮轮询常量 150 毫秒，后续退避配置 300、500、1000 毫秒，另有连续 GET 失败上限。`POST /api/aiwp/v1/data-sources/{source_id}/queries` 创建查询，`GET /api/aiwp/v1/data-source-queries/{query_id}` 查状态。翻页只请求其 /rows，重新执行才需要新的提交。

撤销请求、服务端取消和清理已存结果有不同含义。查 cancelQuery 与 releaseResult 的返回状态，不要仅凭 UI 停止轮询就显示“已取消”。丢失受理响应时应识别结果未确认，不自动生成另一条 SQL。只读保障最终由 [`service.py · _execute_sync_measured`](../../../../backend/app/aiwp/data_sources/service.py#L584) 的校验与驱动路径实施。

测试为 [`connection-flow.test.ts`](../../../../frontend/tests/unit/core/data-sources/connection-flow.test.ts)、[`workspace-state.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/workspace-state.dom.test.tsx)、[`query-run.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/query-run.dom.test.tsx)、[`sql-run.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/sql-run.dom.test.tsx)、[`preview.dom.test.tsx`](../../../../frontend/tests/unit/core/data-sources/preview.dom.test.tsx)。

**要点**　以服务器接受的 query_id 关联后续状态和行数据。

**自测**　执行后用户又输入新 SQL，旧结果表应该标注哪条？以 frozen run 的提交快照为准。
