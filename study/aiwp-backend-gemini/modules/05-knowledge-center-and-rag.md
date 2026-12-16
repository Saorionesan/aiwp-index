# 业务模块 05：知识中心（WeKnora v2）与宿主 RAG（RAGFlow / LightRAG）

> [← 上一章：业务系统中心](./04-business-system-center.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：数据源与 Data Agent →](./06-data-sources-and-data-agent.md)

**真实用户动作开场**：法务主管在“知识中心”新建了《供应商准入与合规制度库》，上传了一份 35 MiB 的 PDF 制度手册并给采购专员小李授予 `reader` 权限；小李在聊天框勾选该知识库后提问“A 供应商注册资本 500 万、成立 1 年，是否满足我司准入规则？”。系统在模型第一次开口之前就确定性地安排了首轮原生检索，若初次摘要缺关键条款还允许在同文档内精准补查，并将命中的条款片段**仅注入本次物理模型请求**而不写入 Checkpoint、长期记忆或外部 Trace，最终在回答末尾附带可核验的引用链接。

---

## 1. 职责与边界

- **解决什么问题**：提供两套互斥可选的企业知识检索方案：
  1. **AIWP 知识中心（`app/aiwp/knowledge_center/`，WeKnora v0.9.0，Scope v2）**：完整的企业知识库建库、单文件安全上传与分块派发、库级 RBAC/ACL（`owner`/`editor`/`reader`）、异步任务状态机、强制首检 + 文档内精查、防泄露临时证据注入与引用兜底。
  2. **宿主传统 RAG（`chat_provider="legacy"`，Scope v1）**：对接外部 **RAGFlow**（只读数据集/文档目录 + 多 Embedding 组交错召回）或 **LightRAG**（单工作区 `POST /query/data` 检索），不包含知识库上传和治理后台。
- **谁使用**：`admin`（Provider 健康检查与建库）、`business_admin` 与配置白名单 `creator_user_ids`（建库并自动成为 `owner`）、被授予 `editor`（上传/重解析/删文档）与 `reader`（检索与对话引用）的普通员工。
- **依赖哪些模块**：PostgreSQL（WeKnora 知识中心强依赖，修订 `aiwp_0009+`）、AIWP 独立迁移链、Run 准入与 `MODEL_LOGICAL`/`MODEL_PHYSICAL` 中间件锚点、宿主 `MemoryWritePolicyMiddleware` 与外部追踪抑制；**当开启 WeKnora 对话模式时强制要求关闭 Monocle 追踪**（`KnowledgeCenterService.supports_chat()`）。
- **哪些工作交给外部系统**：文档分块解析、向量化索引存储和底层语义召回由外部 **WeKnora v0.9.0**（或 RAGFlow / LightRAG）服务负责；AIWP 掌控本地 UUID 映射、权限真值表、内容哈希去重、上传暂存、异步对账与模型侧防泄露门禁。

---

## 2. 代码地图与首处断点

| 模块 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **AIWP 知识中心入口与配置** | [`app/aiwp/knowledge_center/extension.py`](../../../../backend/app/aiwp/knowledge_center/extension.py)、[`config.py`](../../../../backend/app/aiwp/knowledge_center/config.py)、[`service.py`](../../../../backend/app/aiwp/knowledge_center/service.py) | `KnowledgeConfig`、`ProviderConfig`（4 个独立密钥环境变量）、`KnowledgeCenterService` |
| **数据模型与仓储** | [`models.py`](../../../../backend/app/aiwp/knowledge_center/models.py)、[`repository.py`](../../../../backend/app/aiwp/knowledge_center/repository.py)、[`aiwp_0009_knowledge_center.py`](../../../../backend/app/aiwp/persistence/migrations/versions/aiwp_0009_knowledge_center.py) | 7 张 `aiwp_kb_*` 表、`KnowledgeRepository`（库级 ACL、`revision` 乐观锁、`blocks_retrieval` 暂停机制） |
| **安全暂存、WeKnora 驱动与作业** | [`staging.py`](../../../../backend/app/aiwp/knowledge_center/staging.py)、[`provider.py`](../../../../backend/app/aiwp/knowledge_center/provider.py)、[`jobs.py`](../../../../backend/app/aiwp/knowledge_center/jobs.py) | `Staging`（`0o700` 目录 + Office ZIP/PDF/UTF-8 校验 + SHA-256/MD5）、`WeKnora` 客户端、`JobWorker`（`FOR UPDATE SKIP LOCKED` + 5m 租约 + `claim_token`） |
| **检索与 Agent 运行时** | [`retrieval.py`](../../../../backend/app/aiwp/knowledge_center/retrieval.py)、[`runtime.py`](../../../../backend/app/aiwp/knowledge_center/runtime.py)、[`scope.py`](../../../../backend/app/aiwp/knowledge_center/scope.py)、[`router.py`](../../../../backend/app/aiwp/knowledge_center/router.py) | `KnowledgeAdmission`、`KnowledgeFirst`（`MODEL_LOGICAL`）、`KnowledgeTools`（`MODEL_PHYSICAL`）、`within_citation`、`with_model_only_tool_content()`、22 个接口 |
| **宿主传统 RAG（Legacy）** | [`app/gateway/routers/knowledge.py`](../../../../backend/app/gateway/routers/knowledge.py)、[`knowledge_scope_admission.py`](../../../../backend/app/gateway/knowledge_scope_admission.py)、[`deerflow/community/ragflow/`](../../../../backend/packages/harness/deerflow/community/ragflow/)、[`lightrag/`](../../../../backend/packages/harness/deerflow/community/lightrag/)、[`knowledge_scope_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/knowledge_scope_middleware.py) | `RAGFlowClient`、`LightRAGClient`、`KnowledgeScopeMiddleware` |

> **第一处值得打断点的位置**：[`app/aiwp/knowledge_center/runtime.py::KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326) 与 [`KnowledgeTools._model`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L442)。  
> **原因**：前者直观展示 AIWP 如何不靠“祈祷模型自觉调工具”，而是在第一次 LLM 请求前由代码确定性触发原生 `knowledge_search`；后者展示临时证据如何在发出物理请求前复核 ACL/代次/会话并注入、落盘日志前再被剥离。

---

## 3. 配置与执行

### 3.1 `weknora` vs `legacy` 互斥切换与fail-closed

- 在 `plugins[app.aiwp.extension:install].config.knowledge_center` 中配置 `enabled: true` 与 `chat_provider: "weknora"`（默认 `enabled: false, chat_provider: "legacy"`）。
- `ProviderConfig` 要求 3 个 WeKnora API Key（`AIWP_WEKNORA_RETRIEVE_KEY`、`AIWP_WEKNORA_INGEST_KEY`、`AIWP_WEKNORA_MANAGE_KBS_KEY`）**互不相同**（职责分离），且外加至少 32 字节的 `AIWP_KNOWLEDGE_SOURCE_SIGNING_KEY` 签发来源句柄。
- 若配置 `chat_provider: "weknora"` 但其他参数校验失败，系统刻意保留 `chat_provider="weknora"` + `config_error=True`（**fail-closed**，绝不静默降级回 RAGFlow）；当成功切到 `weknora` 时，`KnowledgeAdmission.filter_tools` 自动屏蔽全部 `deerflow.community.ragflow.*` 工具。
- 当环境切换 Provider 实例后重放旧会话，`knowledge_scope_admission.py` 会因 `provider_instance`（UUIDv5）不匹配返回 **`409 KB_SCOPE_RESELECT_REQUIRED`** 要求用户重新勾选知识库。

### 3.2 建库模型回退与单文件分块上传

- **建库默认模型**：若未在配置写死 `embedding_model_id` / `summary_model_id`，`WeKnora.resolve_base_models()` 在派发前通过 `manage_kbs` 密钥读取 WeKnora 的 `GET /api/v1/tenants/kv/default-settings`（摘要取 `chat_model_id`）；缺少 `embedding_model_id` 则在派发前确定性报错 `503 KB_PROVIDER_CONFIG_INVALID`，不留远程脏库。
- **单文件上传保护**：
  - 上限由 `max_file_size_mb`（默认 **50 MiB**）控制，Nginx 对上传路径设为 `client_max_body_size 0` 放行，交由 Gateway 鉴权后用 `MultiPartParser` 流式限长 + 并发信号量 `upload_concurrency=2` + 全局暂存配额 `max_staging_bytes=500 MiB` 约束。
  - 支持 `.txt`/`.md`/`.csv`/`.pdf`/`.docx`/`.pptx`/`.xlsx`；Office ZIP 检查加密/目录穿越/VBA 宏/解压炸弹（<=128 MiB），PDF 查 `%PDF-` 魔数，文本查合法 UTF-8。
  - Worker 发送前以 `O_NOFOLLOW` 打开同一 FD 复验 SHA-256 并流式分块传给 WeKnora（绝不整文件读入内存）；若上传超时回执丢失，`_verify()` 用 MD5 找到远程文档后回下核对 **SHA-256** 一致才放行发布。
  - **并发与暂停**：同一父库锁下允许不同文档并发排队上传；但删除/重解析文档会置 `blocks_retrieval=True` 并递增 `base.retrieval_revision`，暂停该库检索直到操作完成。

---

## 4. 接口与数据

### 4.1 7 张 PostgreSQL 知识表（`aiwp_0009`，无物理外键）

| 表名 | ORM 类 | 关键约束与字段 |
| --- | --- | --- |
| `aiwp_kb_provider_instance` | `ProviderRow` | `id` (UUIDv5), `target_fingerprint`, `capabilities` (`retrieve`/`manage_kbs`/`ingest`), `status` |
| `aiwp_knowledge_base` | `KnowledgeBaseRow` | `remote_kb_id`, `owner_user_id`, `lifecycle_status`, `revision` (乐观锁), `retrieval_revision`, `latest_job_id` |
| `aiwp_kb_grant` | `GrantRow` | `UQ(tenant_id, kb_id, user_id)`, `role` (`editor`/`reader`), `expires_at`, `revoked_at` |
| `aiwp_kb_document_ref` | `DocumentRow` | `remote_document_id`, `content_hash` (部分唯一索引 `uq_aiwp_kb_active_hash` 防同库重复上传), `process_status`, `index_generation`, `blocks_retrieval` |
| `aiwp_kb_job` | `JobRow` | `kind` (`create_base`/`upload_document`/`reprocess_document`/`delete_document`/`delete_base`), `state`, `phase` (`preparing`/`dispatching`/`verifying`/`finished`/`confirmation_required`), `claim_token`, `lease_until` (5m), `staging_ref`, `UQ(actor, scope, idempotency_key)` |
| `aiwp_kb_retrieval_trace` | `RetrievalTraceRow` | `query_hash` (HMAC), `kb_ids`, `result_refs` (**仅存 `{kb_id, doc_id, chunk_id, generation, fingerprint, window}` 引用，绝不存正文片段**), `expires_at`（过期 7 天后分批清理） |
| `aiwp_kb_audit` | `AuditRow` | `actor_id`, `target_id`, `operation`, `outcome`, `trace_id`, `detail` |

### 4.2 全部 HTTP 接口（22 个 AIWP 路由 + 2 个 Legacy 路由）

- **AIWP 知识中心（`/api/aiwp/v1/knowledge-center`，强制 `session` + `X-Expected-User-Id`）**：
  - 元信息与 Provider：`GET /meta`、`GET /providers/{id}`、`POST /providers/{id}/health-check`（admin）
  - 知识库：`GET/POST /bases`、`GET/PATCH/DELETE /bases/{kb_id}`
  - 文档：`GET /bases/{kb_id}/documents`、`POST /bases/{kb_id}/documents/upload`（202）、`GET/PATCH/DELETE /bases/{kb_id}/documents/{doc_id}`、`POST .../reprocess`（202）
  - 授权与任务：`GET/POST /bases/{kb_id}/grants`、`DELETE /bases/{kb_id}/grants/{grant_id}`、`GET /jobs/{job_id}`、`POST /jobs/{job_id}/retry`
  - 检索与溯源：`POST /retrieval/search`、`GET /sources/{source_handle}`、`GET /retrieval/traces/{search_id}`
- **宿主 Legacy RAGFlow（`/api/knowledge`）**：`GET /retrieval-catalog/datasets`、`GET /retrieval-catalog/datasets/{dataset_id}/documents`。

---

## 5. 逐步跟读（强制首检 + `within_citation` 精查 + 权限撤销拒绝分支）

### 5.1 核心成功路径：勾选知识库提问 → 强制首检 → 文档内精查 → 临时证据注入与引用兜底

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | `start_run()` | [`knowledge_scope_admission.py`](../../../../backend/app/gateway/knowledge_scope_admission.py#L61) + [`KnowledgeAdmission.prepare`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L154) | 校验 `session`、规范化 v2 `selected` 范围（<=50 库）并与 Custom Agent 范围求交；返回 **`RunPolicy(memory_write_allowed=False, external_tracing_allowed=False)`** | 协程 + DB 读 |
| 2 | 第 1 次模型派发前 | [`KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326)（`MODEL_LOGICAL`） | 跳过寒暄/“不要查知识库”/纯润色指令；将用户问题脱敏后直接合成一条 `AIMessage(tool_calls=[knowledge_search])` 并调用 `record_scheduled_tool_call()`，**跳过首次无效模型猜测直接进入 ToolNode** | 协程内短路 |
| 3 | `ToolNode` | [`KnowledgeTools`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L540) → `retrieval.py` | 校验 ACL 与活跃状态 → 调 WeKnora 检索 → 将仅含引用与 `source_handle` 的 JSON 写进 `ToolMessage`（正文仅存进程内存 `RunEvidence`）并写 `RetrievalTraceRow` | 异步网络 + DB 写 |
| 4 | 模型请求前 | [`KnowledgeTools._model`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L442)（`MODEL_PHYSICAL`） | 逐条调用 `store.model_access()` 复核 ACL、`index_generation`、`token_version`、`session_expires_at`；通过后将去重片段（<=12,000 B）以 `with_model_only_tool_content()` 仅注入本次物理模型请求；总预算：1 首检 + 最多 **2 次补查**（<=24,000 B） | 协程 + DB 复核 |
| 5 | 模型需查同文档漏项 | 模型调 `knowledge_search(query=..., within_citation=...)` | 解析 `source_handle` 复核 ACL/解析代次 → 从 WeKnora 分页拉取该文档最多 2×50 分块 → 扩展侧精确 IDF 词项排序并截取 1,600 B 窗口返回 | 异步网络 + 内存排序 |
| 6 | 模型最终回答 | `_ensure_source_links()` + `restore_journal_tool_message()` | 若模型漏写 `#knowledge-...` 链接，自动追加本轮真实注入的前 2 条“检索来源”；落盘 Journal/Checkpoint 时自动剥离临时物理正文 | 协程内处理 |

### 5.2 源码可证拒绝分支：对话进行中管理员撤回用户 `reader` 权限或用户登出

- **路径 1（中途撤权）**：小李的首检命中了制度文档，就在模型准备读证据生成回复的瞬间，库 `owner` 删除了小李的 `GrantRow`。第 4 步 `KnowledgeTools._model()` 在物理请求发给 LLM 前执行 `store.model_access()` 发现权限已失效，**拒绝注入该文档正文片段**（绝不因“刚刚查过”而继续喂给模型）。
- **路径 2（登出会话）**：用户登出触发 `KnowledgeAdmission.session_ended()`，立即清空进程内该会话所有活跃 `RunEvidence` 缓存；同时 `model_access()` 也会因 `token_version` 变化拒绝后续读取。

---

## 6. 与 Agent 的关系

- **代码强制 vs 模型自主的清晰切分**：
  - **代码强制**：勾选知识库后，第 1 次 `knowledge_search` 由 `KnowledgeFirst` 强制调度；总检索次数（3 次）与总字节（24 KB / 物理 12 KB）由 `RunEvidence` 强制封顶；禁止写入长期记忆和外部追踪由 `RunPolicy` 强制执行；引文兜底由 `_ensure_source_links()` 保底。
  - **模型自主**：是否发起第 2、3 次补查，是否传入 `within_citation` 钻取同一文档，以及如何综合业务数据与条款推理得出结论，由 LLM 自主决策。
- **子 Agent 继承**：普通 `task` 委派经 `KnowledgeAdmission.delegate()` 继承相同主体和已准入库范围，但子 Agent 标记 `delegated=True` 关闭 `KnowledgeFirst` 强首检循环；引用通过 `knowledge_source_refs` 回传父 Agent。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_aiwp_knowledge_center_api.py`](../../../../backend/tests/test_aiwp_knowledge_center_api.py)、[`test_aiwp_knowledge_center_provider.py`](../../../../backend/tests/test_aiwp_knowledge_center_provider.py)、[`test_gateway_knowledge_scope_admission.py`](../../../../backend/tests/test_gateway_knowledge_scope_admission.py)、[`test_knowledge_router.py`](../../../../backend/tests/test_knowledge_router.py)。
- **应观察变量**：`features.knowledge_center`、`additional_kwargs["knowledge_scope_provider_instance"]`、`RunEvidence.first_search_id`、`MODEL_ONLY_TOOL_CONTENT_KEY`、`RetrievalTraceRow.result_refs`。
- **常见错误与改动同步项**：若部署启用了 `MONOCLE_TRACING`，WeKnora 对话功能会自动报告不可用（因全局 OTel Tracer 会捕获物理模型请求中的受保护证据正文），排查“配置开了却选不了知识库”时先查 Monocle 开关与 `aiwp_0009` 就绪状态。
- **一句话总结**：AIWP 知识中心通过“本地 PG 权限真值 + WeKnora 分块托管 + `MODEL_LOGICAL` 强制首检 + `MODEL_PHYSICAL` 瞬态证据防泄露注入”，让企业私密制度文档既能高召回引用，又绝不沉淀到 Checkpoint、长期记忆或外部追踪系统。
- **源码自测小问题**：如果某个知识库的一篇文档正文已被模型在 `knowledge_search` 中读到，重启 Gateway 后，能否从 `run_events` 或 `aiwp_kb_retrieval_trace` 表中直接查出那段原始文档摘录文字？为什么？  
  - **参考答案**：**不能**。[`RetrievalTraceRow.result_refs`](../../../../backend/app/aiwp/knowledge_center/models.py#L149-L167) 只存引用定位元数据（`kb_id`/`document_id`/`chunk_id`/`generation`/`window`），不存正文；而 `ToolMessage` 里的正文是通过 `with_model_only_tool_content()` 挂在瞬态物理请求上的，写入 `RunJournal` 和 Checkpoint 前都会被 `restore_journal_tool_message()` 剥离，仅保留摘要与引用锚点。
