# 业务模块 10：可观测性、运维部署、排障速查与新人实战指南

> [← 上一章：多智能体、智能组织与后台运行时](./09-subagents-org-and-background-runtimes.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [实战案例一：流式聊天与断点跟读 →](../walkthroughs/01-chat-and-breakpoint-debugging.md)

**真实用户动作开场**：线上同事反馈“我刚才问了工单进度，模型一直转圈然后断了，而且刷新后发现工具列表里根本看不到我新配的接口”。接手值班的你需要在 5 分钟内，用浏览器响应头里的 `X-Trace-Id` 和会话 `thread_id`/`run_id`，串联起 Nginx 日志、Gateway 日志、`runs`/`run_events` 表、业务审计表和外部追踪，快速定位根因。

---

## 1. 职责与边界

- **解决什么问题**：把分散在 HTTP 入口、后台协程、模型调用、工具执行、沙箱与外部业务系统中的证据串成可关联的排障链路；同时沉淀本地启动最短路径、全部持久化桶的重启存活边界、高频故障排查矩阵，以及新同事接手开发与新增只读接口/工具的标准操作手册。
- **谁使用**：后端研发、值班 SRE、刚入职准备做第一个需求的新同事。
- **关联组件**：[`TraceMiddleware`](../../../../backend/app/gateway/trace_middleware.py)、[`deerflow/logging_config.py`](../../../../backend/packages/harness/deerflow/logging_config.py)、[`deerflow/tracing/`](../../../../backend/packages/harness/deerflow/tracing/)（LangSmith / Langfuse v4 / Monocle）、[`RunJournal`](../../../../backend/packages/harness/deerflow/runtime/journal.py) / [`RunEventStore`](../../../../backend/packages/harness/deerflow/runtime/events/store/)、[`routers/console.py`](../../../../backend/app/gateway/routers/console.py)、[`app/aiwp/conversation_metrics/`](../../../../backend/app/aiwp/conversation_metrics/)、[`app/gateway/health.py`](../../../../backend/app/gateway/health.py) 以及根目录启动/部署脚本。

---

## 2. 一次请求如何串联全链路证据（Trace、日志、审计与用量）

```mermaid
flowchart LR
    Req["HTTP 请求"] -->|TraceMiddleware 绑定| TID["X-Trace-Id<br/>(写入响应头与 ContextVar)"]
    TID --> Log["Gateway 结构化日志<br/>(UrlRedactionFilter + ImageDownloadLogFilter 脱敏)"]
    TID --> Run["RunRecord / runs 表<br/>(metadata.deerflow_trace_id + status + stop_reason)"]
    Run --> Ev["RunJournal -> RunEventStore<br/>(消息/工具/中间件/run.delivery 事件)"]
    Run --> Met["MetricsStore -> /api/console &<br/>/api/aiwp/v1/threads/{tid}/metrics"]
    Run --> Biz["AIWP 业务审计表<br/>aiwp_business_audit / aiwp_kb_audit /<br/>aiwp_browser_audit_logs / aiwp_org_task_events"]
    Run -.受 external_tracing_allowed 门控.-> ExtTrace["可选外部追踪<br/>LangSmith / Langfuse v4 / Monocle"]
```

### 哪些证据实时可见，哪些会持久化

| 证据类别 | 实时可见渠道 | 是否持久化及保存位置 | 关键脱敏 / 屏蔽边界 |
| --- | --- | --- | --- |
| **请求链路号** | 响应头 `X-Trace-Id`（`CORS_EXPOSED_HEADERS` 暴露给跨域前端） | 随 Run 存入 `runs` 元数据及 AIWP 业务/知识/浏览器审计表 `trace_id` | 即使发生未捕获 500，`TraceMiddleware` 也先写 `X-Trace-Id` 再抛错 |
| **SSE 流事件** | `POST /runs/stream`、`GET /runs/{rid}/join` | 仅在 `StreamBridge` 短期缓冲（Memory 或 Redis Stream），Run 结束延迟清理 | 超出缓冲窗返回 `event: gap`，需回退查持久状态 |
| **运行事件与交付回执** | `GET /api/threads/{tid}/runs/{rid}/events` 与 `/delivery` | 取决于 `run_events.backend`（`memory` 重启丢失、`jsonl` 落盘、`db` 写 `run_events` 表） | 知识中心临时物理正文在写入前被 `restore_journal_tool_message()` 剥离 |
| **模型用量与上下文** | `GET /api/console/*`、`GET /api/aiwp/v1/threads/{tid}/metrics*` | 持久化于宿主 `runs.metrics_snapshot`、`token_usage_by_model`、`auxiliary_model_usage` | `aiwp_*` 私有连接不套用 YAML 价格表，费用显示 `null` |
| **外部 LLM Trace** | LangSmith / Langfuse / Monocle 控制台 | 外部平台或本地 `.monocle/` | Data Agent 分析、WeKnora 知识中心、智能组织、语义编译与 Embedding/Rerank 全部自动触发 `suppress_external_tracing(True)` 关闭外部上报；Nginx 与 Uvicorn 过滤器擦除 `/api/aiwp/model-images` 与 OAuth 回调查询串 |

---

## 3. 本地启动最短路径（区分文档命令与本次核对边界）

> **重要声明**：以下为依据 [`Makefile`](../../../../Makefile)、[`backend/Makefile`](../../../../backend/Makefile) 与 [`backend/AGENTS.md`](../../../../backend/AGENTS.md) 核对的**真实项目命令**；本次文档任务严守只读约束，**未执行安装、建库、迁移或启动服务**。

### 3.1 仅启动后端调试（最短 4 步，省略前端、Nginx、Redis、Provisioner、WeKnora）

1. **工作目录**：先在仓库根目录准备配置，再到 `backend/` 启动：
   ```bash
   # 在仓库根目录：复制示例配置（config.yaml / extensions_config.json 均已 gitignore）
   make config
   # 编辑根目录 config.yaml：至少填 1 个可用 models[] 配置与对应环境变量（.env）
   # （纯学习主聊时可先保持 database.backend: sqlite、sandbox LocalSandboxProvider，
   #  且省略 Redis、Provisioner、PostgreSQL 与 AIWP 业务子模块）
   ```
2. **安装后端依赖**（在 `backend/` 目录）：
   ```bash
   cd backend && make install
   ```
3. **启动 Gateway（端口 8001）**：
   ```bash
   cd backend && make dev
   ```
   - **切勿用裸 `uvicorn --reload` 替代 `make dev`**：`make dev` 会自动排除 `AIWP_HOME`（默认 `backend/.deer-flow`）和 `backend/sandbox`，避免 Agent 写代码时让服务器无限重启。
4. **预期看到与失败首查**：
   - 终端打印 `Configuration loaded successfully` → `LangGraph runtime initialised` → 若首次无管理员则打印 `First boot detected — no admin account exists. Visit /setup ...`。
   - 访问 `http://localhost:8001/health` 应返回 `{"status":"healthy","service":"deer-flow-gateway"}`；访问 `/health/ready` 返回 `200 ready`；访问 `/docs` 查看交互 OpenAPI 文档。
   - **启动即失败优先查**：① 根 `config.yaml` 是否存在且 YAML/环境变量 `$VAR` 已设；② 若开启了多进程或 `deployment.multi_instance`，检查 7 项启动门禁（[core/03 §2.1](../core/03-gateway-lifecycle-and-http-pipeline.md)）；③ 若配置了 AIWP 扩展且开 `auto_migrate: true`，检查 PostgreSQL 连接及 `AIWP_MODEL_MASTER_KEY` 环境变量。

### 3.2 启动完整前后端（含 Nginx 统一入口 `2026`）

在仓库根目录依次执行 `make config` → `make install` → `make dev`，浏览器打开 `http://localhost:2026`；日志位于根目录 `logs/gateway.log` 与 `logs/frontend.log`。若要体验 AIWP 业务中心/知识中心/语义引擎/智能组织/Browser Governance，须切换 `database.backend: postgres`（语义引擎需安装 `pgvector`）、在 `config.yaml -> plugins:` 启用 `app.aiwp.extension:install`（`table_prefix: aiwp_`）、配置主密钥并执行 AIWP 迁移 `uv run --no-sync --project backend python -m app.aiwp.persistence.cli --config config.yaml upgrade head`。

---

## 4. 六类状态与数据存储全景对比（重启 / 切进程后谁还在？）

| 存储类别 | 底层载体 | 保存内容 | 重启后是否保留 | 切换 Gateway 进程后是否共享 |
| --- | --- | --- | --- | --- |
| **业务与运行表（宿主 + AIWP）** | SQLite (`deerflow.db`) 或 PostgreSQL | 用户、线程元数据、Run 状态/用量、定时任务（29 张宿主表）+ 103 张 AIWP 业务表 | `sqlite`/`postgres` 保留；`memory` 丢失 | 仅 `postgres` 跨进程共享 |
| **LangGraph Checkpoint** | `Checkpointer`（Memory / SQLite / PG） | `ThreadState`（`messages`、`summary_text`、`todos`、`artifacts`、`delegations`、中断点） | `sqlite`/`postgres` 保留 | 仅 `postgres` 跨进程共享（且所有节点 `full`/`delta` 模式必须一致） |
| **Run Event** | `RunEventStore`（`memory` / `jsonl` / `db`） | 消息/工具/中间件/子任务/交付回执事件流 | **示例默认 `memory` 重启即失！** `jsonl`/`db` 保留 | 仅 `db` 跨进程共享 |
| **SSE 流缓冲** | `StreamBridge`（`memory` / `redis`） | 实时事件推送与 `Last-Event-ID` 短期重放窗口 | `memory` 丢失；`redis` 在清理延迟/MAXLEN 内保留 | 仅 `redis` 跨进程共享 |
| **文件、成果与暂存** | `DEER_FLOW_HOME` / `AIWP_THREAD_DATA_ROOT` / `blob_storage` | `uploads/`、`workspace/`、`outputs/`、`.private` CSV、项目文档架、组织 Blob | 磁盘持久保留（未发布 `.part` 暂存由启动清理） | 需挂载同一共享卷/NFS 且校验路径映射 |
| **长期记忆（DeerMem）** | `{storage_path}/users/{uid}/memory.json` + Markdown facts + 本地 FTS5 SQLite | 用户摘要与每条独立 Markdown 事实 | 保留（注意停机 `shutdown_flush` 须在宽限期内完成） | Markdown 文件可共享，**本地 FTS5 索引不可放共享盘** |

---

## 5. 症状驱动排障速查表

| 你看到的症状 | 第一处检查点 | 判断依据 | 下一步动作 |
| --- | --- | --- | --- |
| **接口能访问（200），但对话里看不到工具** | 1. 查 `GET /api/models` 与对应能力目录（如 `/api/aiwp/v1/business/available-capabilities`）；2. 查 `assemble_lead_agent()` 的 Layer-1 过滤与 `tool_search` | ① 若开 `tool_search`，MCP 和业务工具初始隐藏，需靠 `tool_search` 加载；② 业务中心要求 `ToolGrantRow` + `published` + 非 `upstream_blocked` + `published_config == config_version`；③ Data Agent 要求绑定库 + `session + lead_agent`；④ 激活 Skill 的 `allowed-tools` 会收敛工具集 | 检查 `extensions_config.json`、AIWP 业务工具发布状态与 Grant、或是否有激活的 `/skill` 裁剪了工具 |
| **对话有回复，但外部业务系统没变** | 查 `GET /api/threads/{tid}/state` 的 `protected_interrupts` 及 `aiwp_business_operations` 表 | ① 写工具默认生成 `pending_confirmation` 提案卡等待用户确认，未点确认不会执行；② 若需审批，可能停在 `pending_approval`；③ 若执行超时卡在 `outcome_unknown`，系统禁止重发；④ 也有可能模型仅口头回复未真正调写工具（查 `run_events`） | 让用户确认/审批人审批；若为 `outcome_unknown`，查源系统并调 `/reconcile` 或管理员 `/resolve-unknown` |
| **SSE 流断了，后台还在执行** | 查 `GET /api/threads/{tid}/runs/{rid}` 的 `status` 与请求入参 `on_disconnect` | 前端创建流通常传 `on_disconnect="continue"`，或连接属于只读 `/join` 观察者（`apply_on_disconnect=False`），断网刻意不杀任务 | 用 `GET .../runs/{rid}/join` 带 `Last-Event-ID` 重连；收到 `event: gap` 则改读 `/state` + `/events`；如需终止显式调 `POST .../cancel` |
| **左侧有会话，点进去却找不到历史或报 409** | 1. 查 `GET /api/threads/{tid}/state` 与 `GET .../runs/{rid}/events`；2. 检查 `database.checkpoint_channel_mode` 与 `run_events.backend` | ① `threads_meta` 在库里，但若 `run_events.backend=memory` 重启后事件流清空；② 若数据库由 `delta` 切回 `full`，`CheckpointStateAccessor` 会 fail-closed 返回 `409 CheckpointModeMismatchError`；③ 若跨用户访问则返回 `404` | 核实 `config.yaml` 中 `database`/`checkpointer`/`run_events` 配置与历史启动是否一致 |
| **知识库里明明有资料，回答却没引用** | 1. 查 `GET /api/features` 中 `knowledge_center` 与 `knowledge_base`；2. 查 `aiwp_kb_document_ref.process_status` 与 `blocks_retrieval`；3. 查 `aiwp_kb_retrieval_trace` | ① 用户发送消息时未勾选该知识库，或未获 `reader` Grant；② 文档正在重解析/删除导致 `blocks_retrieval=True` 暂停检索；③ 开了 `MONOCLE_TRACING` 导致 WeKnora 对话自动关闭；④ 问题被 `KnowledgeFirst` 判定为寒暄/文本润色跳过了强制首检 | 确认 `chat_provider=weknora`、关 Monocle、核实文档 `ready` 且用户有 Grant，再用 `POST /api/aiwp/v1/knowledge-center/retrieval/search` 独立复现召回 |
| **可以聊天，但报不能执行 `bash` / 分析图表失败** | 查 `config.yaml -> sandbox` | 示例默认 `LocalSandboxProvider` 且 `allow_host_bash: false`，直接剥离 `bash` 工具 | 切换 AIO/OpenSandbox 等容器级 Provider，或在纯单机本机学习环境了解 `allow_host_bash` / `organization.allow_local_host_bash_for_dev` 的安全边界 |
| **创建 Run 返回 409 Conflict** | 查看错误体 `detail` 关键字 | ① 同线程已有活跃 Run/压缩/删除操作（`multitask_strategy=reject`）；② 同 `Idempotency-Key` 换了入参；③ 线程有未决 `pending_confirmation` 业务写提案；④ 知识中心切换 Provider 实例需重选 Scope | 等待前序操作结束、更换策略或先处理待确认提案 |

---

## 6. 三条学习路线与“新增一个只读接口 / 只读工具”实战指引

### 6.1 三条分阶段学习路线

1. **路线 A（30 分钟建立全貌）**：通读 [主文档](../BACKEND_ARCHITECTURE.md) 第 1–6 节 → 浏览 [附录一：覆盖清单](../appendices/01-coverage-matrix.md) → 对照 [附录三：Java/Spring 概念映射](../appendices/03-glossary-and-java-mapping.md)。目标：能在白板上画出 Nginx、Gateway、Harness、Extension、PG/Redis/Sandbox 边界。
2. **路线 B（半天跟完一次真实请求）**：精读 [core/03](../core/03-gateway-lifecycle-and-http-pipeline.md) 与 [core/02](../core/02-runtime-execution-and-streaming.md) → 按 [实战案例一](../walkthroughs/01-chat-and-breakpoint-debugging.md) 在 IDE 中打齐 8 个核心断点跟完一次流式聊天 → 再选读与你职责对应的 1–2 篇 `modules/` 专章。
3. **路线 C（独立承接一个小需求）**：先读 [core/04](../core/04-extension-system-and-shared-infra.md) 明确“扩展优先”与依赖边界 → 选读对应 `modules/` 专章与代表单元测试 → 遵循下方实战清单完成 TDD 编码与验证。

### 6.2 实战指引：新增一个只读 HTTP 接口或只读 Agent 工具要改哪些地方？

先做**扩展优先评估**：若是 AIWP 企业业务能力，放在 [`backend/app/aiwp/`](../../../../backend/app/aiwp/) 对应子域或独立 Extension；若是通用宿主能力修复，才放在 `app/gateway/` 或 `deerflow/`。

- **示例 1：仿照 [`app/aiwp/conversation_metrics/`](../../../../backend/app/aiwp/conversation_metrics/) 新增一个 AIWP 只读接口**
  1. **Schema**：在对应子域 `schemas.py` 用严格 Pydantic `BaseModel`（`extra="forbid"`）定义入参和出参，不泄露内部堆栈或密钥。
  2. **Router & 鉴权**：新建普通 `APIRouter`（禁止嵌套 `include_router`），配专用 `APIRoute` 子类加 `Cache-Control: no-store`、校验 `auth_source == "session"` 与 `X-Expected-User-Id`（若面向线程资源加 `@require_permission("threads", "read", owner_check=True)`），并在 `app/aiwp/extension.py::install` 调用 `registry.routers([make_router()])`。
  3. **数据访问**：走同步短只读事务或只读 `REPEATABLE READ`，大 I/O 经 `asyncio.to_thread` / `run_file_io` 移出事件循环；不向宿主 `Base` 加表。
  4. **测试**：在 `backend/tests/test_aiwp_<feature>.py` 中必须经由 **`include_contributed_routers()`** 挂载测试（覆盖正常读取、未登录 401、跨用户 404/403、身份头不匹配 409）。
- **示例 2：仿照 [`deerflow/projects/tools.py`](../../../../backend/packages/harness/deerflow/projects/tools.py) 或 [`app/aiwp/data_agent/tools.py`](../../../../backend/app/aiwp/data_agent/tools.py) 新增一个只读 Agent 工具**
  1. **工具定义**：用 `@tool("my_readonly_tool")` 定义，清晰写明参数 Pydantic Schema 与文档；返回值经过 `neutralize_untrusted_tags` 防止提示词注入，并控制最大字节数。
  2. **注册与可见性**：通用宿主工具在 `deerflow/tools/tools.py::get_available_tools()` 或 `config.example.yaml -> tools:` 注册；AIWP 业务工具在对应扩展的 `Placement.MODEL_PHYSICAL` 中间件（如 `DataToolsMiddleware`）里按当前冻结的 `RunPolicy` 动态暴露/隐藏。
  3. **执行期授权**：在工具可调用入口复核 `runtime` 中的可信 `RunPolicy` / `user_id`（不信任模型传入的 `user_id` 参数！）。
  4. **测试**：编写离线单元测试验证：① 无权限/未启用时模型看不见工具且强行调用报错；② 正常调用返回有界脱敏结果；③ 若改动 Harness，跑 `PYTHONPATH=. uv run pytest tests/test_harness_boundary.py -q` 确保未反向导入 `app.*`。

---

## 7. 自测检验

- **一句话总结**：排障靠 `X-Trace-Id` + `thread_id`/`run_id` 串联 HTTP、Runtime 与 AIWP 业务审计表，开发靠“扩展优先 + 锁序与边界测试 + 离线单测”守住系统复杂度。
- **源码自测小问题**：本地开发只运行 `cd backend && make dev`，发现 `config.yaml` 中 `database.backend: sqlite`，为什么重启 Gateway 后还能看到之前的会话和 Run 记录，但点开 Run 详细事件历史却是空的？  
  - **参考答案**：因为 [`config.example.yaml`](../../../../config.example.yaml) 中 `database.backend` 虽设为 `sqlite`（持久化 `threads_meta` 与 `runs`），但 `run_events.backend` 默认是 **`memory`**（进程内内存队列），不会随 `database.backend` 自动切换为数据库存储；需要持久化事件历史时必须显式设置 `run_events.backend: db`（或 `jsonl`）并重启 Gateway（`run_events` 属于 `STARTUP_ONLY_FIELDS`）。
