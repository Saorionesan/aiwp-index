# 附录五：数据库表、迁移链与非 SQL 状态存储全景索引

> 返回主文档：[《AIWP 后端技术架构与源码阅读指南》](../BACKEND_ARCHITECTURE.md)
>
> 本附录按 **宿主 29 张 ORM 表（44 个迁移脚本）→ AIWP 103 张业务 ORM 表（24 个迁移脚本，零物理外键）→ 非 SQL 状态存储（Checkpoint / Redis / 文件系统 / 长期记忆）** 给出完整可定位索引，所有表名与修订号均由 AST 与迁移脚本直接核实。

---

## 1. 宿主 DeerFlow 迁移链与 29 张 ORM 表

- **版本表**：`alembic_version`
- **迁移目录**：[`backend/packages/harness/deerflow/persistence/migrations/versions/`](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/)
- **修订总数**：**44 个 `.py` 修订脚本**（`0001_baseline.py` 至 `0042_user_last_login.py`，其中包含两对同号脚本：`0019_projects` + `0019_thread_incarnations`、`0023_run_change_seq` + `0023_user_preferences`）。
- **升级入口**：Gateway 启动时 `bootstrap_schema()`（PG 下加咨询锁 `0x0DEE_12F1_0BEE_3682`）自动检测并升级；通过 `include_object` 显式忽略扩展声明的 `table_prefix`（如 `aiwp_*`）。

| # | 表名 | ORM 类 | 源码位置 | 建表修订 | 归属 / 核心用途 |
| --- | --- | --- | --- | --- | --- |
| 1 | `users` | `UserRow` | [`persistence/user/model.py`](../../../../backend/packages/harness/deerflow/persistence/user/model.py#L45) | `0001`（`0018/0037/0040/0042` 扩列） | 用户账号、密码哈希、OIDC 绑定、`system_role`、生命周期与 `token_version` |
| 2 | `user_preferences` | `UserPreferenceRow` | [`persistence/user/model.py`](../../../../backend/packages/harness/deerflow/persistence/user/model.py#L38) | `0023_user_preferences` | 用户级 UI/语言/交互偏好 |
| 3 | `personal_access_tokens` | `PersonalAccessTokenRow` | [`persistence/personal_access_tokens/model.py`](../../../../backend/packages/harness/deerflow/persistence/personal_access_tokens/model.py#L14) | `0017` | 个人访问令牌（`dfp_` 前缀，仅存 SHA-256 哈希与权限范围） |
| 4 | `login_throttle` | `LoginThrottleRow` | [`persistence/login_throttle/model.py`](../../../../backend/packages/harness/deerflow/persistence/login_throttle/model.py#L25) | `0035` | 登录失败计数与账号防爆破锁定窗口 |
| 5 | `threads_meta` | `ThreadMetaRow` | [`persistence/thread_meta/model.py`](../../../../backend/packages/harness/deerflow/persistence/thread_meta/model.py#L14) | `0001`（`0008/0019/0020/0041` 扩列） | 会话线程元数据、归属 `user_id`、`project_id`、操作类型、标题与代数 |
| 6 | `thread_read_markers` | `ThreadReadMarkerRow` | [`persistence/thread_reads/model.py`](../../../../backend/packages/harness/deerflow/persistence/thread_reads/model.py#L20) | `0032` | 用户在各线程的已读水位标记 |
| 7 | `thread_read_versions` | `ThreadReadVersionRow` | [`persistence/thread_reads/model.py`](../../../../backend/packages/harness/deerflow/persistence/thread_reads/model.py#L35) | `0032` | 线程未读状态递增版本号 |
| 8 | `runs` | `RunRow` | [`persistence/run/model.py`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L14) | `0001`（`0002/0004/0005/0010/0028/0036` 扩列） | 单次执行状态机、所有权租约、Token 用量、`stop_reason`、取消标记与幂等指纹 |
| 9 | `run_change_clock` | `RunChangeClockRow` | [`persistence/run/model.py`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L97) | `0023_run_change_seq`（`0025` 修补） | 全局单调递增的 Run 变更序列号（支撑增量列表同步） |
| 10 | `auxiliary_model_usage` | `AuxiliaryModelUsageRow` | [`persistence/run/model.py`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L106) | `0038` | 标题生成、摘要压缩、记忆提取等辅助模型调用 Token 计量 |
| 11 | `run_events` | `RunEventRow` | [`persistence/models/run_event.py`](../../../../backend/packages/harness/deerflow/persistence/models/run_event.py#L15) | `0001`（`0034` 扩列） | 结构化运行事件流（`run_events.backend=db` 时跨进程持久保存） |
| 12 | `run_event_thread_seq` | `RunEventThreadSeqRow` | [`persistence/models/run_event.py`](../../../../backend/packages/harness/deerflow/persistence/models/run_event.py#L42) | `0034` | 线程级事件序号水位表，保障多 Run 事件严格单调排序 |
| 13 | `agents` | `AgentRow` | [`persistence/agents/model.py`](../../../../backend/packages/harness/deerflow/persistence/agents/model.py#L25) | `0006` | 自定义 Agent 定义（SQL 模式下替代本地文件夹存储） |
| 14 | `managed_subagents` | `ManagedSubagentRow` | [`persistence/managed_subagents/model.py`](../../../../backend/packages/harness/deerflow/persistence/managed_subagents/model.py#L14) | `0014` | 受管子智能体配置（模型、工具白名单、提示词） |
| 15 | `projects` | `ProjectRow` | [`persistence/projects/model.py`](../../../../backend/packages/harness/deerflow/persistence/projects/model.py#L34) | `0019_projects` | 项目空间（共享指令、文档架与线程分组，支持软删进回收站） |
| 16 | `project_documents` | `ProjectDocumentRow` | [`persistence/projects/model.py`](../../../../backend/packages/harness/deerflow/persistence/projects/model.py#L51) | `0024` | 项目文档架条目元数据与软删保留时间 |
| 17 | `scheduled_tasks` | `ScheduledTaskRow` | [`persistence/scheduled_tasks/model.py`](../../../../backend/packages/harness/deerflow/persistence/scheduled_tasks/model.py#L13) | `0003`（`0015/0029/0031/0039` 扩列） | 定时任务定义、Cron/一次性配置、`task_kind`（如 `business_report`）与暂停状态 |
| 18 | `scheduled_task_runs` | `ScheduledTaskRunRow` | [`persistence/scheduled_task_runs/model.py`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/model.py#L12) | `0003`（`0007/0022` 扩列） | 每次触发的 `occurrence` 队列与租约状态（`queued -> launching -> running`） |
| 19 | `scheduled_task_events` | `ScheduledTaskEventRow` | [`persistence/scheduled_task_events/model.py`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_events/model.py#L22) | `0032` | 定时任务生命周期审计事件 |
| 20 | `notification_deliveries` | `NotificationDeliveryRow` | [`persistence/notification_deliveries/model.py`](../../../../backend/packages/harness/deerflow/persistence/notification_deliveries/model.py#L27) | `0027`（`0030` 扩列） | 主动通知 Outbox 队列与认领令牌（目前企业微信支持主动推） |
| 21 | `mcp_tasks` | `McpTaskRow` | [`persistence/mcp_tasks/model.py`](../../../../backend/packages/harness/deerflow/persistence/mcp_tasks/model.py#L18) | `0011`（`0012/0013/0026` 扩列） | 后台 MCP 长任务状态、租约令牌、结果载荷与通知回推状态 |
| 22 | `subagent_batches` | `SubagentBatchRow` | [`persistence/subagent_batches/model.py`](../../../../backend/packages/harness/deerflow/persistence/subagent_batches/model.py#L13) | `0016`（`0021/0033` 扩列） | `batch_task` 持久批处理主表与汇总 JSONL 制品路径 |
| 23 | `subagent_batch_items` | `SubagentBatchItemRow` | [`persistence/subagent_batches/model.py`](../../../../backend/packages/harness/deerflow/persistence/subagent_batches/model.py#L40) | `0016` | 批处理每个子项的独立输入、状态与结果 |
| 24 | `channel_connections` | `ChannelConnectionRow` | [`persistence/channel_connections/model.py`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L18) | `0001` | IM 渠道连接配置（平台级/用户级） |
| 25 | `channel_credentials` | `ChannelCredentialRow` | [`persistence/channel_connections/model.py`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L67) | `0001` | 加密的 IM 渠道访问令牌与密钥 |
| 26 | `channel_oauth_states` | `ChannelOAuthStateRow` | [`persistence/channel_connections/model.py`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L85) | `0001` | IM 渠道 OAuth 授权防 CSRF 状态暂存 |
| 27 | `channel_conversations` | `ChannelConversationRow` | [`persistence/channel_connections/model.py`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py#L101) | `0001` | 外部 IM 聊天会话 ID ↔ AIWP `thread_id` 映射 |
| 28 | `webhook_deliveries` | `WebhookDeliveryRow` | [`persistence/webhook_delivery/model.py`](../../../../backend/packages/harness/deerflow/persistence/webhook_delivery/model.py#L21) | `0009` | GitHub Webhook 投递 ID 去重记录 |
| 29 | `feedback` | `FeedbackRow` | [`persistence/feedback/model.py`](../../../../backend/packages/harness/deerflow/persistence/feedback/model.py#L14) | `0001` | 用户对消息回复的点赞/点踩与文本反馈 |

---

## 2. AIWP 业务扩展迁移链与 103 张业务 ORM 表（零物理外键）

- **版本表**：`aiwp_alembic_version`
- **迁移目录**：[`backend/app/aiwp/persistence/migrations/versions/`](../../../../backend/app/aiwp/persistence/migrations/versions/)
- **修订总数**：**24 个修订**（`aiwp_0001_model_providers.py` 至 `aiwp_0024_semantic_continuation.py`）。
- **铁律**：全部 **103 张表** 均以 `aiwp_` 为前缀且 **0 个数据库物理 `FOREIGN KEY`**，改由各域 Repository 在短事务中按固定锁序维护逻辑一致性；并由 [`app/aiwp/persistence/database.py`](../../../../backend/app/aiwp/persistence/database.py#L232-L301) 的 `schema_ready(engine, feature)` 按功能域独立门控就绪状态。

### 2.1 模型供应商与线程设置（7 张表，`aiwp_0001` / `0002` / `0018`）

定义于 [`app/aiwp/persistence/models.py`](../../../../backend/app/aiwp/persistence/models.py)。

| 表名 | ORM 类 | 核心职责 |
| --- | --- | --- |
| `aiwp_provider_connections` | `ConnectionRow` | 共享或用户个人 BYOK 供应商连接配置与 Base URL |
| `aiwp_model_secrets` | `SecretRow` | `BoundSecretCipher`（Fernet 绑定上下文）加密的 API Key |
| `aiwp_model_profiles` | `ProfileRow` | 逻辑模型配置、能力标记（视觉/工具/思维链/Embedding/Rerank）与可见范围 |
| `aiwp_model_validation_jobs` | `ValidationJobRow` | 异步连通性与模型能力探测作业记录 |
| `aiwp_legacy_model_aliases` | `LegacyAliasRow` | 旧 `config.yaml` 模型名到新 Profile ID 的平滑兼容别名 |
| `aiwp_thread_model_settings` | `ThreadSettingsRow` | 线程级用户上次选用模型记录 |
| `aiwp_run_model_snapshots` | `RunSnapshotRow` | 每次 Run 冻结的模型解析快照与实际路由证据 |

### 2.2 数据源管理 D1（5 张表，`aiwp_0003` + `aiwp_0012`）

定义于 [`app/aiwp/data_sources/models.py`](../../../../backend/app/aiwp/data_sources/models.py) 与 [`routing.py`](../../../../backend/app/aiwp/data_sources/routing.py)（表 DDL 冻结在 [`route_schema.py`](../../../../backend/app/aiwp/data_sources/route_schema.py)）。

| 表名 | ORM 类 | 建表修订 | 核心职责 |
| --- | --- | --- | --- |
| `aiwp_data_sources` | `SourceRow` | `aiwp_0003` | PG/MySQL/Oracle/SQLite 数据源连接元信息与方言配置 |
| `aiwp_data_source_secrets` | `SourceSecretRow` | `aiwp_0003` | 加密保存的数据源数据库凭证 |
| `aiwp_sql_executions` | `ExecutionRow` | `aiwp_0003` | 受控 SQL 查询执行历史、耗时、行数与错误审计 |
| `aiwp_data_source_storage_entries` | `StorageRow` | `aiwp_0003` | 线程内查询结果 `.private` CSV 与导出制品存储容量账本 |
| `aiwp_data_query_routes` | `QueryRouteRow` | `aiwp_0012` | 跨 Gateway 组织受控 SQL 执行器的存储令牌与领导者租约路由表 |

### 2.3 Data Agent D2/D3 & 业务上下文 DBC（13 张表，`aiwp_0004` / `0005` / `0006`）

定义于 [`app/aiwp/data_agent/models.py`](../../../../backend/app/aiwp/data_agent/models.py)（7 张）与 [`business_context/models.py`](../../../../backend/app/aiwp/data_agent/business_context/models.py)（6 张）。

| 分组 | 表名 | ORM 类 | 建表修订 | 核心职责 |
| --- | --- | --- | --- | --- |
| **Data Agent** | `aiwp_data_source_analysis_contexts` | `ContextRow` | `aiwp_0004` | 数据源分析上下文、隐藏列与只读查询策略配置 |
| **Data Agent** | `aiwp_data_source_scan_jobs` | `ScanJobRow` | `aiwp_0004` | 异步 Schema 元数据扫描任务 |
| **Data Agent** | `aiwp_data_source_snapshots` | `SnapshotRow` | `aiwp_0004` | 冻结的表/列/主外键结构快照 |
| **Data Agent** | `aiwp_data_source_annotations` | `AnnotationRow` | `aiwp_0004` | 人工维护的表/列业务注释与隐藏列声明 |
| **Data Agent** | `aiwp_thread_data_sources` | `ThreadBindingRow` | `aiwp_0004` | 线程 ↔ 数据源/分析上下文绑定关系 |
| **Data Agent** | `aiwp_data_run_snapshots` | `RunSnapshotRow` | `aiwp_0004` | Run 准入时冻结的数据源权限、语义版本与隐藏列快照 |
| **Data Agent** | `aiwp_data_query_contexts` | `QueryContextRow` | `aiwp_0004` | 线程内查询上下文与可信 CSV 描述符登记 |
| **业务上下文** | `aiwp_data_business_contexts` | `BusinessContextRow` | `aiwp_0005` | 业务上下文主记录（归属某分析上下文） |
| **业务上下文** | `aiwp_data_business_context_versions` | `BusinessVersionRow` | `aiwp_0005` | 不可变版本化的口径说明/指标文档文本 |
| **业务上下文** | `aiwp_data_business_context_requests` | `BusinessRequestRow` | `aiwp_0005` | 业务上下文草稿变更与发布请求 |
| **业务上下文** | `aiwp_data_business_context_loads` | `BusinessLoadRow` | `aiwp_0005` | 运行时 `read_database_context` 加载回执记录 |
| **业务上下文** | `aiwp_data_business_context_assets` | `BusinessAssetRow` | `aiwp_0006` | 上传的参考文档附件及其解析文本状态 |
| **业务上下文** | `aiwp_data_business_context_storage_budget` | `BusinessStorageBudgetRow` | `aiwp_0006` | 业务上下文附件磁盘占用配额账本 |

### 2.4 业务系统中心 V3/V4（28 张表，`aiwp_0007` / `0008` / `0011` / `0016`，**仅 PG**）

定义于 [`app/aiwp/business/models.py`](../../../../backend/app/aiwp/business/models.py)（26 张）与 [`repair_models.py`](../../../../backend/app/aiwp/business/repair_models.py)（2 张）。

| 阶段 / 分类 | 表名清单（括号内为建表修订） | 核心职责 |
| --- | --- | --- |
| **系统与连接目录（6）** | `aiwp_business_systems`（0007）、`aiwp_business_system_images`（0008）、`aiwp_business_system_contexts`（0008）、`aiwp_business_connections`（0007）、`aiwp_business_http_operations`（0008）、`aiwp_business_http_versions`（0008） | 业务系统主档、图标、领域上下文、连接通道（HTTP/MCP/Connector）及 OpenAPI/HTTP 接口版本 |
| **能力与版本目录（6）** | `aiwp_business_capabilities`（0007）、`aiwp_business_versions`（0007，`0011` 增版本号）、`aiwp_business_candidates`（0007）、`aiwp_business_requests`（0007）、`aiwp_business_trials`（0008）、`aiwp_business_run_snapshots`（0007） | 已发布工具能力、不可变编号版本、发现候选、发布申请、管理员沙盘试跑、Run 冻结能力快照 |
| **Custom Connector 产物（3）** | `aiwp_business_connector_artifacts`（0008）、`aiwp_business_connector_previews`（0008）、`aiwp_business_connector_packages`（0008） | 隔离容器连接器代码包上传制品、静态预检结果与已安装版本 |
| **授权、凭据与 OAuth（5）** | `aiwp_business_tool_grants`（0008）、`aiwp_business_user_credentials`（0008）、`aiwp_business_authorizations`（0007）、`aiwp_business_oauth_states`（0007）、`aiwp_business_oauth_revocations`（0007） | 用户级工具授权（唯一决定可见与可执行）、用户个人静态密钥与 OAuth 令牌/撤销记录 |
| **读写执行、写修复与审计（5）** | `aiwp_business_executions`（0007）、`aiwp_business_operations`（0007，`0016` 增去重索引）、`aiwp_business_audit`（0007）、`aiwp_business_legacy_write_capabilities`（0016）、`aiwp_business_write_waivers`（0016） | 只读执行记录、写操作状态机（确认/审批/`outcome_unknown`/防重）、审计日志、旧版写能力迁移标记与限时核销豁免 |
| **固定业务日报（3）** | `aiwp_business_report_templates`（0007）、`aiwp_business_report_tasks`（0007）、`aiwp_business_report_deliveries`（0007） | 确定性只读业务日报模板、挂接宿主调度器的任务记录与投递回执 |

### 2.5 知识中心 WeKnora v2（7 张表，`aiwp_0009`，**仅 PG**）

定义于 [`app/aiwp/knowledge_center/models.py`](../../../../backend/app/aiwp/knowledge_center/models.py)。

| 表名 | ORM 类 | 核心职责 |
| --- | --- | --- |
| `aiwp_kb_provider_instance` | `ProviderRow` | WeKnora 实例连接与健康状态 |
| `aiwp_knowledge_base` | `KnowledgeBaseRow` | 知识库元数据、可见性与远端 WeKnora KB ID 映射 |
| `aiwp_kb_grant` | `GrantRow` | 库级用户 ACL（`owner` / `editor` / `reader`） |
| `aiwp_kb_document_ref` | `DocumentRow` | 上传文档引用、状态与远端文档 ID |
| `aiwp_kb_job` | `JobRow` | 50 MiB 分块上传与远端解析异步作业队列 |
| `aiwp_kb_retrieval_trace` | `RetrievalTraceRow` | 检索查询、命中切片与 `within_citation` 追踪日志 |
| `aiwp_kb_audit` | `AuditRow` | 知识库管理与授权变更审计日志 |

### 2.6 MCP 浏览器交互式 OAuth（2 张表，`aiwp_0010`，**仅 PG**）

定义于 [`app/aiwp/mcp_oauth/models.py`](../../../../backend/app/aiwp/mcp_oauth/models.py)。

| 表名 | ORM 类 | 核心职责 |
| --- | --- | --- |
| `aiwp_mcp_oauth_states` | `McpOAuthStateRow` | OAuth 2.1 + PKCE（S256）临时授权状态与 `code_verifier` |
| `aiwp_mcp_oauth_tokens` | `McpOAuthTokenRow` | 按用户 + MCP Server 加密存储的 `access_token` / `refresh_token` |

### 2.7 智能组织 V4 P1 & P2（16 张表，`aiwp_0012` / `0013` / `0015`，**仅 PG**）

定义于 [`app/aiwp/organization/models.py`](../../../../backend/app/aiwp/organization/models.py)。`aiwp_0015` 将 Token 预算相关列扩展为 `BIGINT`。

| 分类 | 表名清单（括号内为建表修订） | 核心职责 |
| --- | --- | --- |
| **组织与授权（3）** | `aiwp_org_units`（0012）、`aiwp_org_unit_members`（0012）、`aiwp_org_grants`（0012） | 组织部门树、成员隶属与跨业务模块主体授权 |
| **不可变版本化目录（4）** | `aiwp_org_roles`（0012）、`aiwp_org_role_versions`（0012）、`aiwp_org_teams`（0012）、`aiwp_org_team_versions`（0012） | 岗位与团队定义及其不可变发布版本（任务执行锁定版本号） |
| **任务编排与 Outbox（6）** | `aiwp_org_tasks`（0012）、`aiwp_org_task_assignments`（0012）、`aiwp_org_task_artifacts`（0012）、`aiwp_org_task_events`（0012）、`aiwp_org_run_commands`（0012）、`aiwp_org_task_actions`（0012） | 多拓扑任务主档与预算结算、岗位派单、成果登记、事件流、持久 Outbox 调度命令与人工审批/返工动作 |
| **经验提炼与组织 Skill（3）** | `aiwp_org_skills`（0013）、`aiwp_org_skill_versions`（0013）、`aiwp_org_learning_proposals`（0013） | P2 任务完成后的经验提炼提案、人工审阅与不可变组织级 Skill 版本 |

### 2.8 Browser Use V4 治理（8 张表 + 1 序列，`aiwp_0014`，**仅 PG**）

定义于 [`app/aiwp/browser_governance/models.py`](../../../../backend/app/aiwp/browser_governance/models.py)；同时在 `aiwp_0014` 创建 PostgreSQL 序列 `aiwp_browser_ref_seq` 用于生成全局单调引用号。

| 表名 | ORM 类 | 核心职责 |
| --- | --- | --- |
| `aiwp_sandbox_controllers` | `SandboxControllerRow` | 受管 OpenSandbox 控制器实例注册与状态 |
| `aiwp_sandbox_operations` | `SandboxOperationRow` | 沙箱创建/回收/排空操作账本（配合 `SandboxRecoveryHook`） |
| `aiwp_browser_sessions` | `BrowserSessionRow` | 跨 Worker 浏览器会话连续性与存活心跳记录 |
| `aiwp_browser_domain_policies` | `DomainPolicyRow` | 全局域名出口白/黑名单与站点适配器规则 |
| `aiwp_browser_auth_states` | `AuthStateRow` | 用户加密的浏览器登录态（Cookie / StorageState） |
| `aiwp_browser_session_auth_bindings` | `SessionAuthBindingRow` | 会话与登录态的实时绑定关系 |
| `aiwp_browser_audit_logs` | `AuditLogRow` | 导航、下载与站点操作审计日志 |
| `aiwp_browser_handoffs` | `HandoffRow` | `browser_handoff` 人工接管等待与恢复记录 |

### 2.9 语义引擎（17 张表，`aiwp_0017`–`0024`，**仅 PG + `pgvector`**）

定义于 [`app/aiwp/semantic/models.py`](../../../../backend/app/aiwp/semantic/models.py)。`aiwp_0018` 启用 `pgvector` 扩展并建立 3 个按维度（768 / 1024 / 1536）拆分的局部 HNSW 向量索引。

| 分类 | 表名清单（括号内为建表修订） | 核心职责 |
| --- | --- | --- |
| **语义空间与版本资产（6）** | `aiwp_semantic_scopes`（0017）、`aiwp_semantic_versions`（0017）、`aiwp_semantic_items`（0017）、`aiwp_semantic_relationships`（0017，`0019` 增证据列）、`aiwp_semantic_draft_conflicts`（0017）、`aiwp_semantic_validity`（0017） | 语义空间主档、草稿/已发布版本、术语/指标/维度/过滤条项、主外键与隐式关联实证、冲突裁决与有效性校验 |
| **画像与混合检索索引（3）** | `aiwp_semantic_profile_cache`（0020）、`aiwp_semantic_index_generations`（0018）、`aiwp_semantic_embeddings`（0018，`pgvector` HNSW） | 受控采样列画像与 PII 排除缓存、双缓冲索引代数与多维向量存储 |
| **编译、续跑与治理审核（5）** | `aiwp_semantic_compile_jobs`（0017）、`aiwp_semantic_compile_units`（0024）、`aiwp_semantic_reviews`（0017）、`aiwp_semantic_requests`（0017）、`aiwp_semantic_usage_signals`（0022） | 冷启动/增量 LLM 编译主作业、细粒度单元续跑断点、双人审核记录、变更申请与运行时命中信号 |
| **反馈与历史挖掘闭环（3）** | `aiwp_semantic_feedback_submissions`（0021）、`aiwp_semantic_feedback_proposals`（0021）、`aiwp_semantic_mining_jobs`（0021） | 业务人员在线纠偏投稿、AI 提炼提案与历史 SQL 挖掘作业 |

---

## 3. 非 SQL 状态与外置存储全景

除上述 132 张（宿主 29 + AIWP 103）应用业务/运行表外，后端运行还依赖以下四类存储：

| 存储类别 | 底层实现与位置 | 关键键空间 / 目录结构 | 生命周期与多进程共享说明 |
| --- | --- | --- | --- |
| **LangGraph Checkpointer & Store** | `MemorySaver` / `AsyncSqliteSaver` / `AsyncPostgresSaver`（[`deerflow/runtime/checkpoint_state.py`](../../../../backend/packages/harness/deerflow/runtime/checkpoint_state.py)） | 框架自动建表（`checkpoints`、`checkpoint_blobs`、`checkpoint_writes`、`store`） | 支持 `full` 与 `delta` 两种通道模式；多实例必须统一使用 PG 且通道模式一致。 |
| **StreamBridge** | `MemoryStreamBridge` / `RedisStreamBridge`（[`deerflow/runtime/stream_bridge/`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/)） | Redis Stream 按 `run_id` 缓冲 SSE 帧（由 `AIWP_REDIS_*` 配置，支持 `Last-Event-ID` 断线续传） | 短窗缓冲，Run 终态后延迟清理；超出窗口则通知前端 `event: gap` 转读 `/state` + `/events`。 |
| **Redis 跨实例协调键** | AIWP 模型准入、业务系统熔断、Browser Governance | ① `request_admission`：供应商/连接限流信号量与 429 冷却时间戳；② `business/protection.py`：外部系统限流与熔断状态；③ `browser_governance`：Pub/Sub 全局域名策略修订广播与连续性锁 | 单机开发可降级为内存实现；多实例部署由启动门禁强制要求开启 Redis。 |
| **文件系统与本地索引** | `DEER_FLOW_HOME`（默认 `.deer-flow`）、`AIWP_THREAD_DATA_ROOT`、`blob_storage` | ① `users/{uid}/threads/{tid}/user-data/{uploads,workspace,outputs}` + `upload-companions/` + `.private/`（Data Agent 可信 CSV）；② `skills_view/`（inode 稳定 Skill 投影）；③ `aiwp-model-images/`（多模态签名图缓存）；④ `aiwp-knowledge/`（50 MiB 分块暂存）；⑤ `organization/blobs/`（组织任务附件与产物）；⑥ `{storage_path}/users/{uid}/memory.json` + Markdown facts + 本地 FTS5 SQLite（DeerMem）；⑦ 线程本地 FTS5 归档（`task_continuity`） | 线程数据卷在跨容器/多实例部署时必须挂载同一共享存储；**本地 SQLite FTS5 索引（DeerMem / Task Continuity）严禁放到跨主机 NFS 共享盘上**（防锁损坏）。 |
