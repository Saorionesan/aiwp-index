# 业务模块 03：Agent 定义、项目、会话、上下文压缩与长期记忆

> [← 上一章：模型管理与运行时](./02-model-providers-and-runtime.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：业务系统中心（V3/V4） →](./04-business-system-center.md)

**真实用户动作开场**：产品经理小赵新建了一个名为“Q4 竞品追踪”的 Project，把 3 份 PDF 传到项目文档架，并选用自己定制的“研究分析助手”Custom Agent 开启新会话；聊了 40 轮后触发上下文压缩，随后在右侧打开“上下文与用量面板”查看本轮 Token 分布，并期望下次开新会话时 Agent 还能记住她的写作偏好——但刚才在数据分析模式下查出的敏感销售明细绝不能写进长期记忆。

---

## 1. 职责与边界

- **解决什么问题**：管理“长期复用的智能体岗位定义（Custom Agents）”“工作集合与文档架（Projects & Trash）”“对话容器生命周期（Threads、分支、手动压缩、活动流、反馈、追问建议、输入润色）”“跨会话个人经验记忆（Memory）”以及“对话级 Token/上下文观测（Conversation Metrics）”。
- **谁使用**：所有已登录员工管理本人私有 Agent、项目、文档、会话与记忆；管理员负责管理全局公共 Skill 与用户账号。
- **依赖哪些模块**：宿主持久化（`threads_meta`、`agents`、`projects`、`project_documents`、`runs`、`auxiliary_model_usage`、`feedback`、`thread_read_*`）、LangGraph Checkpointer、RunManager（线程操作独占锁）、AIWP 模型服务与 `MemoryWritePolicyMiddleware`。
- **哪些工作交给外部系统**：当 `memory.backend` 选用 `mem0`、`openviking` 或 `honcho` 时，向量/图记忆存储由对应外部服务承担；默认 `deermem` 全部运行在本地文件系统 + SQLite FTS5，无外部服务依赖。

---

## 2. 代码地图与首处断点

| 子域 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **Custom Agents** | [`app/gateway/routers/agents.py`](../../../../backend/app/gateway/routers/agents.py)、[`deerflow/persistence/agents/`](../../../../backend/packages/harness/deerflow/persistence/agents/) | `FileAgentStore` / `SqlAgentStore`、`USER.md` 个人画像、`GET/POST/PUT/DELETE /api/agents` |
| **Projects / 文档架 / 回收站** | [`routers/projects.py`](../../../../backend/app/gateway/routers/projects.py)、[`project_documents.py`](../../../../backend/app/gateway/routers/project_documents.py)、[`project_thread_files.py`](../../../../backend/app/gateway/routers/project_thread_files.py)、[`trash.py`](../../../../backend/app/gateway/routers/trash.py)、[`deerflow/projects/`](../../../../backend/packages/harness/deerflow/projects/) | `resolve_project_context()`、`stage_document_bytes()`、`get_project_document_tools()`、`run_trash_retention_sweep()` |
| **Threads 与上下文压缩** | [`routers/threads.py`](../../../../backend/app/gateway/routers/threads.py)、[`thread_activity.py`](../../../../backend/app/gateway/routers/thread_activity.py)、[`feedback.py`](../../../../backend/app/gateway/routers/feedback.py)、[`suggestions.py`](../../../../backend/app/gateway/routers/suggestions.py)、[`input_polish.py`](../../../../backend/app/gateway/routers/input_polish.py)、[`deerflow/runtime/context_compaction.py`](../../../../backend/packages/harness/deerflow/runtime/context_compaction.py) | `compact_thread_context()`、`DeerFlowSummarizationMiddleware`、`RequestCompactionMiddleware` + `ContextCompactionGate` |
| **长期记忆与防泄露** | [`routers/memory.py`](../../../../backend/app/gateway/routers/memory.py)、[`deerflow/agents/memory/`](../../../../backend/packages/harness/deerflow/agents/memory/)、[`deerflow/runtime/memory_policy.py`](../../../../backend/packages/harness/deerflow/runtime/memory_policy.py)、[`deerflow/agents/middlewares/memory_write_policy.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/memory_write_policy.py) | `MemoryManager`、`DeerMem`（`FileMemoryStorage`、`FTS5Retrieval`、`MemoryUpdateQueue`、`updater.py`）、`Mem0Manager`/`OpenVikingManager`/`HonchoManager`/`NoopManager`、`eligible_memory_messages()` |
| **对话指标（AIWP）** | [`app/aiwp/conversation_metrics/{router,schemas}.py`](../../../../backend/app/aiwp/conversation_metrics/)、[`app/gateway/conversation_metrics.py`](../../../../backend/app/gateway/conversation_metrics.py)、[`deerflow/runtime/metrics/`](../../../../backend/packages/harness/deerflow/runtime/metrics/) | `GatewayMetricsReader`、`MetricsStore.read()`、`ContextMetricsMiddleware` |

> **第一处值得打断点的位置**：[`backend/packages/harness/deerflow/agents/lead_agent/agent.py:1025-1155`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L1025-L1155) 与 [`backend/packages/harness/deerflow/runtime/memory_policy.py:1-58`](../../../../backend/packages/harness/deerflow/runtime/memory_policy.py#L1-L58)。  
> **原因**：前者能看到自定义 Agent 的 `config.yaml`/`SOUL.md`、Project 文档架上下文和记忆模式是如何注入一次真实 Run 的；后者能直接看清为何分析/知识/组织 Run 的内容绝对不会污染长期记忆。

---

## 3. 配置与执行

### 3.1 Custom Agent 何时生效与存储切换

- **存储后端**：由 `agent_storage.backend`（`file` 或 `db`，属 `STARTUP_ONLY_FIELDS` 需重启）决定。`file` 模式将 `config.yaml` 与 `SOUL.md` 存在用户目录下；`db` 模式存入宿主 `agents` 表（多进程 PG 环境若仍用 `file` 启动会打印告警）。
- **生效时机**：Custom Agent **不是独立微服务**。Gateway 每次 Run 仍调用统一工厂 `assemble_lead_agent()`，仅把非默认 `assistant_id` 映射为 `agent_name`，并在装配时实时读取该 Agent 的模型、SOUL、Skills 白名单、`allowed_subagents` 与 `knowledge_center_scope`——因此**编辑 Agent 定义后下一次新 Run 立即生效，无需重启**。
- **删除清理**：`DELETE /api/agents/{name}` 会调用 `get_memory_manager().cancel_by_agent()` 取消该 Agent 待刷盘的记忆提取队列。

### 3.2 Project 文档架与回收站

- **与会话 `uploads/` 的区别**：`uploads/` 只属于单条会话；Project 文档架属于项目下所有会话共享的持久参考资料。支持上传、从线程文件晋升（`POST /from-thread`）、附加到指定线程（`POST /{doc_id}/attach-to-thread/{tid}`）以及软删除进回收站（`/api/trash`）。
- **回收站清理**：无常驻守护定时任务，由 Gateway 启动时异步触发一次 `_run_startup_trash_sweep()` 加上用户访问 `/api/trash/documents` 时的惰性触发共同完成按 `projects.trash_retention_days` 清理与磁盘文件对账。

### 3.3 长期记忆（DeerMem v2 架构）与两种写模式

- **存储结构（重要变更）**：默认后端 **DeerMem** 不再把全部事实塞进单个 `memory.json`！
  - `{storage_path}/users/{user_id}/memory.json`：仅保存用户共享摘要、版本号与时间戳。
  - `{storage_path}/users/{user_id}/agents/{agent_name}/facts/{sha256前缀}/{fact_id}.md`：每条事实独立存为带 YAML Frontmatter 的 Markdown 文件（默认 Agent 桶为 `__default__`），原子替换 + 父目录 `fsync`。
  - `{storage_path}/.retrieval`：实例本地 SQLite WAL **FTS5 检索索引**（支持可选 `jieba` 中文分词、`BM25 * time_decay + confidence * 0.2`，以及可选无网络 MMR 多样性重排 `relevance.py`）。多实例部署时不可将 FTS5 WAL 放进跨节点共享目录。
- **模式对比**：
  - `middleware`（常见）：对话结束后由 `MemoryMiddleware.after_agent` 将过滤后的消息投入防抖队列 `MemoryUpdateQueue`，后台线程池以 `call_purpose="background"` 调用 LLM 抽取符合 `(scope=user, durability=durable, authority=descriptive)` 安全门禁的事实。
  - `tool`：向模型开放 `memory_search`/`memory_get`/`memory_add`/`memory_update`/`memory_delete` 5 个工具（`mem0`/`honcho` 后端仍保留被动捕获）。
  - 自定义 Agent 可单独关闭自身记忆，但全局 `memory.enabled: false` 永远优先。

---

## 4. 接口与数据

### 4.1 主要 HTTP 接口

| 模块 | 代表路由 |
| --- | --- |
| **Agents** (`/api`) | `GET/POST /agents`、`GET/PUT/DELETE /agents/{name}`、`POST /agents/import`、`GET /agents/{name}/export`、`GET/PUT /user-profile` |
| **Projects & Trash** | `GET/POST /api/projects`、`PATCH/DELETE /api/projects/{id}`、`POST /archive` / `/restore`、`GET/POST /api/projects/{id}/documents`、`POST /from-thread`、`POST /{doc_id}/attach-to-thread/{tid}`、`GET /api/projects/{id}/thread-files`、`GET/POST /api/trash/documents/*` |
| **Threads & Aux** | `POST /api/threads`、`POST /search`、`GET/POST /{tid}/state`、`POST /{tid}/compact`、`POST /{tid}/branches`、`GET/PUT/DELETE /{tid}/goal`、`GET /api/thread-activity`、`PUT/GET/DELETE /api/threads/{tid}/runs/{rid}/feedback`、`POST /api/threads/{tid}/suggestions`、`POST /api/input-polish` |
| **Memory** (`/api`) | `GET/DELETE /memory`、`POST /memory/reload`、`POST /memory/facts`、`PATCH/DELETE /memory/facts/{id}`、`GET /memory/export`、`POST /memory/import`、`GET /memory/config`、`GET /memory/status`（均支持 `?agent_name=`） |
| **AIWP Conversation Metrics** (`/api/aiwp/v1/threads/{tid}`) | `GET /metrics`、`GET /turn-metrics`、`GET /turns/{turn_id}/metrics`、`GET /turns/{turn_id}/metric-attempts` |

### 4.2 数据归属与事务边界

- **宿主 SQL 表**：`agents`、`projects`、`project_documents`、`threads_meta`（只存标题、归属、`project_id`、`incarnation`、状态，**不存聊天正文**）、`thread_read_markers`、`thread_read_versions`、`feedback`、`runs`、`run_change_clock`、`auxiliary_model_usage`。
- **手动压缩并发锁**：`POST /api/threads/{id}/compact` 通过 `reserve_checkpoint_write()` 占用 `ThreadOperationKind.checkpoint_write` 独占锁，与同线程 Run 互斥；写回新 Checkpoint 时仅更新 `messages` 和 `summary_text` 频道版本。
- **Conversation Metrics 零双写**：[`GatewayMetricsReader`](../../../../backend/app/gateway/conversation_metrics.py#L129-L169) 在 PG `REPEATABLE READ` 事务中只读宿主 `threads_meta`、`runs`、`auxiliary_model_usage`，使用 `(metrics_revision << 64) + max(change_seq)` 校验分页游标（数据漂移返回 `409 metrics_cursor_expired`）。

---

## 5. 逐步跟读（成功路径 + 拒绝/保护分支）

### 5.1 核心成功路径：自动请求级上下文压缩 + 记忆刷盘 + TaskContinuity 归档

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | LangGraph 模型调用链 | [`ContextCompactionGate.awrap_model_call`](../../../../backend/packages/harness/deerflow/agents/middlewares/request_compaction_middleware.py)（索引 #45） | 在所有 `MODEL_PHYSICAL` 业务上下文/知识证据注入完成后，计算最终载荷的校准 Token 估算 `request_context_snapshot()`；发现超过 `summarization.trigger` 阈值，抛出内部控制异常 `_CompactionRequired(GraphBubbleUp)` | 协程内控制流 |
| 2 | 洋葱外层 | [`RequestCompactionMiddleware.awrap_model_call`](../../../../backend/packages/harness/deerflow/agents/middlewares/request_compaction_middleware.py)（索引 #0） | 捕获 `_CompactionRequired`，调用 `DeerFlowSummarizationMiddleware.acompact_state(force=True)` | 异步协程 |
| 3 | `DeerFlowSummarizationMiddleware` | [`memory/summarization_hook.py::memory_flush_hook`](../../../../backend/packages/harness/deerflow/agents/memory/summarization_hook.py#L13) + `task_continuity.archive.acapture` | 先把即将被压缩的旧消息经 `eligible_memory_messages()` 过滤并脱敏后紧急刷入记忆队列（`bypass_watermark=True`）；若开启 `task_continuity` 则归档进线程 FTS5 SQLite | 协程 + 线程 I/O |
| 4 | `DeerFlowSummarizationMiddleware` | `create_chat_model(..., call_purpose="background")` | 生成新摘要文本 `summary_text`，保留近期消息与 `RemoveMessage` 清单 | 异步网络（LLM） |
| 5 | `RequestCompactionMiddleware` | 重跑内层链并返回 `ExtendedModelResponse(command=Command(update=...))` | 用精简后消息重新走完 #1–#46 物理模型调用，并将 `summary_text`、`memory_protected_summary`、`task_history` 与旧消息删除指令一次原子提交到 Checkpoint | 异步协程 + Checkpoint 写 |

### 5.2 源码可证保护分支：受保护分析/知识 Run 严禁泄漏到长期记忆

- 当一次 Run 命中 Data Agent（`analysis_enabled=True`）、Knowledge Center（WeKnora v2）或智能组织任务时，其 `RunAdmissionPolicy.prepare()` 返回 `RunPolicy(memory_write_allowed=False)`（如 [`data_agent/admission.py:176`](../../../../backend/app/aiwp/data_agent/admission.py#L176)）。
- 后台任务启动时执行 `set_memory_policy(False)`（[`memory_policy.py`](../../../../backend/packages/harness/deerflow/runtime/memory_policy.py)）：
  1. `DataToolsMiddleware._view()` 隐藏 `memory_add`/`memory_update`/`memory_delete` 工具；即便模型尝试调用也会在工具内被 `memory_writes_allowed()` 拒绝。
  2. `MemoryWritePolicyMiddleware` 将本轮全部消息 ID 登记进服务器专有字段 `state["memory_protected_message_ids"]`（客户端无法通过 `update_state` 擦除）。
  3. 后续即使同一会话切回普通聊天或触发上下文压缩，`eligible_memory_messages()` 仍剥离所有受保护消息及其派生回复，并标记 `memory_protected_summary=True`，**只允许后续全新的独立用户输入参与记忆提取**。

---

## 6. 与 Agent 的关系

- **静态 vs 动态上下文分层**：Custom Agent 的 `SOUL.md` 写入静态 System Prompt；当前日期与检索召回的 `<memory>` 由 `DynamicContextMiddleware` 注入（保留 System Prompt 前缀缓存命中率）；`summary_text`、`goal`、`task_notes`、`skill_context` 由 `DurableContextMiddleware` 打包进隐藏 `<durable_context_data>`；Project 文档架由 `resolve_project_context` 固定到运行上下文并自动附加 `list_project_documents` / `read_project_document` 工具。
- **记忆快照冻结边界**：单次会话运行期间的记忆注入在首轮之后保持稳定；如修改了记忆条目，需新建会话才会读取更新后的记忆（`backend/AGENTS.md:126`）。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_memory_updater.py`](../../../../backend/tests/test_memory_updater.py)、`tests/test_memory_write_policy.py`、`tests/test_summarization_middleware.py`、`tests/test_projects_*.py`、`tests/test_conversation_metrics*.py`。
- **应观察变量**：`state["summary_text"]`、`state["memory_protected_message_ids"]`、`state["memory_protected_summary"]`、`journal.metrics_context`、`project_context`。
- **常见错误与改动同步项**：
  - 修改 `DeerMem` 存储或检索逻辑时，核对多进程 FTS5 索引路径警告及 `shutdown_flush()` 是否能在 K8s `terminationGracePeriodSeconds` 内排空。
  - 修改 `conversation_metrics/schemas.py` 必须同步跑 `PYTHONPATH=. uv run --no-sync python scripts/generate_conversation_metrics_contract.py --check` 防止契约漂移。
- **一句话总结**：本项目将“线程工作上下文（`messages` + `summary_text`）”“项目共享文档架”“跨会话个人记忆（DeerMem Markdown+FTS5）”和“只读用量指标（`MetricsStore`）”彻底分桶存储，并用 `MemoryWritePolicyMiddleware` 守住企业敏感分析不外泄的底线。
- **源码自测小问题**：为什么 `ContextCompactionGate` 要放在 `Placement.MODEL_PHYSICAL` 之后（索引 #45），而 `RequestCompactionMiddleware` 却要放在最外层（索引 #0）？  
  - **参考答案**：因为 Data Agent 业务上下文、知识中心证据、ViewImage 等都是在 `MODEL_PHYSICAL` 层才注入到物理请求里的；只有把长度检测放在 #45，才能按**真实即将发给厂商的最终载荷**判断是否超窗；而捕获 `_CompactionRequired` 压缩完旧消息后，必须回到 #0 重新跑完 #1–#44 的清洗/注入层，才能把压缩后的新上下文正确重建出来。
