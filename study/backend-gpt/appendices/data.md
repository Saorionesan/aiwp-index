# 数据表、迁移与状态

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

本次定位到 132 个表声明。按两套业务代码中的显式 SQLAlchemy 模型声明分组。表名链接到模型，字段为 Python 属性，★ 标主键，优先展示身份、关联、版本与状态。继承字段按同文件基类展开。这里只列定位最有用的字段，完整列、索引和唯一约束点开模型查看。未连接实际数据库，第三方 Checkpointer、Store、缓存、文件、远端索引不在此表数内。

## 查哪一种状态

|问题|状态与依据|
|---|---|
|本轮模型执行|[`schemas.py · RunStatus`](../../../../backend/packages/harness/deerflow/runtime/runs/schemas.py#L17) 的 pending、running、success、error、timeout、interrupted。未将超时枚举当作所有错误的实际分支|
|计划发生记录|[`model.py · ScheduledTaskRunStatus`](../../../../backend/packages/harness/deerflow/persistence/scheduled_tasks/model.py#L56) 定义的 queued、launching、running、success、unmet、failed、skipped、interrupted|
|查询是否执行成功|[`service.py · _execute_measured`](../../../../backend/app/aiwp/data_sources/service.py#L753) 的 succeeded、failed、rejected、timeout、interrupted、cancelled。另查截断和结果有效期|
|工单能否宣称已写|[`operations.py · finish`](../../../../backend/app/aiwp/business/operations.py#L666)，先查 pending_confirmation、queued、executing，再区分 succeeded、failed、pending_verification 与 outcome_unknown 等结果|
|组织任务是否结束|[`contract.py`](../../../../backend/app/aiwp/organization/contract.py) 分开解释 TaskStatus 与 AssignmentStatus。completed 和 succeeded 属于两套字段|
|制度能否引用|[`jobs.py · publish`](../../../../backend/app/aiwp/knowledge_center/jobs.py#L238) 看 process_status、blocks_retrieval 与代次，再读 [`retrieval.py · recheck`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L245)|

## 关系和约束

业务关联按 ID 追踪。以下为迁移中能直接定位的历史物理约束示例。[`基础版本`](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0001_baseline.py#L213) 包含 channel_connections 引用，[`批次迁移`](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0016_subagent_batches.py#L76) 包含 batch_id，[`偏好迁移`](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0023_user_preferences.py#L18) 引用 users。AIWP 迁移还需核对实际 DDL 和运行库，不能从单个 ORM 属性或命名推断级联。逻辑关系的处理示例见 [`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 的写事务与 [`repository.py · accept`](../../../../backend/app/aiwp/knowledge_center/repository.py#L489) 的父资源检查。

## Harness · agents/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`agents`](../../../../backend/packages/harness/deerflow/persistence/agents/model.py#L24)|AgentRow|★`id`、`user_id`、`created_at`、`updated_at`、`name`、`config`、`soul`|

## Harness · channel_connections/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`channel_connections`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L17)|ChannelConnectionRow|★`id`、`status`、`owner_user_id`、`external_account_id`、`workspace_id`、`bot_user_id`、`created_at`、`updated_at`、`last_seen_at` 等|
|[`channel_credentials`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L66)|ChannelCredentialRow|★`connection_id`、`version`、`expires_at`、`refresh_expires_at`、`updated_at`、`encrypted_access_token`、`encrypted_refresh_token`、`token_type`、`encrypted_extra_json`|
|[`channel_oauth_states`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L84)|ChannelOAuthStateRow|★`state_hash`、`owner_user_id`、`expires_at`、`consumed_at`、`created_at`、`provider`、`code_verifier_encrypted`、`nonce_hash`、`redirect_after` 等|
|[`channel_conversations`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L100)|ChannelConversationRow|★`id`、`thread_id`、`connection_id`、`owner_user_id`、`external_conversation_id`、`external_topic_id`、`created_at`、`updated_at`、`provider`|

## Harness · feedback/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`feedback`](../../../../backend/packages/harness/deerflow/persistence/feedback/model.py#L13)|FeedbackRow|★`feedback_id`、`run_id`、`thread_id`、`user_id`、`message_id`、`created_at`、`rating`、`comment`|

## Harness · login_throttle/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`login_throttle`](../../../../backend/packages/harness/deerflow/persistence/login_throttle/model.py#L24)|LoginThrottleRow|`locked_at`、`updated_at`、`ip`、`fail_count`、`lock_duration_seconds`|

## Harness · managed_subagents/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`managed_subagents`](../../../../backend/packages/harness/deerflow/persistence/managed_subagents/model.py#L13)|ManagedSubagentRow|★`id`、`created_at`、`updated_at`、`name`、`definition`|

## Harness · mcp_tasks/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`mcp_tasks`](../../../../backend/packages/harness/deerflow/persistence/mcp_tasks/model.py#L17)|McpTaskRow|★`id`、`user_id`、`thread_id`、`run_id`、`status`、`tool_call_id`、`remote_task_id`、`notification_status`、`event_version` 等|

## Harness · models/run_event.py

|表与定义|模型|定位字段|
|---|---|---|
|[`run_events`](../../../../backend/packages/harness/deerflow/persistence/models/run_event.py#L14)|RunEventRow|★`id`、`thread_id`、`run_id`、`user_id`、`created_at`、`event_type`、`category`、`content`、`event_metadata` 等|
|[`run_event_thread_seq`](../../../../backend/packages/harness/deerflow/persistence/models/run_event.py#L39)|RunEventThreadSeqRow|★`thread_id`、`seq`|

## Harness · notification_deliveries/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`notification_deliveries`](../../../../backend/packages/harness/deerflow/persistence/notification_deliveries/model.py#L26)|NotificationDeliveryRow|★`id`、`run_id`、`status`、`task_id`、`task_run_id`、`owner_user_id`、`available_at`、`created_at`、`updated_at` 等|

## Harness · personal_access_tokens/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`personal_access_tokens`](../../../../backend/packages/harness/deerflow/persistence/personal_access_tokens/model.py#L13)|PersonalAccessTokenRow|★`id`、`user_id`、`expires_at`、`last_used_at`、`created_at`、`revoked_at`、`name`、`token_digest`、`scopes`|

## Harness · projects/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`projects`](../../../../backend/packages/harness/deerflow/persistence/projects/model.py#L33)|ProjectRow|★`id`、`user_id`、`status`、`created_at`、`updated_at`、`name`、`instructions`、`presentation`|
|[`project_documents`](../../../../backend/packages/harness/deerflow/persistence/projects/model.py#L50)|ProjectDocumentRow|★`id`、`user_id`、`project_id`、`source_thread_id`、`trashed_at`、`created_at`、`updated_at`、`name`、`stored_relpath` 等|

## Harness · run/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`runs`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L13)|RunRow|★`run_id`、`thread_id`、`user_id`、`status`、`assistant_id`、`idempotency_key`、`turn_id`、`follow_up_to_run_id`、`owner_worker_id` 等|
|[`run_change_clock`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L94)|RunChangeClockRow|★`id`、`value`|
|[`auxiliary_model_usage`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L103)|AuxiliaryModelUsageRow|★`invocation_id`、`thread_id`、`user_id`、`status`、`created_at`、`incarnation`、`snapshot`|

## Harness · scheduled_task_events/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`scheduled_task_events`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_events/model.py#L21)|ScheduledTaskEventRow|`user_id`、`thread_id`、`task_id`、`occurrence_id`、`after_run_id`、`created_at`、`id`、`anchor`、`event` 等|

## Harness · scheduled_task_runs/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`scheduled_task_runs`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/model.py#L11)|ScheduledTaskRunRow|★`id`、`thread_id`、`run_id`、`status`、`task_id`、`stop_requested_run_id`、`lease_expires_at`、`started_at`、`finished_at` 等|

## Harness · scheduled_tasks/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`scheduled_tasks`](../../../../backend/packages/harness/deerflow/persistence/scheduled_tasks/model.py#L12)|ScheduledTaskRow|★`id`、`user_id`、`thread_id`、`status`、`origin_thread_id`、`end_at`、`assistant_id`、`next_run_at`、`last_run_at` 等|

## Harness · subagent_batches/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`subagent_batches`](../../../../backend/packages/harness/deerflow/persistence/subagent_batches/model.py#L12)|SubagentBatchRow|★`id`、`user_id`、`thread_id`、`run_id`、`status`、`tool_call_id`、`submission_key`、`created_at`、`updated_at` 等|
|[`subagent_batch_items`](../../../../backend/packages/harness/deerflow/persistence/subagent_batches/model.py#L39)|SubagentBatchItemRow|★`id`、`status`、`batch_id`、`item_key`、`lease_expires_at`、`cancel_requested_at`、`started_at`、`completed_at`、`created_at` 等|

## Harness · thread_meta/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`threads_meta`](../../../../backend/packages/harness/deerflow/persistence/thread_meta/model.py#L13)|ThreadMetaRow|★`thread_id`、`user_id`、`status`、`assistant_id`、`project_id`、`created_at`、`updated_at`、`metrics_revision`、`incarnation` 等|

## Harness · thread_reads/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`thread_read_markers`](../../../../backend/packages/harness/deerflow/persistence/thread_reads/model.py#L19)|ThreadReadMarkerRow|`user_id`、`thread_id`、`updated_at`、`seen_change_seq`|
|[`thread_read_versions`](../../../../backend/packages/harness/deerflow/persistence/thread_reads/model.py#L34)|ThreadReadVersionRow|`user_id`、`version`|

## Harness · user/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`user_preferences`](../../../../backend/packages/harness/deerflow/persistence/user/model.py#L35)|UserPreferenceRow|★`user_id`、★`key`、`value`|
|[`users`](../../../../backend/packages/harness/deerflow/persistence/user/model.py#L44)|UserRow|★`id`、`status`、`created_at`、`oauth_id`、`token_version`、`last_login_at`、`email`、`username`、`password_hash` 等|

## Harness · webhook_delivery/model.py

|表与定义|模型|定位字段|
|---|---|---|
|[`webhook_deliveries`](../../../../backend/packages/harness/deerflow/persistence/webhook_delivery/model.py#L20)|WebhookDeliveryRow|`workspace_id`、`chat_id`、`message_id`、`channel`、`first_seen`|

## AIWP · browser_governance/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_sandbox_controllers`](../../../../backend/app/aiwp/browser_governance/models.py#L26)|SandboxControllerRow|★`id`、`instance_key`、`owner_user_id`、`remote_id`、`renewal_owner_id`、`updated_at`、`container_mode`、`phase`、`generation` 等|
|[`aiwp_sandbox_operations`](../../../../backend/app/aiwp/browser_governance/models.py#L43)|SandboxOperationRow|★`id`、`user_id`、`status`、`created_at`、`updated_at`、`controller_id`、`owner_worker_id`、`remote_resource_id`、`browser_session_id` 等|
|[`aiwp_browser_sessions`](../../../../backend/app/aiwp/browser_governance/models.py#L67)|BrowserSessionRow|★`id`、`user_id`、`thread_id`、`status`、`controller_id`、`isolation_session_id`、`worker_run_id`、`policy_version`、`last_touched_at` 等|
|[`aiwp_browser_domain_policies`](../../../../backend/app/aiwp/browser_governance/models.py#L92)|DomainPolicyRow|★`id`、`version`、`created_at`、`updated_at`、`system_id`、`deleted_at`、`name`、`origin`、`host_pattern` 等|
|[`aiwp_browser_auth_states`](../../../../backend/app/aiwp/browser_governance/models.py#L117)|AuthStateRow|★`id`、`user_id`、`system_id`、`policy_id`、`key_id`、`state_version`、`expires_at`、`updated_at`、`origin` 等|
|[`aiwp_browser_session_auth_bindings`](../../../../backend/app/aiwp/browser_governance/models.py#L136)|SessionAuthBindingRow|★`id`、`user_id`、`session_id`、`auth_state_id`、`policy_id`、`policy_version`、`created_at`、`revocation_epoch`|
|[`aiwp_browser_audit_logs`](../../../../backend/app/aiwp/browser_governance/models.py#L149)|AuditLogRow|★`id`、`user_id`、`actor_id`、`thread_id`、`session_id`、`system_id`、`policy_id`、`policy_version`、`trace_id` 等|
|[`aiwp_browser_handoffs`](../../../../backend/app/aiwp/browser_governance/models.py#L174)|HandoffRow|★`id`、`user_id`、`thread_id`、`status`、`created_at`、`updated_at`、`source_run_id`、`tool_call_id`、`session_id` 等|

## AIWP · business/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_business_systems`](../../../../backend/app/aiwp/business/models.py#L25)|SystemRow|★`id`、`revision`、`owner_id`、`status`、`tenant_id`、`created_at`、`context_version`、`name`、`description` 等|
|[`aiwp_business_connections`](../../../../backend/app/aiwp/business/models.py#L40)|ConnectionRow|★`id`、`revision`、`status`、`created_at`、`system_id`、`key_id`、`config_version`、`tested_at`、`settings` 等|
|[`aiwp_business_capabilities`](../../../../backend/app/aiwp/business/models.py#L54)|CapabilityRow|★`id`、`revision`、`status`、`created_at`、`connection_id`、`draft_version`、`published_version`、`source_operation_id`、`grants` 等|
|[`aiwp_business_versions`](../../../../backend/app/aiwp/business/models.py#L71)|VersionRow|★`id`、`actor_id`、`created_at`、`capability_id`、`approver_id`、`version_number`、`name`、`description`、`usage_context` 等|
|[`aiwp_business_candidates`](../../../../backend/app/aiwp/business/models.py#L86)|CandidateRow|★`id`、`actor_id`、`kind`、`created_at`、`connection_id`、`config_version`、`expires_at`、`candidates`|
|[`aiwp_business_requests`](../../../../backend/app/aiwp/business/models.py#L96)|RequestRow|★`id`、`created_at`、`result_id`、`fingerprint`、`result`|
|[`aiwp_business_executions`](../../../../backend/app/aiwp/business/models.py#L103)|ExecutionRow|★`id`、`actor_id`、`thread_id`、`status`、`run_id`、`created_at`、`system_id`、`capability_id`、`capability_version` 等|
|[`aiwp_business_operations`](../../../../backend/app/aiwp/business/models.py#L121)|OperationRow|★`id`、`revision`、`tenant_id`、`actor_id`、`thread_id`、`status`、`run_id`、`created_at`、`resolution_status` 等|
|[`aiwp_business_audit`](../../../../backend/app/aiwp/business/models.py#L173)|AuditRow|★`id`、`actor_id`、`created_at`、`target_id`、`trace_id`、`action`、`detail`|
|[`aiwp_business_system_images`](../../../../backend/app/aiwp/business/models.py#L182)|SystemImageRow|★`id`、`created_at`、`system_id`、`media_type`、`data`|
|[`aiwp_business_system_contexts`](../../../../backend/app/aiwp/business/models.py#L189)|SystemContextRow|★`id`、`created_at`、`system_id`、`text`、`skill_refs`|
|[`aiwp_business_http_operations`](../../../../backend/app/aiwp/business/models.py#L196)|HttpOperationRow|★`id`、`revision`、`status`、`created_at`、`connection_id`、`source_key`、`draft_version`、`evidence`|
|[`aiwp_business_http_versions`](../../../../backend/app/aiwp/business/models.py#L206)|HttpVersionRow|★`id`、`created_at`、`http_operation_id`、`name`、`operation`、`source`|
|[`aiwp_business_tool_grants`](../../../../backend/app/aiwp/business/models.py#L214)|ToolGrantRow|★`id`、`revision`、`tenant_id`、`user_id`、`status`、`created_at`、`tool_id`、`policy_version`、`updated_at` 等|
|[`aiwp_business_user_credentials`](../../../../backend/app/aiwp/business/models.py#L227)|UserCredentialRow|★`id`、`revision`、`user_id`、`created_at`、`connection_id`、`config_version`、`account_version`、`key_id`、`payload`|
|[`aiwp_business_trials`](../../../../backend/app/aiwp/business/models.py#L238)|TrialRow|★`id`、`actor_id`、`created_at`、`system_id`、`test_tool_id`、`test_version_id`|
|[`aiwp_business_connector_artifacts`](../../../../backend/app/aiwp/business/models.py#L246)|ConnectorArtifactRow|★`id`、`created_at`、`artifact`、`format`|
|[`aiwp_business_connector_previews`](../../../../backend/app/aiwp/business/models.py#L252)|ConnectorPreviewRow|★`id`、`actor_id`、`created_at`、`signature_status`、`expires_at`、`artifact_sha256`、`manifest`、`signature`、`scan`|
|[`aiwp_business_connector_packages`](../../../../backend/app/aiwp/business/models.py#L263)|ConnectorPackageRow|★`id`、`revision`、`version`、`created_at`、`package_key`、`review_status`、`install_status`、`publisher`、`artifact_sha256` 等|
|[`aiwp_business_authorizations`](../../../../backend/app/aiwp/business/models.py#L281)|AuthorizationRow|★`id`、`revision`、`actor_id`、`status`、`created_at`、`connection_id`、`config_version`、`key_id`、`expires_at` 等|
|[`aiwp_business_oauth_states`](../../../../backend/app/aiwp/business/models.py#L296)|OAuthStateRow|★`id`、`actor_id`、`created_at`、`connection_id`、`config_version`、`key_id`、`expires_at`、`session_hash`、`verifier` 等|
|[`aiwp_business_oauth_revocations`](../../../../backend/app/aiwp/business/models.py#L309)|RevocationRow|★`id`、`actor_id`、`created_at`、`connection_id`、`config_version`、`key_id`、`next_attempt_at`、`payload`、`attempts`|
|[`aiwp_business_run_snapshots`](../../../../backend/app/aiwp/business/models.py#L320)|RunSnapshotRow|★`id`、`actor_id`、`thread_id`、`created_at`、`versions`|
|[`aiwp_business_report_templates`](../../../../backend/app/aiwp/business/models.py#L327)|ReportTemplateRow|★`id`、`revision`、`version`、`status`、`created_at`、`definition`、`grants`|
|[`aiwp_business_report_tasks`](../../../../backend/app/aiwp/business/models.py#L335)|ReportTaskRow|★`id`、`revision`、`actor_id`、`created_at`、`template_id`、`template_version`、`capability_version`、`definition`|
|[`aiwp_business_report_deliveries`](../../../../backend/app/aiwp/business/models.py#L344)|ReportDeliveryRow|★`id`、`created_at`、`task_id`、`artifact_ref`、`result`、`reason_code`、`notice_unread`|

## AIWP · business/repair_models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_business_legacy_write_capabilities`](../../../../backend/app/aiwp/business/repair_models.py#L12)|LegacyWriteCapabilityRow|★`tenant_id`、★`capability_id`、`connection_id`、`cutover_published_version`、`cutover_published_by`|
|[`aiwp_business_write_waivers`](../../../../backend/app/aiwp/business/repair_models.py#L23)|WriteWaiverRow|`tenant_id`、`status`、`capability_id`、`capability_version`、`connection_id`、`connection_config_version`、`requested_expires_at`、`expires_at`、`requested_by` 等|

## AIWP · data_agent/business_context/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_data_business_contexts`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L9)|BusinessContextRow|★`context_id`、`revision`、`effective_version_id`|
|[`aiwp_data_business_context_versions`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L16)|BusinessVersionRow|★`id`、`revision`、`context_id`、`created_at`、`content_hash`、`accepted_target_fingerprint`、`created_by`、`payload`|
|[`aiwp_data_business_context_requests`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L29)|BusinessRequestRow|★`id`、`actor_id`、`context_id`、`request_id`、`result_version_id`、`completed_at`、`request_hash`、`result_revision`、`no_op`|
|[`aiwp_data_business_context_loads`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L43)|BusinessLoadRow|★`id`、`actor_id`、`thread_id`、`run_id`、`kind`、`message_id`、`created_at`、`payload`|
|[`aiwp_data_business_context_assets`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L56)|BusinessAssetRow|★`id`、`state`、`context_id`、`uploader_id`、`request_id`、`parser_version`、`lease_expires_at`、`created_at`、`request_hash` 等|
|[`aiwp_data_business_context_storage_budget`](../../../../backend/app/aiwp/data_agent/business_context/models.py#L87)|BusinessStorageBudgetRow|★`id`、`used_bytes`、`reserved_bytes`|

## AIWP · data_agent/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_data_source_analysis_contexts`](../../../../backend/app/aiwp/data_agent/models.py#L9)|ContextRow|★`id`、`source_id`、`schema_key`、`current_snapshot_id`、`last_job_id`、`database`、`scope_mode`、`objects`、`policy_revision` 等|
|[`aiwp_data_source_scan_jobs`](../../../../backend/app/aiwp/data_agent/models.py#L24)|ScanJobRow|★`id`、`actor_id`、`state`、`status`、`context_id`、`source_connection_version`、`request_id`、`lease_expires_at`、`created_at` 等|
|[`aiwp_data_source_snapshots`](../../../../backend/app/aiwp/data_agent/models.py#L44)|SnapshotRow|★`id`、`context_id`、`connection_version`、`schema_version`、`created_at`、`schema_hash`、`data`|
|[`aiwp_data_source_annotations`](../../../../backend/app/aiwp/data_agent/models.py#L56)|AnnotationRow|★`id`、`context_id`、`target_key`、`entity`、`data`、`orphaned`|
|[`aiwp_thread_data_sources`](../../../../backend/app/aiwp/data_agent/models.py#L67)|ThreadBindingRow|★`thread_id`、`owner_id`、`revision`、`analysis_requested`、`bindings`|
|[`aiwp_data_run_snapshots`](../../../../backend/app/aiwp/data_agent/models.py#L76)|RunSnapshotRow|★`run_id`、`thread_id`、`actor_id`、`state`、`created_at`、`payload`、`failures`|
|[`aiwp_data_query_contexts`](../../../../backend/app/aiwp/data_agent/models.py#L88)|QueryContextRow|★`query_id`、`thread_id`、`run_id`、`actor_id`、`context_id`、`tool_occurrence_id`、`tool_call_id`、`submitted_at`、`data` 等|

## AIWP · data_sources/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_data_sources`](../../../../backend/app/aiwp/data_sources/models.py#L9)|SourceRow|★`id`、`owner_id`、`state`、`revision`、`connection_version`、`credential_version`、`create_request_id`、`created_at`、`updated_at` 等|
|[`aiwp_data_source_secrets`](../../../../backend/app/aiwp/data_sources/models.py#L35)|SourceSecretRow|★`id`、`data_source_id`、`key_id`、`credential_version`、`payload`、`revoked`|
|[`aiwp_sql_executions`](../../../../backend/app/aiwp/data_sources/models.py#L45)|ExecutionRow|★`query_id`、`actor_id`、`kind`、`state`、`status`、`data_source_id`、`source_connection_version`、`request_id`、`instance_id` 等|
|[`aiwp_data_source_storage_entries`](../../../../backend/app/aiwp/data_sources/models.py#L72)|StorageRow|★`id`、`owner_id`、`kind`、`state`、`source_id`、`query_id`、`expires_at`、`reserved_bytes`、`used_bytes` 等|

## AIWP · data_sources/routing.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_data_query_routes`](../../../../backend/app/aiwp/data_sources/routing.py#L20)|QueryRouteRow|★`id`、`owner_id`、`storage_token`、`owner_pid`、`epoch`、`lease_until`|

## AIWP · knowledge_center/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_kb_provider_instance`](../../../../backend/app/aiwp/knowledge_center/models.py#L35)|ProviderRow|★`id`、`tenant_id`、`status`、`created_at`、`updated_at`、`checked_at`、`provider_type`、`target_fingerprint`、`remote_tenant_ref` 等|
|[`aiwp_knowledge_base`](../../../../backend/app/aiwp/knowledge_center/models.py#L49)|KnowledgeBaseRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`provider_instance_id`、`remote_kb_id`、`owner_user_id`、`lifecycle_status` 等|
|[`aiwp_kb_grant`](../../../../backend/app/aiwp/knowledge_center/models.py#L67)|GrantRow|★`id`、`tenant_id`、`user_id`、`created_at`、`updated_at`、`kb_id`、`expires_at`、`revoked_at`、`role` 等|
|[`aiwp_kb_document_ref`](../../../../backend/app/aiwp/knowledge_center/models.py#L85)|DocumentRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`kb_id`、`remote_document_id`、`process_status`、`latest_job_id` 等|
|[`aiwp_kb_job`](../../../../backend/app/aiwp/knowledge_center/models.py#L107)|JobRow|★`id`、`tenant_id`、`actor_id`、`kind`、`state`、`created_at`、`updated_at`、`provider_instance_id`、`kb_id` 等|
|[`aiwp_kb_retrieval_trace`](../../../../backend/app/aiwp/knowledge_center/models.py#L149)|RetrievalTraceRow|★`id`、`tenant_id`、`user_id`、`thread_id`、`run_id`、`status`、`created_at`、`provider_instance_id`、`trace_id` 等|
|[`aiwp_kb_audit`](../../../../backend/app/aiwp/knowledge_center/models.py#L169)|AuditRow|★`id`、`tenant_id`、`actor_id`、`created_at`、`target_id`、`trace_id`、`operation`、`outcome`、`detail`|

## AIWP · mcp_oauth/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_mcp_oauth_states`](../../../../backend/app/aiwp/mcp_oauth/models.py#L11)|McpOAuthStateRow|★`id`、`user_id`、`key_id`、`expires_at`、`created_at`、`scope`、`server_name`、`config_fingerprint`、`session_hash` 等|
|[`aiwp_mcp_oauth_tokens`](../../../../backend/app/aiwp/mcp_oauth/models.py#L29)|McpOAuthTokenRow|★`id`、`user_id`、`status`、`revision`、`key_id`、`expires_at`、`created_at`、`updated_at`、`scope` 等|

## AIWP · organization/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_org_skills`](../../../../backend/app/aiwp/organization/models.py#L37)|SkillRow|★`id`、`tenant_id`、`revision`、`status`、`created_at`、`updated_at`、`owner_team_id`、`owner_role_id`、`published_version_id` 等|
|[`aiwp_org_skill_versions`](../../../../backend/app/aiwp/organization/models.py#L49)|SkillVersionRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`skill_id`、`source_proposal_id`、`published_at`、`version_no` 等|
|[`aiwp_org_learning_proposals`](../../../../backend/app/aiwp/organization/models.py#L63)|LearningProposalRow|★`id`、`tenant_id`、`revision`、`status`、`created_at`、`updated_at`、`team_id`、`role_id`、`source_task_id` 等|
|[`aiwp_org_units`](../../../../backend/app/aiwp/organization/models.py#L98)|UnitRow|★`id`、`tenant_id`、`revision`、`kind`、`status`、`created_at`、`updated_at`、`parent_id`、`external_id` 等|
|[`aiwp_org_unit_members`](../../../../backend/app/aiwp/organization/models.py#L112)|MemberRow|★`id`、`tenant_id`、`revision`、`user_id`、`created_at`、`updated_at`、`unit_id`、`joined_at`、`unit_role` 等|
|[`aiwp_org_grants`](../../../../backend/app/aiwp/organization/models.py#L122)|GrantRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`resource_id`、`subject_id`、`resource_type`、`subject_type` 等|
|[`aiwp_org_roles`](../../../../backend/app/aiwp/organization/models.py#L144)|RoleRow|★`id`、`tenant_id`、`revision`、`status`、`created_at`、`updated_at`、`owner_user_id`、`published_version_id`、`slug` 等|
|[`aiwp_org_role_versions`](../../../../backend/app/aiwp/organization/models.py#L161)|RoleVersionRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`published_at`、`role_id`、`version_no`、`version_digest` 等|
|[`aiwp_org_teams`](../../../../backend/app/aiwp/organization/models.py#L167)|TeamRow|★`id`、`tenant_id`、`revision`、`status`、`created_at`、`updated_at`、`owner_user_id`、`published_version_id`、`unit_id` 等|
|[`aiwp_org_team_versions`](../../../../backend/app/aiwp/organization/models.py#L174)|TeamVersionRow|★`id`、`tenant_id`、`revision`、`created_at`、`updated_at`、`published_at`、`team_id`、`version_no`、`version_digest` 等|
|[`aiwp_org_tasks`](../../../../backend/app/aiwp/organization/models.py#L180)|TaskRow|★`id`、`tenant_id`、`revision`、`status`、`created_at`、`updated_at`、`team_id`、`team_version_id`、`role_id` 等|
|[`aiwp_org_task_assignments`](../../../../backend/app/aiwp/organization/models.py#L221)|AssignmentRow|★`id`、`tenant_id`、`revision`、`thread_id`、`status`、`created_at`、`updated_at`、`task_id`、`parent_assignment_id` 等|
|[`aiwp_org_task_artifacts`](../../../../backend/app/aiwp/organization/models.py#L249)|ArtifactRow|★`id`、`tenant_id`、`revision`、`kind`、`created_at`、`updated_at`、`task_id`、`source_assignment_id`、`source_thread_id` 等|
|[`aiwp_org_task_events`](../../../../backend/app/aiwp/organization/models.py#L283)|EventRow|★`id`、`tenant_id`、`revision`、`actor_id`、`created_at`、`updated_at`、`task_id`、`assignment_id`、`client_request_id` 等|
|[`aiwp_org_run_commands`](../../../../backend/app/aiwp/organization/models.py#L299)|CommandRow|★`id`、`tenant_id`、`revision`、`kind`、`thread_id`、`run_id`、`status`、`created_at`、`updated_at` 等|
|[`aiwp_org_task_actions`](../../../../backend/app/aiwp/organization/models.py#L330)|ActionRow|★`id`、`tenant_id`、`revision`、`kind`、`status`、`created_at`、`updated_at`、`task_id`、`assignment_id` 等|

## AIWP · persistence/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_provider_connections`](../../../../backend/app/aiwp/persistence/models.py#L11)|ConnectionRow|★`id`、`owner_id`、`state`、`revision`、`credential_version`、`verified_at`、`idempotency_key`、`owner_scope`、`provider_code` 等|
|[`aiwp_model_secrets`](../../../../backend/app/aiwp/persistence/models.py#L34)|SecretRow|★`id`、`owner_id`、`version`、`connection_id`、`key_id`、`owner_scope`、`base_url`、`discovery_url`、`payload` 等|
|[`aiwp_model_profiles`](../../../../backend/app/aiwp/persistence/models.py#L48)|ProfileRow|★`id`、`state`、`revision`、`connection_id`、`model_id`、`model_ref`、`model_type`、`embedding_dimension`、`display_name` 等|
|[`aiwp_model_validation_jobs`](../../../../backend/app/aiwp/persistence/models.py#L69)|ValidationJobRow|★`id`、`state`、`connection_id`、`requester_id`、`trace_id`、`idempotency_key`、`created_at`、`updated_at`、`requester_admin` 等|
|[`aiwp_legacy_model_aliases`](../../../../backend/app/aiwp/persistence/models.py#L91)|LegacyAliasRow|★`alias`、`model_ref`|
|[`aiwp_thread_model_settings`](../../../../backend/app/aiwp/persistence/models.py#L97)|ThreadSettingsRow|★`thread_id`、`owner_id`、`revision`、`model_ref`、`mode`、`thinking_enabled`、`reasoning_effort`|
|[`aiwp_run_model_snapshots`](../../../../backend/app/aiwp/persistence/models.py#L108)|RunSnapshotRow|★`run_id`、`owner_id`、`trace_id`、`profiles`|

## AIWP · semantic/models.py

|表与定义|模型|定位字段|
|---|---|---|
|[`aiwp_semantic_scopes`](../../../../backend/app/aiwp/semantic/models.py#L19)|SemanticScopeRow|★`id`、`tenant_id`、`status`、`revision`、`data_source_id`、`context_id`、`published_version_id`、`draft_version_id`、`active_index_generation_id` 等|
|[`aiwp_semantic_profile_cache`](../../../../backend/app/aiwp/semantic/models.py#L46)|SemanticProfileCacheRow|★`id`、`tenant_id`、`scope_id`、`snapshot_id`、`expires_at`、`created_at`、`policy_revision`、`object_kind`、`object_name` 等|
|[`aiwp_semantic_index_generations`](../../../../backend/app/aiwp/semantic/models.py#L67)|SemanticIndexGenerationRow|★`id`、`tenant_id`、`state`、`scope_id`、`version_id`、`embedding_model_id`、`text_policy_version`、`lease_expires_at`、`created_at` 等|
|[`aiwp_semantic_embeddings`](../../../../backend/app/aiwp/semantic/models.py#L98)|SemanticEmbeddingRow|★`id`、`tenant_id`、`generation_id`、`scope_id`、`version_id`、`created_at`、`item_type`、`identity_hash`、`embedding_dim` 等|
|[`aiwp_semantic_versions`](../../../../backend/app/aiwp/semantic/models.py#L118)|SemanticVersionRow|★`id`、`tenant_id`、`status`、`scope_id`、`review_base_head_version_id`、`review_submitted_at`、`base_snapshot_id`、`base_dbc_version_id`、`source_job_id` 等|
|[`aiwp_semantic_items`](../../../../backend/app/aiwp/semantic/models.py#L153)|SemanticItemRow|★`id`、`tenant_id`、`scope_id`、`version_id`、`item_key`、`certification_status`、`validation_status`、`updated_at`、`analysis_hints_json` 等|
|[`aiwp_semantic_relationships`](../../../../backend/app/aiwp/semantic/models.py#L184)|SemanticRelationshipRow|★`id`、`tenant_id`、`scope_id`、`version_id`、`rel_key`、`verification_status`、`updated_at`、`analysis_hints_json`、`identity_hash` 等|
|[`aiwp_semantic_usage_signals`](../../../../backend/app/aiwp/semantic/models.py#L219)|SemanticUsageSignalRow|★`id`、`tenant_id`、`scope_id`、`version_id`、`target_key`、`created_at`、`signal_type`、`target_kind`、`normalized_label`|
|[`aiwp_semantic_draft_conflicts`](../../../../backend/app/aiwp/semantic/models.py#L237)|SemanticConflictRow|★`id`、`tenant_id`、`scope_id`、`draft_version_id`、`stable_key`、`resolution_status`、`resolved_at`、`merge_round`、`is_active` 等|
|[`aiwp_semantic_validity`](../../../../backend/app/aiwp/semantic/models.py#L264)|SemanticValidityRow|★`id`、`tenant_id`、`status`、`scope_id`、`version_id`、`stable_key`、`checked_snapshot_id`、`checked_dbc_version_id`、`checked_at` 等|
|[`aiwp_semantic_compile_jobs`](../../../../backend/app/aiwp/semantic/models.py#L286)|SemanticCompileJobRow|★`id`、`tenant_id`、`actor_id`、`state`、`next_attempt_at`、`scope_id`、`request_id`、`input_snapshot_id`、`input_dbc_version_id` 等|
|[`aiwp_semantic_compile_units`](../../../../backend/app/aiwp/semantic/models.py#L321)|SemanticCompileUnitRow|★`id`、`tenant_id`、`state`、`job_id`、`scope_id`、`unit_key`、`updated_at`、`stage`、`dependency_digest` 等|
|[`aiwp_semantic_reviews`](../../../../backend/app/aiwp/semantic/models.py#L341)|SemanticReviewRow|★`id`、`tenant_id`、`scope_id`、`version_id`、`reviewer_id`、`expected_head_version_id`、`created_at`、`review_round`、`action` 等|
|[`aiwp_semantic_requests`](../../../../backend/app/aiwp/semantic/models.py#L358)|SemanticRequestRow|★`id`、`tenant_id`、`actor_id`、`scope_id`、`request_id`、`result_status`、`created_at`、`action`、`request_hash` 等|
|[`aiwp_semantic_feedback_proposals`](../../../../backend/app/aiwp/semantic/models.py#L376)|SemanticFeedbackProposalRow|★`id`、`tenant_id`、`state`、`revision`、`scope_id`、`history_mined_at`、`latest_submitter_id`、`validation_status`、`captured_snapshot_id` 等|
|[`aiwp_semantic_feedback_submissions`](../../../../backend/app/aiwp/semantic/models.py#L426)|SemanticFeedbackSubmissionRow|★`id`、`tenant_id`、`actor_id`、`scope_id`、`proposal_id`、`source_thread_id`、`source_query_id`、`created_at`、`source_kind` 等|
|[`aiwp_semantic_mining_jobs`](../../../../backend/app/aiwp/semantic/models.py#L449)|SemanticMiningJobRow|★`id`、`tenant_id`、`actor_id`、`state`、`scope_id`、`request_id`、`captured_snapshot_id`、`lease_expires_at`、`deadline_at` 等|

## Harness 修订链

静态头为 `0042_user_last_login`。按文件展示，实际依赖看 down_revision。

|revision|down_revision|升级与回退源码|
|---|---|---|
|`0001_baseline`|起点|[0001_baseline.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0001_baseline.py)|
|`0002_runs_token_usage`|0001_baseline|[0002_runs_token_usage.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0002_runs_token_usage.py)|
|`0003_scheduled_tasks`|0002_runs_token_usage|[0003_scheduled_tasks.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0003_scheduled_tasks.py)|
|`0004_run_ownership`|0003_scheduled_tasks|[0004_run_ownership.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0004_run_ownership.py)|
|`0005_run_stop_reason`|0004_run_ownership|[0005_run_stop_reason.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0005_run_stop_reason.py)|
|`0006_agents`|0005_run_stop_reason|[0006_agents.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0006_agents.py)|
|`0007_scheduled_run_active_index`|0006_agents|[0007_scheduled_run_active_index.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0007_scheduled_run_active_index.py)|
|`0008_thread_operation_kind`|0007_scheduled_run_active_index|[0008_thread_operation_kind.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0008_thread_operation_kind.py)|
|`0009_webhook_dedupe`|0008_thread_operation_kind|[0009_webhook_dedupe.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0009_webhook_dedupe.py)|
|`0010_run_cancel_request`|0009_webhook_dedupe|[0010_run_cancel_request.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0010_run_cancel_request.py)|
|`0011_mcp_tasks`|0010_run_cancel_request|[0011_mcp_tasks.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0011_mcp_tasks.py)|
|`0012_mcp_task_results`|0011_mcp_tasks|[0012_mcp_task_results.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0012_mcp_task_results.py)|
|`0013_mcp_task_notifications`|0012_mcp_task_results|[0013_mcp_task_notifications.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0013_mcp_task_notifications.py)|
|`0014_managed_subagents`|0013_mcp_task_notifications|[0014_managed_subagents.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0014_managed_subagents.py)|
|`0015_scheduled_task_enqueue`|0014_managed_subagents|[0015_scheduled_task_enqueue.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0015_scheduled_task_enqueue.py)|
|`0016_subagent_batches`|0015_scheduled_task_enqueue|[0016_subagent_batches.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0016_subagent_batches.py)|
|`0017_personal_access_tokens`|0016_subagent_batches|[0017_personal_access_tokens.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0017_personal_access_tokens.py)|
|`0018_oauth_identity_pg_partial`|0017_personal_access_tokens|[0018_oauth_identity_pg_partial.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0018_oauth_identity_pg_partial.py)|
|`0019_projects`|0018_oauth_identity_pg_partial|[0019_projects.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0019_projects.py)|
|`0019_thread_incarnations`|0021_batch_acceptance|[0019_thread_incarnations.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0019_thread_incarnations.py)|
|`0020_threads_meta_project_id`|0019_projects|[0020_threads_meta_project_id.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0020_threads_meta_project_id.py)|
|`0021_batch_acceptance`|0020_threads_meta_project_id|[0021_batch_acceptance.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0021_batch_acceptance.py)|
|`0022_scheduled_occurrence_seq`|0019_thread_incarnations|[0022_scheduled_occurrence_seq.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0022_scheduled_occurrence_seq.py)|
|`0023_run_change_seq`|0022_scheduled_occurrence_seq|[0023_run_change_seq.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0023_run_change_seq.py)|
|`0023_user_preferences`|0023_run_change_seq|[0023_user_preferences.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0023_user_preferences.py)|
|`0024_project_documents`|0023_user_preferences|[0024_project_documents.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0024_project_documents.py)|
|`0025_repair_run_change_seq`|0024_project_documents|[0025_repair_run_change_seq.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0025_repair_run_change_seq.py)|
|`0026_mcp_task_lease_tokens`|0025_repair_run_change_seq|[0026_mcp_task_lease_tokens.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0026_mcp_task_lease_tokens.py)|
|`0027_notification_deliveries`|0026_mcp_task_lease_tokens|[0027_notification_deliveries.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0027_notification_deliveries.py)|
|`0028_parked_attempts`|0027_notification_deliveries|[0028_parked_attempts.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0028_parked_attempts.py)|
|`0029_scheduler_agent_tasks`|0028_parked_attempts|[0029_scheduler_agent_tasks.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0029_scheduler_agent_tasks.py)|
|`0030_notification_claim_tokens`|0029_scheduler_agent_tasks|[0030_notification_claim_tokens.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0030_notification_claim_tokens.py)|
|`0031_scheduled_streak_boundary`|0030_notification_claim_tokens|[0031_scheduled_streak_boundary.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0031_scheduled_streak_boundary.py)|
|`0032_activity_and_task_events`|0031_scheduled_streak_boundary|[0032_activity_and_task_events.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0032_activity_and_task_events.py)|
|`0033_batch_result_artifact`|0032_activity_and_task_events|[0033_batch_result_artifact.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0033_batch_result_artifact.py)|
|`0034_run_event_seq_watermark`|0033_batch_result_artifact|[0034_run_event_seq_watermark.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0034_run_event_seq_watermark.py)|
|`0035_login_throttle`|0034_run_event_seq_watermark|[0035_login_throttle.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0035_login_throttle.py)|
|`0036_run_idempotency_request`|0035_login_throttle|[0036_run_idempotency_request.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0036_run_idempotency_request.py)|
|`0037_user_account_lifecycle`|0036_run_idempotency_request|[0037_user_account_lifecycle.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0037_user_account_lifecycle.py)|
|`0038_conversation_metrics`|0037_user_account_lifecycle|[0038_conversation_metrics.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0038_conversation_metrics.py)|
|`0039_scheduled_task_kind`|0038_conversation_metrics|[0039_scheduled_task_kind.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0039_scheduled_task_kind.py)|
|`0040_user_username`|0039_scheduled_task_kind|[0040_user_username.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0040_user_username.py)|
|`0041_workspace_presence`|0040_user_username|[0041_workspace_presence.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0041_workspace_presence.py)|
|`0042_user_last_login`|0041_workspace_presence|[0042_user_last_login.py](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/0042_user_last_login.py)|

## AIWP 修订链

静态头为 `aiwp_0024`。按文件展示，实际依赖看 down_revision。

|revision|down_revision|升级与回退源码|
|---|---|---|
|`aiwp_0001`|起点|[aiwp_0001_model_providers.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0001_model_providers.py)|
|`aiwp_0002`|aiwp_0001|[aiwp_0002_discovered_model_metadata.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0002_discovered_model_metadata.py)|
|`aiwp_0003`|aiwp_0002|[aiwp_0003_data_sources.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0003_data_sources.py)|
|`aiwp_0004`|aiwp_0003|[aiwp_0004_data_agent.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0004_data_agent.py)|
|`aiwp_0005`|aiwp_0004|[aiwp_0005_business_context.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0005_business_context.py)|
|`aiwp_0006`|aiwp_0005|[aiwp_0006_business_context_documents.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0006_business_context_documents.py)|
|`aiwp_0007`|aiwp_0006|[aiwp_0007_business_center.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0007_business_center.py)|
|`aiwp_0008`|aiwp_0007|[aiwp_0008_business_integration.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0008_business_integration.py)|
|`aiwp_0009`|aiwp_0008|[aiwp_0009_knowledge_center.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0009_knowledge_center.py)|
|`aiwp_0010`|aiwp_0009|[aiwp_0010_mcp_oauth.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0010_mcp_oauth.py)|
|`aiwp_0011`|aiwp_0010|[aiwp_0011_business_tool_versions.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0011_business_tool_versions.py)|
|`aiwp_0012`|aiwp_0011|[aiwp_0012_organization_core.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0012_organization_core.py)|
|`aiwp_0013`|aiwp_0012|[aiwp_0013_organization_learning.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0013_organization_learning.py)|
|`aiwp_0014`|aiwp_0013|[aiwp_0014_browser_use_core.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0014_browser_use_core.py)|
|`aiwp_0015`|aiwp_0014|[aiwp_0015_organization_token_budget_bigint.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0015_organization_token_budget_bigint.py)|
|`aiwp_0016`|aiwp_0015|[aiwp_0016_business_write_repair.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0016_business_write_repair.py)|
|`aiwp_0017`|aiwp_0016|[aiwp_0017_semantic_engine.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0017_semantic_engine.py)|
|`aiwp_0018`|aiwp_0017|[aiwp_0018_embedding_and_semantic_hybrid.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0018_embedding_and_semantic_hybrid.py)|
|`aiwp_0019`|aiwp_0018|[aiwp_0019_semantic_relationship_evidence.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0019_semantic_relationship_evidence.py)|
|`aiwp_0020`|aiwp_0019|[aiwp_0020_semantic_profiling.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0020_semantic_profiling.py)|
|`aiwp_0021`|aiwp_0020|[aiwp_0021_semantic_feedback_loop.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0021_semantic_feedback_loop.py)|
|`aiwp_0022`|aiwp_0021|[aiwp_0022_semantic_modeling_and_governance.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0022_semantic_modeling_and_governance.py)|
|`aiwp_0023`|aiwp_0022|[aiwp_0023_semantic_scope_rerank.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0023_semantic_scope_rerank.py)|
|`aiwp_0024`|aiwp_0023|[aiwp_0024_semantic_continuation.py](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0024_semantic_continuation.py)|
