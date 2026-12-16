# 从销售库查询到分析证据

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

模拟 u-demo 在 th-demo 发起 run-6。开发库有 sales 表且允许 region 和 amount 两列。已创建数据源并完成元数据扫描，用户有该上下文的权限。假定满足 V2 条件，工具视图以当次结果为准。

```mermaid
sequenceDiagram
  participant C as 用户
  participant G as DataRunAdmission
  participant L as 主 Agent
  participant D as DataAgentService
  participant Q as DataSourceService
  participant X as 只读数据源替身
  C->>G: 绑定修订和问题
  G->>G: 冻结范围
  G-->>L: 本轮能力
  L->>D: query_data_source
  D->>Q: submit
  Q-->>D: query_id
  Q->>X: 校验范围后执行
  X-->>Q: 有界结果
  D->>Q: 查询状态并取结果
  D-->>L: 预览及证据标识
  L->>D: submit_analysis
  D-->>L: 提交回执或修正原因
```

箭头省略语义与业务说明的可选读取。队列返回 query_id 时数据库可能还没有执行。

|动作|断点和示意值|
|---|---|
|选库|[`prepare-run.ts`](../../../../frontend/src/core/data-agent/prepare-run.ts) 读取当前绑定修订，[`router.py · binding_put`](../../../../backend/app/aiwp/data_agent/router.py#L222) 保存选择。假设成功后 revision 为 3|
|发问|`{"context":{"data_analysis":{"expected_binding_revision":3}}}` 是聊天体中的局部字段。[`提取意图`](../../../../backend/app/gateway/services.py#L2482) → [`admission.py · _prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52)，检查 ctx-sales、snapshot、tool_profile 和语义版本|
|选口径|[`tools.py · _view`](../../../../backend/app/aiwp/data_agent/tools.py#L420) 显示本次工具，按配置选择 search_semantics 或 describe_data_source，核对“销售额”字段是否含退款。业务说明见 [`runtime.py · require_query`](../../../../backend/app/aiwp/data_agent/business_context/runtime.py#L104)|
|申请查询|[`tools.py · query_data_source`](../../../../backend/app/aiwp/data_agent/tools.py#L254) 的输入示意为 `{"context_id":"ctx-sales","sql":"SELECT region, SUM(amount) AS total FROM sales GROUP BY region"}`。限定测试数据，实际 schema、引用与方言以授权目录为准|
|执行|[`query_policy.py · validate`](../../../../backend/app/aiwp/data_agent/query_policy.py#L33)、[`repository.py · admit`](../../../../backend/app/aiwp/data_sources/repository.py#L456)、[`service.py · _execute_sync_measured`](../../../../backend/app/aiwp/data_sources/service.py#L584)，记下 query_id 的别名 Q6、state、row_count 与截断标志。先确认 succeeded，再比较预览中的地区合计|
|提交|[`submission.py · verify_and_record_submission`](../../../../backend/app/aiwp/data_agent/submission.py#L516) 核对 evidence_query_ids 是否仅引用本次成功查询。Q6 是别名，实际使用返回 ID。`GET /api/threads/th-demo/runs/run-6/data-analysis` 看运行投影，`GET /api/threads/th-demo/data-queries/{query_id}` 看查询详情|
|导出|[`router.py · query_export`](../../../../backend/app/aiwp/data_agent/router.py#L180) 复核身份和可用性。报告文件再走 [`delivery_publication.py · verified_deliveries`](../../../../backend/app/aiwp/data_agent/delivery_publication.py#L174) 与成果通道|

模拟故障时，先让第二个标签页更新绑定，核对旧修订被拒绝的分支。再用另一 Run 的成功 ID 检查证据拒绝。最后检查空集返回能否被正确陈述。读 [`test_aiwp_data_agent_postgres.py · test_concurrent_binding_cas_has_only_one_winner`](../../../../backend/tests/test_aiwp_data_agent_postgres.py#L257)、[`test_aiwp_data_agent_v2_submission.py · test_invalid_query_ids_are_repairable_and_only_same_run_success_ids_are_disclosed`](../../../../backend/tests/test_aiwp_data_agent_v2_submission.py#L124) 和 [`test_aiwp_data_agent_v2_submission.py · test_answer_with_a_real_empty_result_persists_an_authoritative_receipt`](../../../../backend/tests/test_aiwp_data_agent_v2_submission.py#L131)。
