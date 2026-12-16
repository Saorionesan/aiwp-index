# 业务模块 04：V3/V4 业务系统中心（Business System Center）

> [← 上一章：Agent、项目、会话与记忆](./03-agents-projects-threads-and-memory.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：知识中心与 RAG →](./05-knowledge-center-and-rag.md)

**真实用户动作开场**：业务管理员在后台接入企业工单系统（导入 OpenAPI 或同步远程 MCP / Custom Connector），审核发布“查询本人未关闭工单（读）”与“转派工单（写）”两个工具并授权给客服小陈；小陈在聊天中说“帮我查一下我负责的未关闭工单，然后把 `#1042` 转给小王”，系统先通过 `tool_search` 冻结加载工具并完成个人 OAuth 查出列表，再针对写操作生成**冻结提案确认卡**，待小陈点击确认（及必要审批人批准）后以固定 `operation_id` 幂等派发，即便外部系统超时也能阻止重复写入并支持对账与人工核销。

---

## 1. 职责与边界

- **解决什么问题**：把企业外部业务系统（工单、CRM、ERP、招生、审批系统等）以**“统一接入 → 审核发布版本 → 显式用户 Grant → 按需受控发现 → 读查与报表渲染 → 写操作冻结提案/确认/审批/语义防重/核销 → 定时只读业务日报”**的完整工程闭环接入 AIWP。
- **谁使用**：
  - 平台管理员（`admin`）：全租户系统管理、高危/独立限时豁免审批、Custom Connector 审核安装、熔断器重置。
  - 业务管理员（`business_admin`）：仅管理本人负责系统（`SystemRow.owner_id == actor`）的连接、HTTP/MCP 工具同步、发布、Grant 授权、日报模板与在线 `outcome_unknown` 核销。
  - 普通员工：绑定个人静态凭据或完成个人 OAuth，查看已授权能力目录，在对话中使用工具、确认本人写提案、审批被指派操作、订阅与试跑业务日报。
- **依赖哪些模块**：PostgreSQL（强制，且需迁移至 **`aiwp_0016+`**）、AIWP 主密钥（`BoundSecretCipher`）、宿主 `tool_search`、LangGraph `interrupt` 与 `resume_thread_interrupt`、宿主 `ScheduledTaskService`（`task_kind="business_report"`）、`integerai-tabular`（CSV 公式安全）、可选 Redis（多实例或生产写入强制）、可选独立 Linux 守护进程 `connector_worker`（运行 Custom Connector OCI 容器）。
- **哪些工作交给外部系统**：业务事实主库、核心业务规则校验与最终写回执仍归属源业务系统；AIWP 不接管源系统主库。

---

## 2. 代码地图与首处断点

| 层次 | 关键文件（均位于 [`backend/app/aiwp/business/`](../../../../backend/app/aiwp/business/)） | 核心职责 |
| --- | --- | --- |
| **扩展入口与配置** | `extension.py`, `schemas.py`, `errors.py`, `service.py` | `BusinessConfig`、`BusinessService`（3 个后台 Worker：`aiwp-business-writes`、`aiwp-connector-installs`、`aiwp-business-sync`） |
| **数据模型与仓储** | `models.py`, `repair_models.py`, `repository.py`, `management.py`, `migration_audit.py` | 28 张无物理 FK 业务表、版本发布校验、`ToolGrantRow`、试用线程 `TrialRow`、系统图片/上下文管理 |
| **三类连接器适配** | `http_catalog.py`, `sources.py`, `sync.py`, `connectors.py`, `connector_archive.py`, `connector_worker/{supervisor,entrypoint,Dockerfile}` | OpenAPI 3.0/3.1 导入与 HTTP 工作台、MCP Streamable HTTP/SSE 同步、Ed25519 签名 Custom Connector 包扫描与 `--network=none` OCI 容器代理执行 |
| **安全传输、凭据与 OAuth** | `transport.py`, `credentials.py`, `oauth.py`, `protection.py`, `protection_scripts.py` | `not_allowed_targets` + DNS 固定传输、TLS Profile、平台/个人静态/用户 OAuth PKCE(S256)、Redis Lua 限流并发与熔断器 |
| **Agent 运行时与搜索** | `runtime.py`, `search.py`, `run_budget.py` | `BusinessAdmission`（版本冻结）、`BusinessTools`（`MODEL_PHYSICAL`）、`tool_search`（单次 5 / 单 Run 24 行锁计数）、`RunBudget`（单 Run 20 调 / 单连接 10 / 3 写提案） |
| **写操作全生命周期与修复** | `operations.py`, `write_guard.py`, `write_dedup.py`, `write_resolution.py`, `write_waivers.py`, `write_repair_policy.py` | 冻结提案、写前预检、语义指纹防重、原子 `claim_dispatch`、`outcome_unknown` 分类、只读对账、在线人工核销、双人分离限时豁免、检查点恢复 |
| **业务日报与路由** | `reports.py`, `scheduling.py`, `router.py` | HTML 报表渲染与安全落盘、YAML/DB 日报模板、确定性只读报告图、`occurrence_not_before` 抖动、~80 个 `/api/aiwp/v1/business/*` 路由 |

> **第一处值得打断点的位置**：[`app/aiwp/business/runtime.py::BusinessTools.awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) 与 [`app/aiwp/business/operations.py::Operations.execute`](../../../../backend/app/aiwp/business/operations.py#L719)。  
> **原因**：前者拦住所有 `tool_search`、业务读工具与写提案创建；后者是写操作离开数据库进入外部系统的总执行枢纽（预检 → 限流熔断 → 原子 `claim_dispatch` → 外部发送 → 同步回执或 `outcome_unknown`）。

---

## 3. 配置与执行

### 3.1 运维配置与就绪门槛

- 配置位于 `config.yaml -> plugins[app.aiwp.extension:install].config.business_center`（默认 `enabled: false`）。
- **多实例强制 Redis**：若检测到多进程或 `scheduler.multi_instance=true` 且 `protection.backend == "memory"`，`BusinessService.start()` 立即将自身置为 `config_error=True` 拒绝服务。
- **生产写入强制保护**：生产环境写操作必须满足 `protection.backend == "redis"`（Redis 不可达直接 fail-closed 返回 `503 business_protection_unavailable`），并且具备运维配置的 `ProductionWriteEvidence`（`single_record=True`, `read_back=True`, `idempotent=True`, 预检声明匹配）或有效的双人分离限时豁免 `WriteWaiverRow`。
- **重要安全边界（必须知晓）**：[`transport.py:137-139`](../../../../backend/app/aiwp/business/transport.py#L137-L139) 当前默认 HTTPS 直连设置 `verify=False`（跳过证书/主机名校验），只有连接显式配置了 `tls_profile_id` 并在 `config.business_center.tls_profiles` 指定 CA 路径时才开启严格 TLS 校验。所有请求均执行 `not_allowed_targets` 黑名单、云元数据 IP 封锁、禁 3xx 重定向与 DNS 固定。

### 3.2 三类接入方式如何走向发布

```mermaid
flowchart LR
    subgraph Sources["三类业务源接入"]
        REST["REST / OpenAPI 3.0/3.1<br/>http_catalog.py"] --> HTTPVer["HttpOperationRow + HttpVersionRow<br/>工作台试调 -> derive-tool"]
        MCP["远程 HTTP MCP (Streamable/SSE)<br/>sync.py"] --> CapDraft["CapabilityRow (status=pending_review)<br/>+ 不可变 VersionRow (version_number)"]
        Custom["Custom Connector (.whl/.zip)<br/>Ed25519 验签 + AST 禁网扫描 -> Review -> Install"] --> CapDraft
        HTTPVer --> CapDraft
    end
    CapDraft -->|"审核描述 + 校验写契约与证据<br/>POST /publish 或 batch-publish"| Pub["status=published<br/>pinned published_config = connection.config_version"]
    Pub -->|"显式授权 ToolGrantRow"| Agent["员工对话 via tool_search (冻结版本)"]
```

- **Custom Connector 零密钥容器隔离（`connector_worker`）**：[`supervisor.py`](../../../../backend/app/aiwp/business/connector_worker/supervisor.py#L28-L55) 按内容哈希以 `--network=none --read-only --cap-drop=ALL --pids-limit=24 --memory=48..192m` 启一次性容器执行 `entrypoint.py`；容器拿不到任何密钥，当插件代码调用 `context.request(action_name)` 时通过 stdout/WebSocket 回调 Gateway，**由 Gateway 侧 `Connectors.proxy()` 注入凭据、走 `BusinessTransport` + 熔断限流、裁剪 `response_fields` 并脱敏后把 JSON 喂回容器**！

---

## 4. 接口与数据

### 4.1 28 张业务表（`aiwp_0007`、`0008`、`0011`、`0016`，零物理外键）

按职责分为 5 组（全部表与关键索引见 [附录五](../appendices/05-data-and-state-index.md)）：
1. **系统与连接目录（9 表）**：`aiwp_business_systems`、`aiwp_business_system_images`、`aiwp_business_system_contexts`、`aiwp_business_connections`、`aiwp_business_http_operations`、`aiwp_business_http_versions`、`aiwp_business_candidates`（1h 临时导入/发现候选）、`aiwp_business_connector_artifacts`、`aiwp_business_connector_previews`、`aiwp_business_connector_packages`（共 10 表）。
2. **能力版本、授权与凭据（6 表）**：`aiwp_business_capabilities`、`aiwp_business_versions`（`0011` 加 `version_number` 唯一约束）、`aiwp_business_tool_grants`（显式用户授权 `UQ(tenant_id, user_id, tool_id)`）、`aiwp_business_user_credentials`（个人静态凭据密文）、`aiwp_business_authorizations`（用户 OAuth 令牌密文与单飞刷新租约）、`aiwp_business_oauth_states`（5m PKCE 状态）、`aiwp_business_oauth_revocations`（异步退订重试队列）。
3. **运行时冻结、试用与读执行（3 表）**：`aiwp_business_run_snapshots`（`FOR UPDATE` 锁保 24 工具上限与 Run 预算）、`aiwp_business_trials`（测试环境试跑线程绑定）、`aiwp_business_executions`（读执行快照、SHA-256 与 HTML 报告引用）。
4. **写操作账本、防重与豁免（5 表）**：`aiwp_business_operations`（核心写状态机，带 `uq_aiwp_business_thread_confirmation` 同线程单待确认约束与 **`aiwp_0016` `uq_aiwp_business_op_active_effect` 同语义指纹防重部分唯一索引**）、`aiwp_business_legacy_write_capabilities`（切流存量写盘点）、`aiwp_business_write_waivers`（限时豁免）、`aiwp_business_requests`（API 幂等回执）、`aiwp_business_audit`（全链路审计）。
5. **业务日报（3 表）**：`aiwp_business_report_templates`、`aiwp_business_report_tasks`（ID 对齐宿主 `scheduled_tasks`）、`aiwp_business_report_deliveries`（ID 对齐宿主 `scheduled_task_runs`）。

### 4.2 关键路由分组（Prefix `/api/aiwp/v1/business`，[`router.py`](../../../../backend/app/aiwp/business/router.py)）

- **总览与目录**：`GET /meta`、`/overview`、`/directory/users`
- **系统与连接管理**：`/systems/*`（含 `/image`、`/context`、`/impact`）、`/connections/*`（`/test`、`/circuit-breaker/reset`、`/tools/sync`、`/mcp-discovery`、`/openapi-imports/*`、`/http-operations/*`）
- **自定义连接器**：`/connector-packages/{preview,previews/{id},review,install,disable}`、`/connections/{id}/connector-version*`
- **能力与授权**：`/tools`、`/tools/batch-publish`、`/tool-grants`、`/tool-grants/batch`、`/trials`、`/capabilities/{id}/{versions,upstream-check,test,publish,disable,deprecate,enable}`
- **员工目录与个人凭据/OAuth**：`GET /available-capabilities`、`GET/PUT/DELETE /connections/{id}/user-credential`、`GET/POST/DELETE /connections/{id}/authorization*`、`GET /oauth/callback`
- **执行、写确认/审批与核销/豁免**：`GET /executions*`（含 `/export` 安全 CSV）、`GET /operations/{id}`、`POST /threads/{tid}/operations/{oid}/{confirm|cancel}`、`POST /operations/{oid}/{approval,reconcile,resolve-unknown}`、`POST/GET /capabilities/{id}/idempotency-waivers*`
- **业务日报**：`/report-templates*`、`/report-tasks*`（含 `/pause`、`/resume`、`/trigger`、`/runs/{occ_id}/acknowledge`）

---

## 5. 逐步跟读（写操作核心成功路径 + 关键失败/超时防重分支）

> 只读查询、写确认与业务日报的完整跨模块案例（含 JSON 快照与时序图）详见 [实战案例二](../walkthroughs/02-business-read-write-and-schedule.md)；此处聚焦模块内写状态机与防重核心。

```mermaid
stateDiagram-v2
    [*] --> pending_confirmation: 模型调写工具 -> 校验/预检/防重 -> 冻结提案 + interrupt()
    pending_confirmation --> canceled: 用户取消 / 超时过期 / 授权变化
    pending_confirmation --> pending_approval: 本人确认(需审批人)
    pending_confirmation --> queued: 本人确认(无需额外审批)
    pending_approval --> rejected: 审批人驳回(记理由)
    pending_approval --> queued: 审批人批准(二次复核)
    queued --> executing: Worker FOR UPDATE SKIP LOCKED 领取
    executing --> failed: 派发前拒绝 / 4xx / 412 冲突 (upstream_called=False/已拒)
    executing --> succeeded: 2xx 同步成功(生产需有效 receipt_id_path)
    executing --> outcome_unknown: claim_dispatch 后超时/5xx/429/202/断连 (严禁自动重试!)
    outcome_unknown --> outcome_unknown: 只读对账/在线核销写入 resolution_status<br/>(保留原 status=outcome_unknown 并释放防重锁)
```

### 5.1 核心写成功路径（简化表）

| 步 | 调用方 | 被调符号与位置 | 状态变化与安全门禁 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | 模型调 `aiwp_business_<id>` | [`runtime.py::BusinessTools.awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) | 拒绝后台续跑/子 Agent/同轮多写；`run_budget.reserve()` 锁根 `RunSnapshotRow` 检查写提案上限（3） | 协程 + DB 行锁 |
| 2 | `BusinessService.propose_guarded` | [`write_guard.py`](../../../../backend/app/aiwp/business/write_guard.py) + [`operations.py::Operations.create`](../../../../backend/app/aiwp/business/operations.py#L72) | 若配 `precheck`，事务外先查匹配行数（15s 有效，`0 -> 409`，`>1 -> 422`）；事务内检查生产证据/豁免、计算 `effect_digest` 防重、加密冻结 `payload` 与 `source_contract`，插入 `OperationRow(status="pending_confirmation")`，发 `business_operation` 自定义帧并调用 LangGraph **`interrupt(locator)`** 挂起图 | 事务外 HTTP + 短 DB 事务 + 图挂起 |
| 3 | 用户点击确认卡 | `POST /threads/{tid}/operations/{oid}/confirm` → [`operations.py::decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L388) | 常量时间比对浏览器 `access_token` 的 `session_hash`、乐观锁 `revision`、`validate_current()` 全量复核 Grant/账号版本/连接版本/防重 → 置 `status="queued"` | HTTP 同步事务 |
| 4 | 后台 `aiwp-business-writes` Worker | [`operations.py::Operations.claim`](../../../../backend/app/aiwp/business/operations.py#L567) → `execute()` | `SKIP LOCKED` 领取置 `executing`；重跑预检 + 获取 Redis 限流熔断租约；**在字节发出前的瞬间执行原子 `claim_dispatch()`** 写入 `upstream_called=None` 与 `dispatch_claimed_at`（此后结构上绝不可能重发）；携带固定 `operation_id`（`Idempotency-Key` / `If-Match`）发出请求 | 后台异步 Worker + 网络 |
| 5 | 收到同步 2xx + 回执 | `Operations.finish` → `resume_next()` | 落库 `status="succeeded"` 与 `receipt`；Worker 调宿主 `resume_thread_interrupt()` **在无 Web 会话下以只读模式（剥离写工具）恢复原精确 Checkpoint**，向模型交付结果并输出最终回复 | 后台 Worker + 内部 Resume |

### 5.2 源码可证失败 / 超时防重分支：`outcome_unknown` 锁死重复写

- **场景**：第 4 步 `claim_dispatch()` 刚落库，发出 HTTP POST 后上游业务系统 12 秒读超时（或返回 502/429，或 Gateway 此时崩溃租约过期）。
- **代码行为**（[`operations.py:758-879`](../../../../backend/app/aiwp/business/operations.py#L758-L879)、[`write_dedup.py:35-103`](../../../../backend/app/aiwp/business/write_dedup.py#L35-L103)）：
  1. 绝不自动重试！记录 `status="outcome_unknown"`, `reason_code="source_outcome_unknown"`, `upstream_called=True`，恢复对话时给模型返回 `do_not_retry=True` 指引。
  2. 只要该行 `resolution_status IS NULL`，PostgreSQL 部分唯一索引 `uq_aiwp_business_op_active_effect(tenant_id, actor_id, capability_id, effect_digest)` 会**持续拦截同一业务语义的新提案**（返回 `409 duplicate_write_unknown_outcome` + `business_write_conflict` 卡片）。
  3. **如何解除**：① 调用 `POST /operations/{id}/reconcile` 按冻结 `source_contract` 只读查回（核实到源端回执则置 `resolution_status="resolved_applied"`）；或 ② 负责该系统的管理员核对源系统后调用 `POST /operations/{id}/resolve-unknown` 登记在线人工核销结论（`resolved_applied` 或 `resolved_not_applied`），**原始 `status="outcome_unknown"` 永远保留作审计证据，同时释放防重索引**。

---

## 6. 与 Agent 的关系

- **按需冻结发现（避免上下文爆炸）**：`BusinessAdmission` 在 Run 准入时仅冻结用户当前有权使用的 `(capability_id -> published_version_id)` 快照，**不把所有业务工具 Schema 塞进 Prompt**。主 Agent、Custom Agent 与子 Agent 均通过宿主 `tool_search` 按关键词/意图检索并加载（单次最多 5 个、整 Run 在 `RunSnapshotRow FOR UPDATE` 行锁下累计最多 24 个；需在**下一轮**才可调用刚加载的工具，缺个人凭据时返回连接引导卡且不扣名额）。
- **子 Agent 权限收窄**：`BusinessAdmission.delegate()` 共享父 Run 的 24 工具与调用预算，但**彻底禁止子 Agent 发起写操作**（直接返回 `parent_confirmation_required` 让其把参数交回主 Agent 提请用户确认）。
- **定时业务日报（可信服务端固定图）**：[`scheduling.py:820-902`](../../../../backend/app/aiwp/business/scheduling.py#L820-L902) 不走自由 LLM，而是向宿主 `ScheduledTaskService` 提供**单节点确定性只读 `StateGraph`**（`START -> business_report -> END`），在 6 个检查点实时复核模板/能力/用户 Grant，支持 `occurrence_not_before` 确定性抖动防整点洪峰，并把渲染好的 HTML 报表原子写入线程 `outputs/`。

---

## 7. 调试、改动与自测

- **代表测试**（8 文件 132 用例）：[`tests/test_aiwp_business_postgres.py`](../../../../backend/tests/test_aiwp_business_postgres.py)、[`test_aiwp_business_contract.py`](../../../../backend/tests/test_aiwp_business_contract.py)、[`test_aiwp_business_write_dedup_postgres.py`](../../../../backend/tests/test_aiwp_business_write_dedup_postgres.py)、[`test_aiwp_business_protection.py`](../../../../backend/tests/test_aiwp_business_protection.py)、[`test_aiwp_business_run_budget.py`](../../../../backend/tests/test_aiwp_business_run_budget.py)、[`test_aiwp_connector_worker.py`](../../../../backend/tests/test_aiwp_connector_worker.py)。
- **应观察变量**：`RunSnapshotRow.versions`、`OperationRow.{status,confirmation_status,resume_status,upstream_called,effect_digest,resolution_status}`、`ProtectionController` 熔断器状态、`session_binding(request)`。
- **改动同步项**：任何涉及写去重/豁免/核销逻辑的变更，必须同时核对 `database.py::schema_ready("business_center")` 对 `uq_aiwp_business_op_active_effect` 的谓词检查以及智能组织 P2 的 `app/aiwp/organization/business.py` 集成点。
- **一句话总结**：业务系统中心把外部系统的读/写/定时报表全部收束进“版本冻结 → 实时复鉴权 → 写前预检与原子派发占位 → 超时不重发与核销闭环”的强一致工程护栏。
- **源码自测小问题**：当用户的写操作在后台执行完成并由 `Operations.resume_next()` 自动恢复对话线程后，如果模型试图顺手在同一轮再发起第二个写操作，后端会怎么处理？为什么？  
  - **参考答案**：**直接拒绝（返回 `session_confirmation_required` 错误，且模型根本看不到写工具 Schema）**。因为后台 Worker 恢复通过 [`extension_agent_runs.py:247-339`](../../../../backend/app/gateway/extension_agent_runs.py#L247-L339) 构造的内部请求**没有浏览器 `access_token` Cookie**（`session_binding` 为 `None`），[`BusinessAdmission._scope()`](../../../../backend/app/aiwp/business/runtime.py#L185-L191) 因此将 `background_write_resume` 设为 `True`，剥离全部写工具并将 `tool_search` 限制为只读，直到用户在浏览器发起下一条真实会话消息为止。
