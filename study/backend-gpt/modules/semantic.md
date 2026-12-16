# 业务语义从草稿到模型可用的口径

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

“销售额”究竟用开票额还是实收额？数据库给出两列，分析口径还需要指标定义、时间字段、粒度、关联和适用范围。先核对模型实际引用的语义版本。

## 管理员整理语义

以下接口统一以 `/api/aiwp/v1/semantic` 为前缀。[`config.py · SemanticConfig`](../../../../backend/app/aiwp/semantic/config.py#L14) 默认关闭。AIWP 安装时把 SemanticService 与模型服务、数据源、分析服务相互连接。[`service.py · execute`](../../../../backend/app/aiwp/semantic/service.py#L185) 校验配置、开启状态与功能表。部分历史读取另有例外。[`service.py · start`](../../../../backend/app/aiwp/semantic/service.py#L104) 先依赖分析仓储，再检查功能表，分别启动编译、反馈挖掘和按需向量索引。写请求另查 [`router.py · write_actor`](../../../../backend/app/aiwp/semantic/router.py#L123) 的预期用户校验。

1. `POST /scopes/ensure` → [`router.py · ensure_scope`](../../../../backend/app/aiwp/semantic/router.py#L157) → [`repository.py · ensure_scope`](../../../../backend/app/aiwp/semantic/repository.py#L275) 确认范围。[`models.py`](../../../../backend/app/aiwp/semantic/models.py) 通过 scope、版本、条目和关系区分某个分析上下文的编辑态与已发布内容。权限判定还看 [`permissions.py`](../../../../backend/app/aiwp/semantic/permissions.py)。
2. `GET /scopes/{scope_id}/compile-plan` 看计划。`POST …/compile` → [`router.py · submit_compile`](../../../../backend/app/aiwp/semantic/router.py#L238) → [`jobs.py · submit`](../../../../backend/app/aiwp/semantic/jobs.py#L311)。用 job_id 跟踪编译，查看 [`compile_plan.py`](../../../../backend/app/aiwp/semantic/compile_plan.py) 如何分解工作，[`native_compiler.py`](../../../../backend/app/aiwp/semantic/native_compiler.py) 如何生成候选。恢复由 [`jobs.py · resume`](../../../../backend/app/aiwp/semantic/jobs.py#L468) 重新核对输入。任务存在不保证已经发布。
3. 采样由 [`sampling_policy.py`](../../../../backend/app/aiwp/semantic/sampling_policy.py) 和 [`jobs.py · _collect_profiles`](../../../../backend/app/aiwp/semantic/jobs.py#L940) 控制，结合 [`pii_classifier.py`](../../../../backend/app/aiwp/semantic/pii_classifier.py) 和隐藏列。[`fk_recall.py`](../../../../backend/app/aiwp/semantic/fk_recall.py) 召回候选关系，[`jobs.py · _verify_fks`](../../../../backend/app/aiwp/semantic/jobs.py#L1043) 与 [`fk_verifier.py`](../../../../backend/app/aiwp/semantic/fk_verifier.py) 提供实证。这里得到的是可用关联证据，不会给业务库新增约束。
4. 编辑后看 [`validator.py`](../../../../backend/app/aiwp/semantic/validator.py)、[`metric_preview.py`](../../../../backend/app/aiwp/semantic/metric_preview.py) 与 [`diff_engine.py`](../../../../backend/app/aiwp/semantic/diff_engine.py)。`POST /scopes/{scope_id}/draft/publish` → [`governance.py · publish_direct`](../../../../backend/app/aiwp/semantic/governance.py#L404) → [`governance.py · _publish`](../../../../backend/app/aiwp/semantic/governance.py#L369)。修订不匹配可报 semantic_publish_cas_conflict，快照过期有 semantic_snapshot_stale。共享源启用 require_two_person_review 时，[`governance.py · _check_direct_publish`](../../../../backend/app/aiwp/semantic/governance.py#L144) 拒绝直接发布，再走 submit_review 和 publish_review。

## 分析时的检索

[`admission.py · _prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52) 调 [`service.py · freeze_run_contexts`](../../../../backend/app/aiwp/semantic/service.py#L415) 固定当次语义信息。工具 [`semantic_tool.py · search_semantics`](../../../../backend/app/aiwp/data_agent/semantic_tool.py#L258) 使用 [`service.py · retrieve_for_run`](../../../../backend/app/aiwp/semantic/service.py#L469) 重新查主体、Run、上下文、可见范围和已冻结版本。新发布的版本不能被假定已替换旧 Run 中的引用。

按问题从以下位置跟读，目录搜索预览与真实 Run 的可见投影有差异。

- [`retrieval.py · project_version`](../../../../backend/app/aiwp/semantic/retrieval.py#L194) 与 [`retrieval.py · retrieve`](../../../../backend/app/aiwp/semantic/retrieval.py#L534) 先关注允许暴露的实体、字段、指标及游标。[`lexical_index.py`](../../../../backend/app/aiwp/semantic/lexical_index.py)、[`vector_index.py`](../../../../backend/app/aiwp/semantic/vector_index.py) 和 [`hybrid_ranker.py · fuse`](../../../../backend/app/aiwp/semantic/hybrid_ranker.py#L160) 负责文本、向量和融合，[`hybrid_ranker.py · rerank`](../../../../backend/app/aiwp/semantic/hybrid_ranker.py#L199) 还取决于重排配置和可用模型。查看实际召回方式、索引代次及降级标记，不能从 enabled 推断远端模型已调用。
- [`topology.py`](../../../../backend/app/aiwp/semantic/topology.py) 与 [`join_planner.py`](../../../../backend/app/aiwp/semantic/join_planner.py) 处理关系图和连接建议。[`semantic_tool.py · check_join_inputs`](../../../../backend/app/aiwp/data_agent/semantic_tool.py#L191) 是从模型所选对象反查关系的入口。最终执行依旧经过只读 SQL 策略。
- [`feedback_service.py · submit`](../../../../backend/app/aiwp/semantic/feedback_service.py#L422) 和 [`feedback_mining.py`](../../../../backend/app/aiwp/semantic/feedback_mining.py) 收集提案。脱敏见 [`sql_redactor.py`](../../../../backend/app/aiwp/semantic/sql_redactor.py)，精炼、采纳、拒绝分别看 refine、adopt、reject，另有 [`feedback_service.py · adopt_and_publish`](../../../../backend/app/aiwp/semantic/feedback_service.py#L1028)。收到反馈后要看走到了哪一步，不能直接把建议当成正式口径。

第一处断点建议放在 retrieve_for_run，抄下 scope、版本与可见对象再倒查发布。改动核对 [`test_aiwp_semantic_publish_drift.py`](../../../../backend/tests/test_aiwp_semantic_publish_drift.py)、[`test_aiwp_semantic_hybrid_retrieval.py`](../../../../backend/tests/test_aiwp_semantic_hybrid_retrieval.py)、[`test_aiwp_semantic_retrieval_join.py`](../../../../backend/tests/test_aiwp_semantic_retrieval_join.py)、[`test_aiwp_semantic_pii_and_optout.py`](../../../../backend/tests/test_aiwp_semantic_pii_and_optout.py) 和 [`test_aiwp_semantic_feedback_api.py`](../../../../backend/tests/test_aiwp_semantic_feedback_api.py)。

**要点**　口径需要同时满足版本、权限和当前对象可用性。

**自测**　启用向量索引就能解决同名指标吗？仍要查业务定义、候选范围及歧义处理。

本章接口可按处理器查阅 [semantic](../appendices/http.md#aiwp-semantic-router)。
