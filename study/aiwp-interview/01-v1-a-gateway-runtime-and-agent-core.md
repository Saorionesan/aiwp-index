# V1（上）：DeerFlow 原生核心引擎（Gateway、Runtime 与上下文工程）

> [← 返回面试总纲](./00-overview-and-pitch.md) ｜ [下一篇：V1（下）工具、沙箱、记忆与扩展架构 →](./02-v1-b-tools-sandbox-memory-and-extensions.md) ｜ 配套源码字典：[core/01](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/core/01-harness-agent-assembly-and-loop.md) · [core/02](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/core/02-runtime-execution-and-streaming.md) · [core/03](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/core/03-gateway-lifecycle-and-http-pipeline.md)

---

## 一、一句话定位与解决的核心痛点

**一句话定位**：V1 上篇是整个 AIWP 平台的**心脏与操作系统内核**——它把 FastAPI 网关、嵌入式 LangGraph 运行时、流式 SSE 并发控制和 41 个 Agent 中间件（47 槽位）熔合成一套企业级智能体运行引擎。

**它解决的 5 个真实生产痛点（普通大模型 Demo 最容易崩的地方）**：
1. **断网即丢/重复执行**：普通写法把 LLM 调用直接塞在 HTTP 请求里，用户一刷新页面请求就断了，重试又同时跑出两条并发任务写坏对话历史。
2. **上下文爆炸与死循环**：长任务跑 20 轮工具调用后，输入 Token 撑爆窗口、工具返回几十 KB 日志塞满消息、或者模型在同一个报错工具上无限死循环烧钱。
3. **提示词注入与孤立工具消息**：外部网页/MCP 返回恶意指令诱导模型越权；上次运行异常中断留下半截 `tool_calls` 导致下一轮调 LLM 直接报 400 协议错。
4. **多实例扩缩容数据撕裂**：本地跑通单机内存字典，一上生产多 Worker 部署就出现流断连、僵尸任务没人收、同线程并发写崩 Checkpoint。
5. **停机粗暴杀线程丢数据**：`SIGTERM` 来了直接断开数据库连接，后台正在跑的线程池任务和记忆刷盘直接报错丢失。

---

## 二、白板级技术架构图（面试 2 分钟手绘版）

### 图 1：V1 核心引擎组件与数据流全景

```mermaid
flowchart LR
    Client["浏览器 / SDK"] -->|"POST /api/langgraph/.../runs/stream"| Nginx["Nginx :2026<br/>重写 /api/* + SSE 关缓冲"]
    Nginx --> HTTPMW["5 层 HTTP Middleware (LIFO)<br/>Trace -> McpOAuth -> CORS -> CSRF -> Auth"]
    HTTPMW --> StartRun["services.py::start_run()<br/>校验归属 + 清洗上下文 + 冻结扩展 RunPolicy"]

    StartRun -->|"1. 原子落库/幂等/防并发"| RM["RunManager<br/>runs 表 + 同线程独占约束 + 租约心跳"]
    StartRun -->|"2. 零 await 缝隙 create_task"| Worker["后台 Worker: run_agent()<br/>装配线程池 run_assembly()"]
    StartRun -->|"3. 立即返回 StreamingResponse"| SSE["sse_consumer()<br/>Last-Event-ID / gap / 心跳"]

    Worker --> Graph["Lead Agent (CompiledStateGraph)<br/>41 个 Agent Middleware (47 槽位)"]
    Graph <-->|"full / delta 双模式"| CP[("Checkpointer<br/>ThreadState + Reducer")]
    Worker -->|"publish 帧 / 批流"| SB["StreamBridge<br/>(Memory / Redis Stream)"]
    SB --> SSE
    Worker --> Journal["RunJournal -> RunEventStore & MetricsStore"]
```

- **白板讲解重点**：画完这张图第一时间指着 `start_run()` 分叉出来的 **2 号箭头（后台协程）** 和 **3 号箭头（SSE 消费）** 告诉面试官：“HTTP 请求只负责毫秒级准入和订阅推流，真正的 Agent 循环在后台协程里跑，两者通过 `StreamBridge` 完全解耦。”

---

## 三、全量功能项详解（4 大板块 · 14 个核心功能项）

### 板块 A：Gateway HTTP 门面与生命周期管理

#### 功能 1：Nginx 统一入口、代理重写与分路径安全策略
- **初学者通俗理解**：浏览器只认一个门牌号 `localhost:2026`（Nginx）。发给页面的请求去 `3000`（Next.js），发给后端 API 的请求去 `8001`（FastAPI Gateway）。前端为了兼容 LangGraph SDK 发出的 `/api/langgraph/*`，会被 Nginx 无缝改成 `/api/*`。
- **底层实现要点**（[`docker/nginx/nginx.conf`](../../../autonomous-ai-work-platform/docker/nginx/nginx.conf#L107-L453)）：
  - **SSE 绝不缓冲与压缩**：流式聊天路径强制 `proxy_buffering off`、`X-Accel-Buffering no` 且排除 gzip——否则 Nginx 会把 Token 攒满一个 4KB 缓冲区才吐，用户看到的就是“卡住 10 秒突然蹦出一大段”。
  - **敏感路径禁写访问日志**：带签名或 OAuth `code` 的路径（`/api/aiwp/model-images`、MCP/业务 OAuth 回调）显式设 `access_log off`，防止签名凭证或一次性授权码泄进 Nginx 日志文件。
  - **大文件上传分路径限流**：普通接口 20M、组织附件 21M、SQLite 上传 201M、知识库文档上传 `client_max_body_size 0` + 关闭请求缓冲（交由 Gateway 鉴权后再按配置流式限长，避免未登录用户打满 Nginx 磁盘）。
  - **WebSocket 透传**：浏览器 Live 流（`WS /api/threads/{tid}/browser/stream`）配置在通用 `/api/threads` 之前，显式透传 `Upgrade` 与 `Connection: upgrade`。

#### 功能 2：5 层 ASGI HTTP Middleware 管道与 LIFO 顺序
- **初学者通俗理解**：相当于 Java Spring Security 的 `FilterChain`，所有进来的 HTTP 请求先过 5 道安检门，再进业务接口。
- **Java 转 Python 必记陷阱**：Starlette/FastAPI 的 `app.add_middleware(...)` 是**栈式包裹（LIFO，后注册在最外层）**！
- **真实请求穿过顺序**（[`backend/app/gateway/app.py`](../../../autonomous-ai-work-platform/backend/app/gateway/app.py#L1098-L1210)）：
  1. **`TraceMiddleware`（最外层）**：优先复用合法的 `X-Trace-Id` 请求头，否则新生成 Trace ID 塞进 `ContextVar` 并回写响应头，确保即使后续鉴权失败也有追踪号可查。
  2. **`McpOAuthResponseMiddleware`**：捕获下游 MCP OAuth 触发的 401，按 RFC 9728 规范注入 `WWW-Authenticate` 引导头。
  3. **`CORSMiddleware`（条件挂载）**：仅在配置 `GATEWAY_CORS_ORIGINS` 时启用，默认走同源 Nginx 无需放宽跨域。
  4. **`CSRFMiddleware`**：对非幂等写方法（POST/PUT/PATCH/DELETE）强制核验双提交 Cookie 与 `X-CSRF-Token` 头（对 Bearer PAT 与匿名登录端点按白名单豁免）。
  5. **`AuthMiddleware`（最内层）**：解析会话 Cookie / PAT / 内部受信任头，校验账号是否禁用与 `token_version` 是否过期，将身份挂到 `request.state.user` 与 `ContextVar`。
- **与 Agent Middleware 的本质区别**：HTTP Middleware 在 SSE 响应头发出那一瞬间就退出包装了，**管不到**后面长达几分钟的 LLM 流式输出与工具调用！

#### 功能 3：`lifespan` 与 `AsyncExitStack` 优雅启动 / 逆序排空
- **初学者通俗理解**：就像 Spring Boot 启动时初始化数据源、线程池，停机时优雅关闭一样。但 Python 异步资源多达十几层（数据库引擎、Checkpointer、Store、StreamBridge、9 个 AIWP 服务、5 个宿主后台服务），稍有顺序错误就会在停机时报连接已关闭或丢数据。
- **核心机制**（[`app.py:569-988`](../../../autonomous-ai-work-platform/backend/app/gateway/app.py#L569-L988) → [`deps.py::langgraph_runtime()`](../../../autonomous-ai-work-platform/backend/app/gateway/deps.py)）：
  - **动态入栈、LIFO 出栈**：使用 `AsyncExitStack` 按依赖顺序启动资源（基础连接 → 宿主迁移 → 运行时 → 扩展启动钩子 `auto_migrate` → 扩展服务 → RunManager → 调度/渠道等后台服务）。启动中途任何必选环节失败，已打开的资源会自动逆序释放，绝不泄漏连接。
  - **严格逆序停机**：① 先停外部入口（先停 `NotificationDeliveryWorker` 再停 `ChannelService`，防止通知发向已关闭的 IM 渠道产生假失败）→ ② 排空记忆刷盘 → ③ `run_manager.shutdown(timeout=5.0s)` 向所有在途 Run 发取消并等待收尾 → ④ 逆序停 9 个 AIWP 服务（每服务独立 30s 预算）→ ⑤ 关闭 Store / Checkpointer / SQLAlchemy Engine / StreamBridge → ⑥ 最后关 `MCPSessionPool`。
  - **解决 Python 经典坑 `await_drained()`**（[`deerflow/utils/file_io.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/utils/file_io.py#L70-L109)）：在 Python 里取消一个正在 `await asyncio.to_thread(fn)` 的协程，**底层 OS 线程不会立刻停止**！如果不等线程跑完就直接关闭数据库或删临时目录会直接撞车。`await_drained()` 用 `asyncio.shield` 护住等待直至后台线程安全退出。

#### 功能 4：多进程 / 多实例 7 项启动强门禁
- **解决什么痛点**：开发时用 SQLite + 内存 StreamBridge 很爽，但运维一不小心把 `GATEWAY_WORKERS` 改成 4 或部署两台容器，就会出现 A 节点建的 Run 在 B 节点断流、两台机器同时抢跑定时任务。
- **源码实测的 7 条硬闸门**（[`deps.py::_enforce_postgres_for_multi_worker`](../../../autonomous-ai-work-platform/backend/app/gateway/deps.py#L132-L228)）：检测到多 Worker 或 `multi_instance: true` 时，只要以下任一条不满足，启动直接 `SystemExit` 拒绝上线：
  1. `database.backend` 必须是 `"postgres"`（拒绝 `memory`/`sqlite`）；
  2. `run_events.backend` 必须是 `"db"`；
  3. `run_ownership.heartbeat_enabled` 必须为 `True`；
  4. `StreamBridge` 必须走 Redis（`stream_bridge.type == "redis"` 或配 `AIWP_STREAM_BRIDGE_REDIS_URL`）；
  5. `sandbox.ownership.type` 不能为 `"memory"`；
  6. 若开 `scheduler.enabled`，必须同开 `scheduler.multi_instance=True`；
  7. 禁止开启无治理的单机 `browser_navigate` 工具。
  （此外，AIWP 业务系统中心在多实例下会额外强校验限流熔断后端为 Redis。）

---

### 板块 B：Embedded Runtime 与 `RunManager` 并发可靠性

#### 功能 5：六种线程独占操作统一防冲突与 `multitask_strategy`
- **初学者通俗理解**：一个会话线程（Thread）就像数据库里的一行账户余额，同一时刻绝不能有两个人同时修改它的 Checkpoint 状态——比如一边在跑 Agent，另一边用户点了“删除会话”或“手动压缩上下文”。
- **底层实现**（[`deerflow/runtime/runs/schemas.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/schemas.py#L6-L32)、[`manager.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/manager.py#L1562-L1911)）：
  - 将 `run`、`checkpoint_write`（含手动压缩）、`artifact_write`、`artifact_archive`、`branch`（历史分叉）、`delete` 6 类操作统一抽象为 `ThreadOperationKind`，共用数据库级**同线程活跃唯一性约束**。
  - 当同线程已有活跃 Run 时，支持 3 种冲突策略：
    - `reject`（默认）：直接返回 HTTP `409 Conflict`，最安全。
    - `interrupt`：取消旧 Run 后启动新 Run，**强制额外校验 `runs:cancel` 权限**（防仅有创建权限的 PAT 越权强杀已有任务）。
    - `rollback`：取消旧 Run 并在 `finally` 将 Checkpoint 回退到旧 Run 前快照。**面试必答警告**：`rollback` 只能回退对话图内存/Checkpoint，**绝不能撤回已经发往外部业务系统或 IM 的真实副作用！**

#### 功能 6：请求级幂等复用（`Idempotency-Key`）
- **解决什么痛点**：弱网环境下前端重试发同一条消息，如果没有幂等控制，第二次请求要么报 409 报错，要么在旧 Run 刚结束时重复再跑一轮烧两份 Token。
- **底层实现**（[`thread_runs.py:101-114`](../../../autonomous-ai-work-platform/backend/app/gateway/routers/thread_runs.py#L101-L114)、[`services.py:2579-2607`](../../../autonomous-ai-work-platform/backend/app/gateway/services.py#L2579-L2607)）：
  - 服务端把前端传入的 `Idempotency-Key` 规范化为 `http-run:{sha256(owner_id + \0 + thread_id + \0 + key)}`（按用户+线程隔离，防跨用户碰撞）。
  - 命中 DB 唯一索引后查回原 `RunRecord`，并**严格比对** `assistant_id`、输入/恢复指纹、`admission_intents` 和 `conversation_references`：完全一致直接复用原 Run 且不重起 Worker；只要载荷不同立刻抛 `409` 拒绝张冠李戴。
  - **高分细节**：扩展策略冻结 `admit_extension_policies(run_id)` 放在 `create_or_reject()` 锁内且**仅对新 Run 执行**，幂等重放不会重复冻结或扣减外部配额。

#### 功能 7：零 `await` 缝隙的后台任务派发（核心面试考点！）
- **解决什么痛点**：假设你先 `await run_mgr.create_or_reject()` 落库了一行 `pending` 记录，接着又 `await ensure_thread_metadata()` 去查数据库，最后再 `asyncio.create_task(worker)`。如果在中间那次 `await` 时客户端恰好断开连接，FastAPI 会取消当前 HTTP 协程，导致 `create_task` 永远没执行——数据库里就会留下一条永远卡死在 `pending` 状态的“幽灵任务”，彻底锁死整条会话线程！
- **源码真实解法**（[`services.py:2630-2644`](../../../autonomous-ai-work-platform/backend/app/gateway/services.py#L2630-L2644)）：
  - 在 `create_or_reject()` 返回之后，**严禁插入任何 `await`**，同步执行 `record.task = asyncio.create_task(scoped_run_after_metadata(record))`！
  - 把 `thread_meta` 初始化也搬进这个后台 Worker 内部（`run_after_metadata`），并在创建失败的 `except` 中立刻 `worker.close()` + `fail_start_if_pending()`。这样只要 `runs` 落库成功，`record.task` 必已挂上，任何取消信号都能直达 Worker。

#### 功能 8：多实例租约心跳与孤儿 Run 回收
- **初学者通俗理解**：如果 Gateway 节点 A 正在跑一个 3 分钟的 Run，突然宿主机断电或 OOM 被 Linux Kill 掉了，`finally` 根本没机会执行，数据库里的 `runs` 永远是 `running`，怎么办？
- **底层实现**（[`manager.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/manager.py)）：
  - 每个进程生成唯一 `worker_id`，建 Run 时写入 `owner_id` 和租约到期时间 `lease_expires_at`。
  - 后台心跳协程 `_heartbeat_loop()` 定期续约所有在途 Run（包含正在写最终交付回执的 `terminal_commit_pending=True` Run，防止刚跑完正在落盘时被同伴误杀）。
  - 存活节点周期扫描 `_reconcile_orphans_periodic()`，发现超过 `lease_expires_at + grace_seconds` 仍未续约的记录，将其标记为 `status="error", stop_reason="orphan_recovered"`，并在 `StreamBridge` 发布 `end` 帧释放苦等的前端连接。
  - **关键设计取舍**：崩溃后的普通聊天 Run **故意不自动续跑**——因为系统无法确认崩溃瞬间是否刚发出过不可逆外部调用，盲目重跑风险远大于提示用户重试。

#### 功能 9：`StreamBridge` 断线续传、`on_disconnect` 与协议批流优化
- **初学者通俗理解**：后端跑模型是“生产者”，浏览器看流是“消费者”，中间放一个消息管道 `StreamBridge`（单机用内存列表，多实例用 Redis Stream `XADD MAXLEN ~` + `XREAD BLOCK`）。
- **核心细节**：
  - **断线重连**：创建 Run 走 `POST .../runs/stream`；断线续传或另一台设备旁路观察走 `GET .../runs/{rid}/join` 带 `Last-Event-ID` 请求头。
  - **`on_disconnect` 防误杀**：前端创建流通常传 `on_disconnect="continue"`（刷新页面不杀后台任务）；而 `/join` 观察连接强制 `apply_on_disconnect=False`，哪怕关掉 10 个标签页也绝不会误杀正在执行的 Run。
  - **`event: gap` 自愈协议**：如果用户断网太久，旧事件已被 Redis `MAXLEN` 淘汰，`StreamBridge` 会推送 `event: gap`（`stream_replay_gap`），前端据此调用 `GET .../state` + `GET .../events` 拉取持久化终态，**绝不会傻傻地重发 `POST /runs/stream` 重跑工具**。
  - **心跳保活与孤儿唤醒**：每隔 `heartbeat_interval` 发送 SSE 注释帧 `: heartbeat\n\n`；`sse_consumer` 借心跳时机顺带检查是否已被孤儿回收，若是则立刻补发 `end` 退出。
  - **高频文件编辑批流优化**（[`protocol_stream.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/protocol_stream.py)）：模型调 `write_file` / `str_replace` 时，每个字符都会触发流帧；`AssistantProtocolBuffer` 把连续参数增量做有界合并批推，极大减轻前端重渲染卡顿。

---

### 板块 C：状态管理、保护性中断与交付判定

#### 功能 10：`ThreadState` 20 字段 + 12 个 Reducer & Checkpoint `full`/`delta` 双模式
- **初学者通俗理解**：LangGraph 不是每次把状态全覆盖，而是像 Git 合并一样，每个字段可以配自己的合并函数（Reducer）。比如两个工具并行执行，都产出了成果文件，用 `merge_artifacts` 就能保序去重合并而不会互相覆盖。
- **核心设计亮点**（[`thread_state.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/thread_state.py#L374-L534)、[`checkpoint_state.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/checkpoint_state.py)）：
  - **防 Checkpoint 体积爆炸**：`viewed_images` 只存路径+SHA-256（最多 32 条 LRU），绝不把几 MB 图片 Base64 存进每一步快照；`delegations` 上限 50 条且终态不可倒退；`skill_context` 剥离正文只留引用（上限 8 条）；`tool_artifacts` 硬上限 1000 条。
  - **`full` vs `delta` 双模式**：长对话跑 50 步工具，默认 `full` 模式每步都要把越来越长的 `messages` 全量序列化写入数据库，存储按 $O(N^2)$ 膨胀！项目支持切到 `delta` 模式：用 `DeltaChannel` 只记增量操作 + 周期全量快照，并外挂 `CachedHistorySaver`（Memory/Redis）加速历史还原。
  - **防格式混写保护**：进程启动即冻结通道模式；如果某条线程是用 `delta` 写的，被 `full` 模式进程读到时直接 fail-closed 抛 `409 CheckpointModeMismatchError`；所有业务代码统一经 `CheckpointStateAccessor` 读写，禁止绕过直调底层 `checkpointer`。

#### 功能 11：保护性中断（`protected_interrupts`）与四维交付判定
- **解决什么痛点**：大模型遇到业务写确认或浏览器人工接管时会调用 LangGraph `interrupt()` 暂停；如果没有保护机制，恶意前端可以直接构造一个 `command.resume: {"approved": true}` 绕过服务端确认接口强行让 Agent 继续执行！
- **底层实现**：挂起时后端登记受保护中断定位器到 `protected_interrupts`；后续 `start_run()` 收到 `command.resume` 时强制核验该中断是否已通过可信服务端业务接口（如 `/operations/{id}/confirm`）完成合法确认，否则返回 `409 server_confirmation_required`。
- **判断一次任务真成功的四维标准**（面试必背）：
  1. SSE 收到 `event: end`（仅代表流结束）；
  2. `runs.status == "success"`（排除 `error`/`interrupted`/`timeout`）；
  3. 检查 `stop_reason`（非 `loop_capped`/`recursion_capped`/`token_capped`）且无未决 `protected_interrupts` / `human_input`；
  4. 核对交付回执 `GET .../runs/{rid}/delivery` 及对应业务事实表（如 `aiwp_business_operations.status == "succeeded"`）。

#### 功能 12：运行事件与对话指标双通道（零重复计量）
- **底层实现**（[`journal.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/journal.py)、[`metrics/store.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/metrics/store.py)）：
  - **`RunJournal` → `RunEventStore`**（支持 `memory`/`jsonl`/`db`）：记录全量结构化轨迹，落库前调 `restore_journal_tool_message()` 剥离仅限模型物理请求可见的 `__deerflow_model_only_tool_content`，防敏感证据落盘。（**排障注意**：`config.example.yaml` 默认 `run_events.backend` 是 `memory`，重启即丢！）
  - **`MetricsStore`**：将每 Run 用量写 `runs.metrics_snapshot`，把标题生成/追问建议/输入润色等后台辅助模型调用记入 `auxiliary_model_usage` 表。AIWP 对话指标接口只读投影此账本，**不另建重复计量表**。

---

### 板块 D：Lead Agent 装配与 47 槽位上下文工程

#### 功能 13：Lead Agent 11 步装配、执行模式与交互策略
- **初学者通俗理解**：每次 Run 开始，Worker 会在独立装配线程池 [`run_assembly()`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/utils/assembly_io.py)（防止同步 MCP/工具扫描阻塞事件循环）调用 `assemble_lead_agent()`，动态把模型、提示词、工具、中间件拼装成一张本次 Run 专属的 LangGraph 图。
- **清晰分层归属**：
  - **执行模式翻译在 Gateway 层**（[`execution_modes.py`](../../../autonomous-ai-work-platform/backend/app/gateway/execution_modes.py)）：`auto` → `is_plan_mode=True, subagent_enabled=False`；`collaborative` → `is_plan_mode=True, subagent_enabled=True`；思考开关 `thinking_enabled` 独立解耦。
  - **交互策略在 Harness 层**（[`interaction_policy.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/interaction_policy.py)）：分 `interactive`（交互对话）、`autonomous`（自主运行）、`webhook`（GitHub 事件）、`scheduled`（定时任务）。非交互模式下**自动剥离 `ask_clarification` 工具**，防止定时任务半夜反问用户卡死！
  - **重要不变量**：图内所有 `create_chat_model()` 必须传 `attach_tracing=False`，由外层统一挂一次根级 LangSmith/Langfuse 回调，避免 Trace 树分裂重复。

#### 功能 14：41 个 Agent Middleware（47 槽位）上下文工程体系
- **初学者先记住 1 条铁律（注册序 ≠ 执行序）**：
  - `before_agent` / `before_model`：**正序**（`0 → 47`）
  - `wrap_model_call` / `wrap_tool_call`：**洋葱嵌套**（`0` 最外层，去程 `0 → 47`，回程 `47 → 0`）
  - `after_model` / `after_agent`：**逆序**（**`47 → 0`**，最后注册的最先运行！）
- **为什么这样排？看 4 个最惊艳的工程细节（面试杀手锏）**：
  1. **双门控最终载荷压缩（#0 + #26 + #45）**：很多开源框架只在 `before_model` 算一下历史消息长度就决定压不压缩，但 AIWP 会在最内层 `MODEL_PHYSICAL` 临时注入大量业务上下文或知识库片段！如果此时超了模型窗口怎么办？AIWP 在 #45 放了 **`ContextCompactionGate`**，对包含所有临时注入后的**真实最终物理请求**估算 Token；一旦超限，直接抛内部信号 `_CompactionRequired` 弹回最外层 #0 **`RequestCompactionMiddleware`**，调用 #26 `DeerFlowSummarizationMiddleware` 压历史（同时触发记忆刷盘和 FTS5 归档），然后**重跑一遍中间全部转换层**再发给模型（单次调用至多触发 1 次防死循环）！
  2. **步数预算与“只开放 `present_files`”交付窗口（#41 `RecursionBudgetMiddleware`）**：根据最终含扩展的中间件链精确计算步数预算；剩 `<=4` 步发警告；到倒数交付窗口时如果工作区有未呈交产物，**自动收敛模型只看得到 `present_files` 工具**逼它把成果交出来；最后 1 步剥离所有工具强制输出总结（`recursion_capped`），彻底告别“跑满步数直接抛 `GraphRecursionError` 白费 3 分钟”的糟糕体验。
  3. **全链路防注入、防伪造与防大载荷撑爆**：
     - `#1 InputSanitization` + `#4 ToolResultSanitization`：给用户输入与远程网页/MCP 工具返回值加边界标签并中和伪造系统指令，防 Prompt Injection。
     - `#3 ToolOutputBudget` + `#13/#20 ArtifactResolution/Capture`：工具返回超大日志自动落盘 `.tool-results` 只留摘要和短句柄，防止一条 `cat` 命令把上下文直接打爆。
     - `#12 ToolReceiptMiddleware`：排在所有策略短路器外侧（`ordering.py` 硬约束），给每次真实工具输出签发哈希回执 `deerflow_tool_receipt`，防模型/子 Agent 伪造“我已经查过了”。
     - `#10 DanglingToolCallMiddleware`：自动修补历史异常中断留下的孤立 `tool_calls`，根治 LLM 400 协议报错。
     - `#6 MemoryWritePolicyMiddleware`：在数据分析/知识库/组织 Run 中打标 `memory_protected_message_ids`，防止敏感业务数据漏进长期记忆。
  4. **逆序 `after_model` 的精确接管顺序（#35–#47）**：
     - `#47 ClarificationMiddleware` 永远在最末尾 → 模型刚返回时**第一个**运行 `after_model`，若模型调了 `ask_clarification` 立刻丢弃同轮其他工具调用并返回 `Command(goto=END)`。
     - 紧接着 `#44 SafetyFinishReason` → `#43 ModelLengthFinishReason` → `#42 TerminalResponse`（防空回复）→ `#38 CompletedSubagentUsage`（**故意排在 `#37 TokenBudget` 之后**，这样逆序执行时就能先把子任务用量加进来，再交给 `#37` 准确判断是否超预算！）→ `#36 LoopDetection`（20 步窗内同工具集 3 次警告/5 次硬停）。

---

## 四、核心架构设计与技术权衡（Why not X?）

| 架构问题 | AIWP 方案 | 备选方案及放弃原因 |
| --- | --- | --- |
| **Runtime 独立部署还是嵌入 Gateway？** | 默认嵌入同一 Python 进程（`:8001`） | 独立 LangGraph Server 会增加一跳序列化、内部鉴权与部署运维复杂度；嵌入式拓扑通过 `StreamBridge(Redis)` + `RunManager(PG租约)` 同样支持多实例横向扩展。 |
| **为什么不在 `before_model` 算一次长度就做压缩？** | 最内层 `#45 ContextCompactionGate` 算最终物理载荷，超限抛信号弹回 `#0` 重跑 | 因为 `MODEL_PHYSICAL` 注入的业务上下文/知识证据体积不可预估，外层算准不了，内层直接压又拿不到重跑转换层的机会。 |
| **为什么 `delta` Checkpoint 模式要 fail-closed 报错而不是自动兼容？** | 读到模式不匹配直接报 `409 CheckpointModeMismatchError` | `delta` 的底层 `channel_values.messages` 只是哨兵占位符，如果被 `full` 节点误当空列表覆写，会永久毁掉用户整段对话历史！ |
| **为什么崩溃后的普通聊天 Run 不自动续跑？** | 租约过期后由存活节点标 `orphan_recovered` 终态 | 普通对话可能随时调了非幂等外部接口，框架无法断言崩溃点前后副作用是否已发生；需要可靠续跑的长任务交给独立状态机（定时任务/批处理/组织 Outbox）。 |
| **为什么用 `run_assembly()` 独立线程池装图？** | 把 `assemble_lead_agent()` 放到专用线程池执行 | 装配期间可能触发本地文件扫描、Skill 读取或同步 MCP 元数据拉取，直接跑在主事件循环会阻塞同一进程上其他所有用户的 SSE 推流。 |

---

## 五、关键数据表 / 接口 / 源码速记卡

- **核心接口**：`POST /api/threads/{tid}/runs/stream`（创建流）、`GET .../runs/{rid}/join`（带 `Last-Event-ID` 断线续传）、`POST .../runs/{rid}/cancel`（`interrupt`/`rollback`）、`GET .../state`、`GET .../runs/{rid}/delivery`、`/health` & `/health/ready`。
- **核心表（宿主 `alembic_version`）**：`threads_meta`、`runs`、`run_change_clock`、`auxiliary_model_usage`、`run_events`、`run_event_thread_seq`、`checkpoints`/`checkpoint_blobs`/`checkpoint_writes`。
- **最关键的 6 个源码锚点**：
  - 应用与生命周期：[`backend/app/gateway/app.py`](../../../autonomous-ai-work-platform/backend/app/gateway/app.py) & [`deps.py`](../../../autonomous-ai-work-platform/backend/app/gateway/deps.py)
  - 准入与零缝隙派发：[`backend/app/gateway/services.py::start_run`](../../../autonomous-ai-work-platform/backend/app/gateway/services.py#L1914)（派发在 `L2637`）
  - 并发冲突与租约：[`deerflow/runtime/runs/manager.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/manager.py)
  - 后台流式执行：[`deerflow/runtime/runs/worker.py::run_agent`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/runtime/runs/worker.py#L993)
  - 47 槽位装配器：[`deerflow/agents/lead_agent/agent.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/lead_agent/agent.py#L873) & [`extensions/ordering.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/extensions/ordering.py)

---

## 六、面试官高频连环追问（3 轮递进实战 Q&A）

### Q1：用户发一条流式消息，如果请求刚发出去网络就断了，你们后端怎么保证不丢任务、也不留下僵尸锁死会话？
- **第 1 轮（主回答）**：我们把 HTTP 推流和后台执行通过 `StreamBridge` 彻底解耦。前端创建流传 `on_disconnect="continue"`，断网不会取消后台任务；用户恢复网络后带 `Last-Event-ID` 调 `/runs/{rid}/join` 从 Redis Stream 无缝续接，超出窗口收到 `event: gap` 则退回查 `/state` + `/events`。
- **第 2 轮（深挖：如果断网恰好发生在 `runs` 刚落库、还没起后台协程的那一毫秒呢？）**：这正是我们最关键的防竞态设计——在 [`services.py:2630-2637`](../../../autonomous-ai-work-platform/backend/app/gateway/services.py#L2630-L2637) 中，`RunManager.create_or_reject()` 落库后与 `record.task = asyncio.create_task(worker)` 之间**严格禁止任何 `await`**，连 `thread_meta` 补齐都放进后台 Worker 内部。如果 `create_task` 自身抛异常，`except` 会立即 `worker.close()` 并调 `fail_start_if_pending()` 解锁。
- **第 3 轮（极限追问：如果整个 Gateway 进程直接 `kill -9` 崩溃了呢？）**：多实例下开启 `run_ownership.heartbeat_enabled`，每个 Run 持有带 `owner_id` 和 `lease_expires_at` 的租约，心跳协程定期续约；进程崩溃导致租约超时后，存活节点周期扫描 `_reconcile_orphans_periodic` 回收为 `orphan_recovered` 并向 `StreamBridge` 推 `end` 帧解锁会话，且故意不自动重跑以防重复外部副作用。

### Q2：你们说有 41 个 Agent Middleware，这么多中间件叠在一起会不会互相打架、顺序写乱怎么办？
- **第 1 轮（主回答）**：不会乱。我们将 41 个中间件精确排成 47 个槽位，并区分框架的三类钩子方向：`before_*` 正序、`wrap_*` 洋葱包裹、`after_*` 逆序；同时给所有外部扩展只开放 5 个具名锚点（`TOOL_VISIBLE`、`MODEL_LOGICAL`、`STANDARD`、`MODEL_PHYSICAL`、`TOOL_RAW`）。
- **第 2 轮（深挖：举两个顺序一旦写反就会出严重 Bug 的例子？）**：
  1. `ClarificationMiddleware` 必须放最末第 47 槽，因为 `after_model` 是逆序的，它必须第一个抢占控制权剥离多余工具调用；如果放前面，模型同一轮里既澄清又调了写工具就会出事。
  2. `CompletedSubagentUsageMiddleware`（#38）故意排在 `TokenBudgetMiddleware`（#37）之后，也是利用逆序先归集子任务 Token 再做预算判定；另外 `ToolReceiptMiddleware`（#12）由 [`ordering.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/extensions/ordering.py) 启动时强断言必须位于所有策略短路器外侧。
- **第 3 轮（极限追问：你们在 `MODEL_PHYSICAL` 注入了大量业务上下文，把上下文撑爆了怎么救？）**：利用 `#45 ContextCompactionGate` 对最终物理载荷做二次估算，超限抛内部 `_CompactionRequired` 弹回 `#0 RequestCompactionMiddleware` 触发历史压缩并重跑中间转换层，做到“外层不误杀、内层不撑爆”。

### Q3：同样是中间件，FastAPI 的 HTTP Middleware、FastAPI `Depends` 和 LangGraph Agent Middleware 分别适合干什么？
- **主回答**：按作用生命周期严格划界——① **HTTP Middleware**（5 层 LIFO）处理所有请求共通的传输/安全层（TraceId、CORS、CSRF、Cookie/PAT 核身），对 SSE 响应体只过 header 一次；② **`Depends`** 绑定到具体接口做请求级鉴权与参数装配（如 `@require_permission`、`session + X-Expected-User-Id`）；③ **Agent Middleware** 完全脱离 HTTP 生命周期，运行在后台 `run_agent` 协程里，拦截每一轮 LLM 思考与每次 Tool 调用，还能改写 `ThreadState` 或触发 `interrupt()`。

### Q4：如果你们要从单台 Gateway 扩容到 4 台多实例，架构上需要改哪些配置？怎么防止运维配漏？
- **主回答**：多实例需要把有状态组件全部外置共享：DB 切 PostgreSQL、RunEvents 切 `db`、StreamBridge 切 Redis、开启 Run 租约心跳、Sandbox 所有权去内存化、调度器开 `multi_instance`、业务中心熔断切 Redis、多节点统一 Checkpoint 的 `full`/`delta` 模式。最关键的是我们不靠人肉 checklist，而是在 [`deps.py::_enforce_postgres_for_multi_worker`](../../../autonomous-ai-work-platform/backend/app/gateway/deps.py#L132-L228) 写了 **7 项启动强门禁**，配漏任何一项启动直接 `SystemExit` 拦截，绝不带病上线。

### Q5：怎么向前端或上游系统准确判断“一次 Agent 执行真正完成了业务目标”？
- **主回答（避开新手最大扣分坑）**：千万不能只看 SSE 收到 `event: end` 或 `runs.status == "success"`！必须四维联查：① 流已结束；② `runs.status == "success"`；③ `stop_reason` 不是预算/循环截断且 `state.protected_interrupts` 与澄清卡均为空；④ 业务副作用必须查对应的持久化事实表（如 `aiwp_business_operations.status == "succeeded"`）与 `run.delivery` 交付回执。
