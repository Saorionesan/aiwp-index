# 接一个小需求，给项目增加只读查询

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

假设产品想在项目详情页显示最近活跃的会话。先查现有 `GET /api/projects/{project_id}/threads` 能否直接满足，再决定是否需要新接口。本节只讲开发路径，不增加路由。案例用户为 u-demo，项目用 proj-demo 指代。

## 沿同类实现看五个决定

```mermaid
sequenceDiagram
  participant C as 项目页
  participant R as projects 路由
  participant P as ProjectRepository
  participant T as thread_store
  C->>R: GET 项目内线程
  R->>R: projects.read 和 threads.read
  R->>P: 当前用户能读取项目吗
  alt 项目不可见
    R-->>C: 404
  else 可读取
    R->>T: 按项目和可见范围检索
    T-->>R: 有限条数的行
    R-->>C: ProjectThreadResponse 列表
  end
```

箭头体现先验证父资源再查询子集。没有独立模型调用、写事务或后台任务。图中权限名用点表示资源和动作的组合。

|决定|当前代码怎样做|仿照时先问什么|
|---|---|---|
|放在哪里|[`create_app 挂载`](../../../../backend/app/gateway/app.py#L1321) 与 [`projects.py · list_project_threads`](../../../../backend/app/gateway/routers/projects.py#L194)|同一资源已有 Router 时优先复用。新业务域看 [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 是否已有贡献点|
|怎样定义返回值|[`projects.py · ProjectThreadResponse`](../../../../backend/app/gateway/routers/projects.py#L56) 只提供线程 ID、显示名、时间与处理过的 metadata|页面真正需要哪些字段，能否删除不必要的内部信息|
|检查哪两层权限|两个 require_permission 分别检查项目和线程，随后 [`sql.py · get`](../../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L88) 核对项目归属|如果只拿到 project_id 能否越权，缺权限与资源不可见的语义是否相同|
|怎样查数据|thread_store.search 带 project_id、archived=False、exclude_metadata_keys、limit、offset。该路由不在内存中先取全量再分页|“最近”依赖哪一列、排序稳定吗，需要新的仓储方法或复合索引吗|
|怎样验证|[`test_projects_router.py · test_project_threads_lists_members_only`](../../../../backend/tests/test_projects_router.py#L207)、[`test_projects_router.py · test_project_threads_requires_threads_read`](../../../../backend/tests/test_projects_router.py#L252)、[`test_projects_router.py · test_project_threads_wire_shape_is_narrow`](../../../../backend/tests/test_projects_router.py#L316)|外部用户、归档、空列表、边界分页、响应脱敏都要能独立断言|

简化请求 `GET /api/projects/proj-demo/threads?limit=10&offset=0`。停在处理器，观察 project_id 与当前身份。先用自己可见的项目，预期返回列表，包含 th-demo 时再核对其实际归属。切换到另一名无权用户，沿 [`projects.py · _not_found`](../../../../backend/app/gateway/routers/projects.py#L91) 检查 404。limit 的边界由 Query 声明决定，参见 [`test_projects_router.py · test_project_threads_rejects_out_of_bounds_pagination`](../../../../backend/tests/test_projects_router.py#L233)。

## 若需求实际是“让聊天助手查询工单”

1. 先看 [业务连接中心](../modules/business.md)。若已有被允许的只读接口和明确的输入输出合同，可在现有系统下配置连接、导入或定义 HTTP 操作、派生工具、测试并发布，给使用人授权。新字段映射按适配器处理。不要让模型拼任意 URL。
2. 若需要新增协议，先读 [`schemas.py · RestOperation`](../../../../backend/app/aiwp/business/schemas.py#L505)、[`sources.py · read`](../../../../backend/app/aiwp/business/sources.py#L315)、[`service.py · invocation`](../../../../backend/app/aiwp/business/service.py#L637) 与 [`service.py · record_read`](../../../../backend/app/aiwp/business/service.py#L835)。明确谁解析凭据、如何复验授权、怎样限制分页和响应、失败如何记录。仿照 [`test_aiwp_business_postgres.py · test_manage_publish_read_and_export_across_users`](../../../../backend/tests/test_aiwp_business_postgres.py#L569) 先覆盖无权限、空结果和重复读取。
3. 若需求只是本地项目资料，读 [`tools.py · list_project_documents`](../../../../backend/packages/harness/deerflow/projects/tools.py#L162) 与 [`tools.py · _resolve_pin_and_repo`](../../../../backend/packages/harness/deerflow/projects/tools.py#L53)，再看 [`agent.py · _append_project_document_tools_if_pinned`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L203)。工具运行时应使用真实项目快照，不能让模型声明任意所有者。跨会话读还有 [`conversation.py · read_conversation`](../../../../backend/packages/harness/deerflow/tools/conversation.py#L26) 与 [`conversation_reader.py`](../../../../backend/app/gateway/conversation_reader.py) 的显式引用范围。
4. 改动边界跨到宿主时，对照 [`run_admission.py`](../../../../backend/packages/extension-api/deerflow_extension_api/run_admission.py)、[`injection.py · inject_middlewares`](../../../../backend/packages/harness/deerflow/extensions/injection.py#L19) 与 [`test_harness_boundary.py`](../../../../backend/tests/test_harness_boundary.py)。接口和工具共用授权判断，新接口不能绕开已有服务。若要新增业务表，走独立迁移并检查回滚和跨表一致性。

用于今后验证的命令示例，在 backend 且已准备隔离测试环境时运行。项目权限这条本次未运行，SSE 用例已在定向测试中运行。

```bash
python -m pytest tests/test_projects_router.py::test_project_threads_requires_threads_read -q
python -m pytest tests/test_gateway_services.py::test_sse_consumer_emits_gap_without_cancelling_run -q
```

**最后自检**　面向页面的“最近会话”应能回答排序与过滤。面向模型的“我的工单”还要能说明“我”在源系统如何确定，以及模型最终只看到哪些字段。
