# 业务模块 02：模型管理中心与 AIWP 供应商运行时

> [← 上一章：认证与隔离](./01-auth-users-and-isolation.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：Agent、项目、会话与记忆 →](./03-agents-projects-threads-and-memory.md)

**真实用户动作开场**：研发同学小陈在“模型设置”里添加了自己的个人阿里云百炼 API Key（BYOK 连接），系统自动发现模型并默认启用最推荐的 10 个对话模型、2 个向量模型和 1 个重排模型；随后他在一次带截图的聊天中选中其中一个视觉模型发送消息。后端既要保证他的个人 Key 加密绑定且他人不可见，又要在并发高峰时排队限流、把截图生成临时签名下载链接发给模型（若模型报错则自动回退 Base64），并在每一次物理 HTTP 请求发出前实时复核账号和 Key 未被撤销。

---

## 1. 职责与边界

- **解决什么问题**：把原先只支持运维手写 `config.yaml` 的静态模型列表，升级为支持 **15 家供应商目录（10 家标准 API + 5 家个人订阅套餐）、个人 BYOK + 管理员共享 + YAML 三层叠加、Fernet 绑定加密、异步能力实测、Memory/Redis 限流与 429 冷却、签名图片 URL + Base64 自动回退、Embedding/Rerank 统一出站客户端** 的完整模型中台。
- **谁使用**：普通员工（管理自己的 `private` 连接、配置线程模型与思考强度）、管理员（管理 `shared` 共享连接、查看含明文 Key 的连接详情）、以及所有需要调用 LLM/Embedding/Rerank 的内部业务域（主聊、子 Agent、语义引擎编译与检索、智能组织、辅助标题/润色/建议）。
- **依赖哪些模块**：Harness [`deerflow/models/factory.py`](../../../../backend/packages/harness/deerflow/models/factory.py)（通过 `HostModelRuntime` 协议解耦）、Gateway `routers/models.py` / `model_images.py` / `services.py`、AIWP 独立 PostgreSQL/SQLite 迁移链（`aiwp_0001`、`0002`、`0018`）、可选 Redis（多实例限流）。
- **哪些工作交给外部系统**：实际推理、Embedding 向量化与 Rerank 重排由上游厂商 API 执行；主密钥由运维环境变量（`AIWP_MODEL_MASTER_KEY`）或外部 KMS 注入，绝不自生成或落盘。

---

## 2. 代码地图与首处断点

| 职责 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **扩展入口与配置** | [`app/aiwp/extension.py`](../../../../backend/app/aiwp/extension.py)、[`config.py`](../../../../backend/app/aiwp/config.py) | `install()`、`AiwpConfig`、`ModelAdmissionConfig`、`ModelAutoEnableConfig` |
| **供应商目录与契约** | [`providers.py`](../../../../backend/app/aiwp/providers.py)、[`provider_policy.py`](../../../../backend/app/aiwp/provider_policy.py)、[`context_window_catalog.py`](../../../../backend/app/aiwp/context_window_catalog.py)、[`qiniu_model_catalog.py`](../../../../backend/app/aiwp/qiniu_model_catalog.py)、[`volcengine_plan_catalog.py`](../../../../backend/app/aiwp/volcengine_plan_catalog.py)、[`auto_enable.py`](../../../../backend/app/aiwp/auto_enable.py) | 15 项供应商目录、`ModelInvocationContext`、`require_invocation()`、`select_auto_enable_model_ids()` |
| **数据访问与加密** | [`persistence/models.py`](../../../../backend/app/aiwp/persistence/models.py)、[`repository.py`](../../../../backend/app/aiwp/repository.py)、[`secrets.py`](../../../../backend/app/aiwp/secrets.py)、[`bound_secrets.py`](../../../../backend/app/aiwp/bound_secrets.py) | 7 张核心表、`ModelRepository`（PG 事务锁 `714150002`）、`BoundSecretCipher`、`fingerprint()` |
| **发现与能力探针** | [`validation.py`](../../../../backend/app/aiwp/validation.py)、[`service.py`](../../../../backend/app/aiwp/service.py) | `ValidationService`、`ModelProviderService`（4 并发探测 Worker、120s 租约） |
| **运行时与出站传输** | [`runtime.py`](../../../../backend/app/aiwp/runtime.py)、[`network.py`](../../../../backend/app/aiwp/network.py)、[`chat_adapter.py`](../../../../backend/app/aiwp/chat_adapter.py)、[`gateway.py`](../../../../backend/app/aiwp/gateway.py)、[`model_selection.py`](../../../../backend/app/aiwp/model_selection.py) | `RuntimeView`、`ManagedChatModel`、`CredentialTransport`、`CompatibleChatModel`、`prepare_run_model()`、`resolve_selection()` |
| **限流、图片、向量与重排** | [`request_admission.py`](../../../../backend/app/aiwp/request_admission.py)、[`image_input.py`](../../../../backend/app/aiwp/image_input.py)、[`image_config.py`](../../../../backend/app/aiwp/image_config.py)、[`embedding_client.py`](../../../../backend/app/aiwp/embedding_client.py)、[`rerank_client.py`](../../../../backend/app/aiwp/rerank_client.py) | `ModelAdmissionController`（Memory/Redis Lua）、`ImageInputService`、`embed_texts()`、`rerank_documents()` |
| **HTTP 路由** | [`app/aiwp/router.py`](../../../../backend/app/aiwp/router.py)、[`thread_settings.py`](../../../../backend/app/aiwp/thread_settings.py)、宿主 [`routers/models.py`](../../../../backend/app/gateway/routers/models.py)、[`routers/model_images.py`](../../../../backend/app/gateway/routers/model_images.py)、[`routers/managed_models.py`](../../../../backend/app/gateway/routers/managed_models.py) | `/api/aiwp/v1/*`、`/api/threads/{tid}/model-settings`、`/api/models`、`/api/aiwp/model-images` |

> **第一处值得打断点的位置**：[`backend/app/aiwp/gateway.py::prepare_run_model`](../../../../backend/app/aiwp/gateway.py#L169) 与 [`backend/app/aiwp/network.py::CredentialTransport.handle_request`](../../../../backend/app/aiwp/network.py#L81)。  
> **原因**：前者决定本次 Run 选中了哪个逻辑模型、叠出了哪份用户专属 `AppConfig` 视图、签发了怎样的 `ModelInvocationContext`；后者则是**每一次物理模型 HTTP 请求发往公网前的最后一道闸门**（SSRF 校验 + 实时重鉴权 + 解密 Key + DNS 固定）。

---

## 3. 配置与执行

### 3.1 15 家供应商目录与两类使用策略

[`providers.py`](../../../../backend/app/aiwp/providers.py#L20-L147) 将供应商严格分为两类，策略差异直接写死在运行时门禁中：

1. **10 家标准 API 供应商（`usage_policy="standard"`，支持 `private` 与 `shared`）**：`deepseek`、`openai`、`zhipu_glm`、`siliconflow`、`aliyun_bailian`、`kimi`、`minimax`、`volcengine_ark`、`qiniu`、`openai_chat_completions`（自定义兼容端点）。支持对话、Embedding（如百炼 `qwen3.7-text-embedding` 每批上限 20 条）与 Rerank；管理员可跨用户管理与调用。
2. **5 家个人订阅套餐（`usage_policy="personal_interactive"`，仅限 `private` 且端点锁死官方 URL）**：`minimax_m_plan`、`opencode_go`（自动附带 `User-Agent: IntegerAI/<ver>` 与无密钥哈希 `x-opencode-session`）、`volcengine_coding_plan`、`volcengine_agent_plan`、`commandcode`（仅发现支持 `/chat/completions` 的型号）。
   - **铁律**：个人套餐必须由**连接所有者本人**在真实 Web `session` 的交互线程/诊断作业/语义编译中发起，**禁止管理员代用、禁止定时任务/后台标题/记忆提取/智能组织岗位使用**（`require_invocation()` 在 [`provider_policy.py:39-52`](../../../../backend/app/aiwp/provider_policy.py#L39-L52) 强校验）。

### 3.2 三层模型目录叠加与选择优先级

当启用 AIWP 模型扩展时，`RuntimeView.project(base)`（[`runtime.py:125-149`](../../../../backend/app/aiwp/runtime.py#L125-L149)）会**剥离旧加密文件 `ManagedModelStore` 条目**，保留运维只读 YAML 模型（但禁止 YAML 占用保留前缀 `aiwp_*`），再叠加当前用户可见的已启用 AIWP 对话模型（`model_ref = aiwp_<32hex>`）。

一次 Run 的模型解析优先级（[`model_selection.py`](../../../../backend/app/aiwp/model_selection.py#L12-L71) & [`gateway.py:169-270`](../../../../backend/app/aiwp/gateway.py#L169-L270)）：
1. 请求显式传入 `context.model_name`（拒绝失败时**绝不静默回退**到其他模型）。
2. 线程持久设置 `aiwp_thread_model_settings.model_ref`（`GET/PUT /api/threads/{tid}/model-settings`）。
3. 自定义 Agent 配置的默认模型。
4. `user_preferences["last_used_model_name"]`（仅由成功准入的 Run 写入）。
5. 平台默认模型（定时任务隐式回退时通过 `shared_standard_fallback()` 自动避开个人套餐）。

### 3.3 凭据绑定加密与变更失效

- `BoundSecretCipher`（[`bound_secrets.py`](../../../../backend/app/aiwp/bound_secrets.py)）只从环境变量 `AIWP_MODEL_MASTER_KEY`（及轮换用的 `previous_master_key_envs`）加载 Fernet 密钥，且在配置校验阶段强制通过 `deerflow.sandbox.env_policy.is_blocked_env_name` 确保该变量名被沙箱屏蔽。
- 密文内部绑定 `{connection_id, owner_id, owner_scope, base_url, discovery_url, purpose: "model_api", version: credential_version}`。**一旦修改连接的 `base_url` 或 `discovery_url`，`patch_connection()` 立即撤销旧密钥、清空 `discovery_metadata` 并把实测状态标为 `stale`**，杜绝把旧 API Key 转发给新地址的 SSRF 泄密风险。
- 能力实测与指纹：每次探测计算 SHA-256 `fingerprint`（包含目标 URL、协议、凭证版本、合同与参数）；参数/契约变化即标 `stale`（仅官方目录补齐原先未知的 `context_window` 时例外，保持已完成对话实测有效）。

---

## 4. 接口与数据

### 4.1 HTTP 接口清单

- **AIWP 模型管理（`/api/aiwp/v1`，[`app/aiwp/router.py`](../../../../backend/app/aiwp/router.py)）**：
  - `GET /providers`（15 家供应商目录）
  - `GET/POST /connections`、`GET/PATCH/DELETE /connections/{id}`
  - `POST /connections/{id}/verify`、`POST /connections/{id}/discover`、`POST /connections/{id}/capability-tests`（202 异步探测作业）
  - `GET /validation-jobs/{job_id}`、`POST /validation-jobs/{job_id}/cancel`
  - `POST /connections/{id}/credentials/replace`、`POST /connections/{id}/credentials/reveal`（仅 admin，`Cache-Control: no-store`）、`POST /connections/{id}/revoke`
  - `POST /models`（手工加模型）、`GET /models/embedding?scope=shared|visible`、`PATCH /models/{profile_id}`、`POST /models/{profile_id}/revoke`
- **线程模型设置（[`app/aiwp/thread_settings.py`](../../../../backend/app/aiwp/thread_settings.py)）**：`GET/PUT /api/threads/{thread_id}/model-settings`（校验 `expected_revision` CAS 与 `X-Expected-User-Id`）。
- **宿主可见目录与签名图片下载**：`GET /api/models`、`GET /api/models/{model_name}`（[`routers/models.py`](../../../../backend/app/gateway/routers/models.py)）；`GET/HEAD /api/aiwp/model-images?id=...&expires=...&signature=...`（[`routers/model_images.py`](../../../../backend/app/gateway/routers/model_images.py)，公开路径免 Cookie，靠 HMAC 签名 + 实时重鉴权保护）。

### 4.2 核心数据表（`aiwp_0001`、`0002`、`0018`，无物理外键）

| 表名 | ORM 类 | 关键列与并发控制 |
| --- | --- | --- |
| `aiwp_provider_connections` | `ConnectionRow` | `id`, `owner_id`, `owner_scope` (`private`/`shared`), `provider_code`, `base_url`, `discovery_url`, `secret_ref`, `credential_version`, `state`, `revision` (乐观锁), `verification_state`, `UQ(owner_id, idempotency_key)` |
| `aiwp_model_secrets` | `SecretRow` | `id`, `connection_id`, `owner_id`, `base_url`, `key_id`, `version`, `payload` (Fernet 密文), `revoked` |
| `aiwp_model_profiles` | `ProfileRow` | `id`, `model_ref` (`aiwp_<32hex>` 唯一), `connection_id`, `model_id`, `model_type` (`chat`/`embedding`/`rerank`, `0018`), `embedding_dimension` (`0018`), `state`, `revision`, `capabilities`, `default_parameters`, `discovery_metadata` (`0002`) |
| `aiwp_model_validation_jobs` | `ValidationJobRow` | `id`, `connection_id`, `requester_id`, `model_ids`, `fingerprints`, `results`, `state`, `lease_owner`, `lease_until`, `UQ(connection_id, idempotency_key)` |
| `aiwp_legacy_model_aliases` | `LegacyAliasRow` | `alias` (PK) → `model_ref` |
| `aiwp_thread_model_settings` | `ThreadSettingsRow` | `thread_id` (PK), `owner_id`, `model_ref`, `mode` (`auto`/`collaborative`), `thinking_enabled`, `reasoning_effort`, `revision` |
| `aiwp_run_model_snapshots` | `RunSnapshotRow` | `run_id` (PK), `owner_id`, `profiles`, `trace_id` |

- **事务与锁协议**：所有写操作走短事务并受 PostgreSQL 事务级咨询锁 `pg_advisory_xact_lock(714150002)`（SQLite 为 `BEGIN IMMEDIATE`）串行化；**全部网络探测与推理 HTTP 请求均在事务外执行**。

---

## 5. 逐步跟读（成功路径 + 拒绝/回退分支）

### 5.1 核心成功路径：携带图片的 Run 调用 BYOK 视觉模型

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | `start_run()` | [`app/aiwp/gateway.py::prepare_run_model`](../../../../backend/app/aiwp/gateway.py#L169) | 校验归属、解析逻辑模型 `aiwp_...`、构造 `ModelInvocationContext` 与每 Run 独立 `AppConfig`（挂 `_host_model_runtime = RuntimeView`） | 异步协程（短 DB 读） |
| 2 | `assemble_lead_agent()` | [`deerflow/models/factory.py::create_chat_model`](../../../../backend/packages/harness/deerflow/models/factory.py#L480) → `RuntimeView.create_model()` | `handles("aiwp_...")` 为 True，返回 `ManagedChatModel`（`max_retries=0`，绑定 `ModelAdmissionController.limiter()`） | 装配线程池 |
| 3 | `ManagedChatModel._agenerate/_astream` | [`app/aiwp/image_input.py::ImageInputService`](../../../../backend/app/aiwp/image_input.py#L120) | 经 `await_drained(asyncio.to_thread(...))` 转到工作线程；若目标在标准 URL 白名单且配了 `public_base_url`，缩放/剥离 EXIF 后写入 `aiwp-model-images/{id}.image` 并签发 10 分钟 HMAC URL | 线程池 + 磁盘 I/O |
| 4 | `ManagedChatModel` | [`app/aiwp/request_admission.py`](../../../../backend/app/aiwp/request_admission.py#L58-L177) | `rate_limiter.acquire()`：单机用内存 FIFO 令牌桶，多实例用 Redis 服务端 `TIME` 驱动的原子 Lua 脚本排队并检查 429 冷却期 | 同步阻塞等待 / Redis Lua |
| 5 | `httpx` 客户端 | [`app/aiwp/network.py::CredentialTransport.handle_request`](../../../../backend/app/aiwp/network.py#L81) | 校验 URL 精确匹配与 DNS 公网安全策略 → **实时调用 `authorize()` + `current_key()` 复查账号与 Key 未撤销并解密** → 注入 `Authorization: Bearer` → 固定 IP 与 `sni_hostname` 发出请求（禁 3xx 重定向） | 同步网络请求 |
| 6 | 上游模型厂商回调 | [`routers/model_images.py`](../../../../backend/app/gateway/routers/model_images.py) | 模型服务 `GET /api/aiwp/model-images?id=...&expires=...&signature=...` → 核验 HMAC/SHA-256 + **复查原用户与连接实时权限** → 流式返回图片（`ImageDownloadLogFilter` 擦除日志中的签名查询串） | 独立 HTTP 请求 |
| 7 | `ManagedChatModel` | `unwrap_error()` / 响应归因 | 附带 `model_ref`/`connection_id`/`profile_revision` 元数据返回 LangGraph，并回写 `aiwp_run_model_snapshots` 与 `user_preferences.last_used_model_name` | 返回主协程 |

### 5.2 源码可证拒绝 / 回退分支

1. **分支 A：图片 URL 下载失败 → 自动回退 Base64**（[`runtime.py:295-322,392-472`](../../../../backend/app/aiwp/runtime.py#L295-L322)）  
   当厂商返回 `400/422` 且错误匹配 `image_url_error()`（如 `invalid_image_url`/`image_download_failed`），或流式短答复（缓冲 <= 128 KiB 且尚未提交给下游/未含 tool_calls）命中图片无法访问的拒答正则时，`ManagedChatModel` **最多追加一次 Base64 内联重试**（重新申请一次限流配额、沿用同一模型和鉴权边界，并合并首次 Token 用量）；一旦流已提交或遇超时/429/401，绝不误判为图片失败而重放。
2. **分支 B：定时任务试图使用个人订阅套餐（如 `volcengine_coding_plan`）→ 拒绝启动**  
   - 在 `prepare_run_model()` / `require_invocation()` 中发现 `usage_policy == "personal_interactive"` 且 `origin.kind == "schedule"`（非真实 Web `session`），直接抛 `ModelAccessError("provider_interactive_required", retryable=False)`，外层 `LLMErrorHandlingMiddleware` 识别 `retryable=False` 立即终止，绝不自动切换成其他模型。
3. **分支 C：上游返回 429 限流 → 全集群冷却**  
   `ManagedChatModel` 调用 `admission.on_error()` 解析归一化 `retry_after_ms`（默认 60s）并更新 Memory/Redis 组冷却时间 `_COOLDOWN` Lua 脚本，阻止同组请求继续雪崩冲击上游。

---

## 6. 与 Agent 的关系

- **零反向耦合**：Harness 通过 `AppConfig._host_model_runtime`（`PrivateAttr`，不参与序列化）调用 `RuntimeView`，主 Agent、子 Agent（经 `before_delegation()` 复核）、语义编译（`ModelInvocationContext(purpose="semantic_compile")`）、经验提炼（仅限共享标准模型）、标题/记忆（`call_purpose="background"`）全部走同一套模型与凭据安全边界。
- **Embedding 与 Rerank**：语义引擎通过 `ModelProviderService.embed_texts()`（[`embedding_client.py`](../../../../backend/app/aiwp/embedding_client.py)）和 `rerank_documents()`（[`rerank_client.py`](../../../../backend/app/aiwp/rerank_client.py)）复用同一套 `CredentialTransport`、`ModelAdmissionController` 与实时授权校验，并自动关闭外部 Tracing。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_aiwp_model_runtime.py`](../../../../backend/tests/test_aiwp_model_runtime.py)、[`test_aiwp_model_network.py`](../../../../backend/tests/test_aiwp_model_network.py)、[`test_aiwp_subscription_runtime.py`](../../../../backend/tests/test_aiwp_subscription_runtime.py)、[`test_aiwp_request_admission_redis.py`](../../../../backend/tests/test_aiwp_request_admission_redis.py)、[`test_aiwp_image_runtime.py`](../../../../backend/tests/test_aiwp_image_runtime.py)、[`test_aiwp_model_embedding.py`](../../../../backend/tests/test_aiwp_model_embedding.py)。
- **应观察变量**：`snapshot.model_ref`、`snapshot.usage_policy`、`ModelInvocationContext`、`fingerprint`、`retry_after_ms`。
- **改动同步项**：新增供应商或修改模型思考/容量目录时，须核对 `providers.py`（注意维护 `DIRECTORY_VERSION` 与 `evidence_version` 分离，避免无关实测失效）、`context_window_catalog.py`、`qiniu_model_catalog.py`/`volcengine_plan_catalog.py` 与 `backend/docs/model-providers-api.md`。
- **一句话总结**：AIWP 模型运行时用 `HostModelRuntime` 协议无缝接管 Harness 模型工厂，在 `CredentialTransport` 处实现了每请求 DNS 固定、实时复鉴权、分布式限流与签名图片回退的统一出站防线。
- **源码自测小问题**：如果管理员在 `config.yaml` 中为某个模型同时配置了 `model_contracts` 里的 `context_window`，而厂商的 `/models` 发现接口也返回了一个不同的 `context_window`，最终会以哪个为准？请指出代码位置。  
  - **参考答案**：以**运维配置的 `model_contracts` 优先**。在 [`backend/app/aiwp/providers.py::model_contract()`](../../../../backend/app/aiwp/providers.py#L407-L427) 中明确按 `operator AiwpConfig.model_contracts > 实时 discovery_metadata.context_window > 预置官方精确目录 (_catalog_model_contract / catalog_context_window) > unknown` 的优先级解析。
