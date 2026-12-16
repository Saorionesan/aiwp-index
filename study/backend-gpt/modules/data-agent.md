# Data Agent 如何把自然语言变成带证据的分析

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户选择销售库问“哪些地区的退款率最高”。最先需要确认的是线程究竟绑定了哪个库、哪份历史快照，以及用户当下还能不能使用这些对象。模型提出 SQL，服务端负责判断可执行范围和结果归属。

## 管理员准备一次，线程按需绑定

1. [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 安装 DataAgentService 和 DataRunAdmission，并给服务接上语义、数据源与业务资料。[`config.py · DataAgentConfig`](../../../../backend/app/aiwp/data_agent/config.py#L65) 的 enabled 默认 false，内部 v2.enabled 是另一个条件。路由仍可能出现在接口表。[`service.py · start`](../../../../backend/app/aiwp/data_agent/service.py#L87) 在数据源仓储已就绪时建立分析仓储、导出恢复、资料、查询策略、发布与维护任务。即便隐藏分析工具，查询策略仍可留在数据源服务中。先读 `GET /api/aiwp/v1/data-analysis/capabilities`。
2. [`router.py · prepare`](../../../../backend/app/aiwp/data_agent/router.py#L121) 接收 `POST /api/aiwp/v1/data-sources/{source_id}/analysis-contexts/prepare`，[`schemas.py · PrepareRequest`](../../../../backend/app/aiwp/data_agent/schemas.py#L58) 需要 database、expected_revision、client_request_id，可选 schema 和 objects。[`DataAgentService.prepare`](../../../../backend/app/aiwp/data_agent/service.py#L259) 获取任务后创建异步扫描，[`service.py · _scan`](../../../../backend/app/aiwp/data_agent/service.py#L296) 读取目录，[`repository.py · complete_scan`](../../../../backend/app/aiwp/data_agent/repository.py#L475) 按 claim_token 交付对象与完整性信息。用 `GET /api/aiwp/v1/data-source-scan-jobs/{job_id}` 看结果。
3. [`models.py`](../../../../backend/app/aiwp/data_agent/models.py) 区分 ContextRow、ScanJobRow、SnapshotRow 和 AnnotationRow。schema、policy、annotations、snapshot diff 都归上下文。旧注释能否沿用取决于对象和版本。[`router.py · policy_put`](../../../../backend/app/aiwp/data_agent/router.py#L150) 是查列策略的入口，发布的语义另见 [业务语义](semantic.md)。
4. `PUT /api/threads/{thread_id}/data-sources` → [`router.py · binding_put`](../../../../backend/app/aiwp/data_agent/router.py#L222) → [`repository.py · put_bindings`](../../../../backend/app/aiwp/data_agent/repository.py#L879) 更新 ThreadBindingRow。以下是简化的虚构请求，只表示该上下文内的 all 模式，仍受服务端范围限制。

```json
{"expected_revision":0,"analysis_requested":true,"bindings":[{"context_id":"ctx-sales","mode":"all"}]}
```

## 一次运行如何固定范围

在 [`admission.py · _prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52) 停住，对照 request.auth_source、assistant_id、hint、binding.revision、payload.contexts。普通分析启用或要求恢复时需要 session，assistant_id 只接受空或 lead_agent。非交互请求可能收到 interactive_session_required，其他助手可收到 invalid_analysis_request。组织分派有独立的 verified_intent、归属和绑定一致性验证。不要把它当作普通计划或 API 复用会话的入口。

若带本模块意图，只接受非负整数 expected_binding_revision 这一项。[`repository.py · freeze`](../../../../backend/app/aiwp/data_agent/repository.py#L930) 冻结上下文，恢复分支还要核对原 Run。已提交后的动作见 [`admission.py · committed`](../../../../backend/app/aiwp/data_agent/admission.py#L189) 与 aiwp_data_run_snapshots。启用分析会限制外部追踪，记忆写许可还受当前配置约束。

新 Run 取得 v2_tier_a 需要 V2 有效、会话与助手合适、分析打开、上下文非空且方言均支持。语义打开时另调用 [`service.py · freeze_run_contexts`](../../../../backend/app/aiwp/semantic/service.py#L415)，可在 semantic_unavailable 时保留非融合路径。[`tools.py · _view`](../../../../backend/app/aiwp/data_agent/tools.py#L420) 依据 guardrail 和 semantic_fusion_enabled 改变模型能看见的工具。融合时隐藏 describe_data_source，非融合时隐藏 search_semantics。元数据额度和整体额度耗尽的处理也不同。

## 业务资料如何影响 SQL

数据库术语说明与公司制度库有不同的来源。`/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context` 的 [`router.py · put`](../../../../backend/app/aiwp/data_agent/business_context/router.py#L77) 保存说明，[`files.py · upload`](../../../../backend/app/aiwp/data_agent/business_context/files.py#L155) 与 [`files.py · _parse`](../../../../backend/app/aiwp/data_agent/business_context/files.py#L228) 接收和提取附件。版本、资产、存储预算和本轮加载记录见 [`models.py`](../../../../backend/app/aiwp/data_agent/business_context/models.py)。先看 context 权限，再看当前版本和资产能否读取。

[`repository.py · freeze`](../../../../backend/app/aiwp/data_agent/business_context/repository.py#L233) 保存本轮引用，[`runtime.py · inject`](../../../../backend/app/aiwp/data_agent/business_context/runtime.py#L82) 将必要信息放进模型请求，`read_database_context` 经 [`tools.py · read_database_context`](../../../../backend/app/aiwp/data_agent/tools.py#L285) 按范围读取。[`runtime.py · require_query`](../../../../backend/app/aiwp/data_agent/business_context/runtime.py#L104) 在需要的资料未准备好时可拒绝查询并给出 business_context_not_ready。`GET /api/threads/{thread_id}/runs/{run_id}/business-context-sources` 是查本次引用的入口。管理者事后编辑说明，诊断时仍应对照原运行的版本。

## 生成、校验、执行、交付

|观察点|输入、实际动作和输出|
|---|---|
|[`tools.py · list_data_sources`](../../../../backend/app/aiwp/data_agent/tools.py#L177)、[`v2_prompt.py`](../../../../backend/app/aiwp/data_agent/v2_prompt.py)|模型看允许的上下文和分析指引，选择范围及口径。SQL 文本可从模型调用参数观察，不能假定有单独固定的 SQL 生成服务|
|[`tools.py · query_data_source`](../../../../backend/app/aiwp/data_agent/tools.py#L254)|接收 context_id、sql 和可选 title，结合 tool_call_id 计算发生标识。[`service.py · execute_query`](../../../../backend/app/aiwp/data_agent/service.py#L345) 记录计时和可修正错误|
|[`service.py · _execute_query_measured`](../../../../backend/app/aiwp/data_agent/service.py#L381)|核对取消、预算、业务资料、已发布重放、current_context。准备受信查询上下文，向 DataSourceService.submit 提交，轮询状态。超时或取消路径会尝试停止查询|
|[`query_policy.py · validate`](../../../../backend/app/aiwp/data_agent/query_policy.py#L33) → [`sql.py · validate_scoped_sql`](../../../../backend/app/aiwp/data_agent/sql.py#L195)|在准入和物理执行路径按对象和列收窄范围。隐藏列、不可见对象及失效绑定都要在服务端处理。真实驱动路径见 [数据源](sources.md)|
|[`publication.py · publish`](../../../../backend/app/aiwp/data_agent/publication.py#L112)、[`preview.py`](../../../../backend/app/aiwp/data_agent/preview.py)|将查询结果与用户、线程、query_id 对齐。给模型有界预览。区分空结果、截断、可用数据集和已过期文件|
|[`tools.py · submit_analysis`](../../../../backend/app/aiwp/data_agent/tools.py#L312) → [`submission.py · verify_and_record_submission`](../../../../backend/app/aiwp/data_agent/submission.py#L516)|V2 核对 outcome、evidence_query_ids、使用的指标和推断连接等。绑定版还可含 outputs、adjustment、result_mode。旧视图不一定提供此工具|
|[`tools.py · _delivery`](../../../../backend/app/aiwp/data_agent/tools.py#L370) → [`delivery_publication.py · prepare_delivery_manifests`](../../../../backend/app/aiwp/data_agent/delivery_publication.py#L118)|处理 present_files 的分析交付，核对 [`delivery.py · AnalysisManifest`](../../../../backend/app/aiwp/data_agent/delivery.py#L113) 的来源、输出、脚本与检查引用。另有 [`router.py · query_export`](../../../../backend/app/aiwp/data_agent/router.py#L180) → [`exports.py · prepare`](../../../../backend/app/aiwp/data_agent/exports.py#L356) 的数据导出路径|

改读写时同时看 [`test_aiwp_data_agent_v2_admission.py`](../../../../backend/tests/test_aiwp_data_agent_v2_admission.py)、[`test_aiwp_data_agent_v2_submission.py`](../../../../backend/tests/test_aiwp_data_agent_v2_submission.py)、[`test_aiwp_data_agent_sql.py`](../../../../backend/tests/test_aiwp_data_agent_sql.py)、[`test_aiwp_data_agent_delivery_publication.py`](../../../../backend/tests/test_aiwp_data_agent_delivery_publication.py) 和 [`test_aiwp_data_business_context_runtime.py`](../../../../backend/tests/test_aiwp_data_business_context_runtime.py)。[数据库断点案例](../walkthroughs/database.md) 给出具体的查证顺序。

**要点**　分析答案的依据是当时允许的上下文和实际成功的查询。

**自测**　切换到新库后能用旧 query_id 给新分析作证吗？先核对本轮、线程、上下文和提交证据检查，不能只凭结果文件仍存在。

本章接口可按处理器查阅 [data_agent](../appendices/http.md#aiwp-data-agent-router) · [business_context](../appendices/http.md#aiwp-data-agent-business-context-router)。
