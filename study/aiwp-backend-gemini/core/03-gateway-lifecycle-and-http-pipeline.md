# 核心专题三：Gateway 启动生命周期、HTTP 管道与请求对照追踪

> [← 上一册：Runtime 执行与流式架构](./02-runtime-execution-and-streaming.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一册：扩展机制与共享基础设施 →](./04-extension-system-and-shared-infra.md)

**Gateway**（位于 [`backend/app/gateway/`](../../../../backend/app/gateway/)）是整个后端的 HTTP 与 WebSocket 门面，也是嵌入式 Runtime 与全部后台服务的宿主进程。如果把 Spring Boot 项目映射过来，`app/gateway/app.py` 相当于 `SpringApplication.run()` + `SecurityFilterChain` + `@Configuration` 初始化入口。

---

## 1. 从启动命令到 FastAPI 应用创建

### 1.1 真实启动链路与 Nginx 代理重写

- **本地全栈启动**：根目录 `make dev` → [`scripts/serve.sh`](../../../../scripts/serve.sh) 启动 Frontend (`3000`)、Gateway (`8001`) 与 Nginx (`2026`)；浏览器统一访问 `http://localhost:2026`。
- **仅启动后端**：`cd backend && make dev` 执行 `uvicorn app.gateway.app:app --reload ...`（显式排除了 `AIWP_HOME` 即 `backend/.deer-flow` 和 `backend/sandbox`，防止 Agent 生成 Python 文件触发无限热重启）。
- **模块入口解析**：`app.gateway.app:app` 表示导入 [`backend/app/gateway/app.py`](../../../../backend/app/gateway/app.py#L1426)，在模块导入阶段即执行 [`create_app()`](../../../../backend/app/gateway/app.py#L991-L1422) 构造 `FastAPI` 实例；随后 Uvicorn 启动事件循环并进入异步生命周期 [`lifespan(app)`](../../../../backend/app/gateway/app.py#L569-L988)。

**浏览器到后端的真实路径变化**（核对自 [`frontend/src/core/config/index.ts`](../../../../frontend/src/core/config/index.ts#L16-L45) 与 [`docker/nginx/nginx.conf`](../../../../docker/nginx/nginx.conf#L107-L453)）：

| 浏览器发起路径 | Nginx 处理规则 | Gateway 实际收到的路由 | 关键代理细节 |
| --- | --- | --- | --- |
| `POST /api/langgraph/threads/{tid}/runs/stream` | `rewrite ^/api/langgraph/(.*) /api/$1 break;` | `POST /api/threads/{tid}/runs/stream` | `proxy_buffering off`、`X-Accel-Buffering no`、不 gzip、`client_max_body_size 20M`、`proxy_read_timeout 600s` |
| `WS /api/threads/{tid}/browser/stream` | 专用 regex（位于通用 `/api/threads` 之前） | `WS /api/threads/{tid}/browser/stream` | 显式透传 `Upgrade` / `Connection: upgrade`，600s 长连接 |
| `GET /api/aiwp/model-images?id=...&signature=...` | 精确匹配 `location =` | `GET /api/aiwp/model-images` | **`access_log off`**（防止签名查询串写入访问日志）；业务与 MCP OAuth 回调同设 `access_log off` |
| `POST /api/aiwp/v1/knowledge-center/bases/{id}/documents/upload` | 专用 regex | 原路径透传 | `client_max_body_size 0` + `proxy_request_buffering off`，交由 Gateway 鉴权后按 `max_file_size_mb` 流式限长 |
| `POST /api/aiwp/v1/data-sources/{id}/sqlite-file` | 专用 regex | 原路径透传 | `client_max_body_size 201M`、600s 超时 |
| `POST /api/aiwp/v1/org/tasks/attachments` | 精确匹配 | 原路径透传 | `client_max_body_size 21M`（单文件 20 MiB + multipart 包壳） |
| `GET/POST /api/sandboxes/*` | 转发至 `provisioner:8002` | 不经过 Gateway | 动态变量解析，允许 Provisioner 未启动时 Nginx 仍正常启动 |

### 1.2 `create_app()` 模块导入阶段做了什么

1. **注册全局异常处理器**（L1092–1095）：将 `AccountUnavailableError` 统一转为 `401`（`token_invalid`）或 `403`（`account_disabled` / `password_change_required`）。
2. **注册 5 层 HTTP Middleware**（L1098–1210）：Starlette `add_middleware` 按 **LIFO（后注册在最外层）** 包装，因此真实请求流经顺序为：
   **`TraceMiddleware`（最外） → `McpOAuthResponseMiddleware` → `CORSMiddleware`（仅配了 `GATEWAY_CORS_ORIGINS` 时挂载） → `CSRFMiddleware` → `AuthMiddleware`（最内） → Route Handler**。
3. **在 `app.state` 上注入 5 个扩展中立解析器**（L1109–1181）：包括身份投影 `_resolve_extension_principal`（**对 PAT 强制剥离 `is_admin` 与 `admin` 角色**）、插件管理鉴权解析器、`RunEvidenceReader`、`ConversationMetricsReader` 与 `AgentRuns` 宿主绑定器。
4. **一次性加载 Python Extensions**（L1231–1253）：调用 `load_extensions(config.plugins)` → `with_browser_runtime_requirement(...)` → `set_loaded_extensions(...)`。若某个 `required: true` 扩展失败则直接中止启动（`ExtensionLoadError`）；若 `config.yaml` 尚未创建，导入阶段容忍空扩展列表，留待 `lifespan` 严格校验。
5. **挂载路由（严格顺序防遮蔽）**（L1259–1420）：先挂载全部内置 Router（含仅在配置 `GITHUB_WEBHOOK_SECRET` 时挂载的 `github_webhooks.router`）及 `/health`、`/health/ready`，**最后**调用 `include_contributed_routers(app, loaded_extensions)` 挂载扩展路由（任何试图遮蔽宿主路径、注册公开/免 CSRF 路径、或带独立 lifespan/WebSocket/Mount 的扩展路由都会被原子拒绝）。

---

## 2. `lifespan()` 与 `langgraph_runtime()` 精确启动与逆序关闭

```mermaid
flowchart TD
    S1["1. 加载 startup_config 快照<br/>配置子任务容量、日志、Browser 校验"] --> S2["2. 公共 Skill 投影、Monocle 追踪<br/>异步预热 Memory 索引、tiktoken 与上传暂存清理"]
    S2 --> S3["3. 进入 langgraph_runtime()"]
    subgraph RT["langgraph_runtime (deps.py AsyncExitStack)"]
        R1["3.1 多进程/多实例 7 项启动门禁<br/>不满足直接 SystemExit 拒绝启动"] --> R2["3.2 冻结 checkpoint_channel_mode<br/>初始化 StreamBridge (Memory/Redis)"]
        R2 --> R3["3.3 init_engine_from_config()<br/>+ 宿主 bootstrap_schema()"]
        R3 --> R4["3.4 创建 Checkpointer & Store<br/>+ 全部宿主 Repository & MetricsStore"]
        R4 --> R5["3.5 start_services(): 先跑 startup_hooks<br/>(如 AIWP auto_migrate PG 升级, 失败即停)<br/>再启动全部扩展 Services (fail-open)"]
        R5 --> R6["3.6 创建 RunManager<br/>执行启动期孤儿 Run 回收<br/>绑定 Org Host & 启动租约心跳"]
    end
    S3 --> S4["4. _ensure_admin_user() 检查首次引导<br/>与历史无主线程迁移 + 回收站后台清理"]
    S4 --> S5["5. 按依赖序启动后台服务:<br/>ScheduledTask -> ChannelService -><br/>NotificationDeliveryWorker -> McpTaskService -> SubagentBatchService"]
    S5 --> Serving["6. yield: 正式对外服务 HTTP/WS/SSE 请求"]
    Serving --> Stop["7. 优雅停机 (严格逆序 + drain)"]
```

### 2.1 多进程 / 多实例 7 项启动门禁（[`deps.py::_enforce_postgres_for_multi_worker`](../../../../backend/app/gateway/deps.py#L132-L228)）

当检测到 `GATEWAY_WORKERS > 1` / `WEB_CONCURRENCY > 1` 或 `deployment.multi_instance: true` / `DEER_FLOW_MULTI_INSTANCE=1` 时，启动强制要求满足全部 7 项条件，**任一不满足直接 `SystemExit` 中止启动**：

1. 若 `scheduler.enabled=true`，必须同时开启 `scheduler.multi_instance=true`（而该开关自身要求 PG + `run_events.backend=db` + `heartbeat_enabled=true`）。
2. 不允许开启普通单机 `browser_navigate` 浏览器工具（除非走受管治理路径）。
3. `database.backend` 必须为 `"postgres"`（拒绝 `memory` 与 `sqlite`）。
4. `run_events.backend` 必须为 `"db"`。
5. `run_ownership.heartbeat_enabled` 必须为 `True`。
6. `StreamBridge` 必须跨进程（`stream_bridge.type == "redis"` 或设置 `AIWP_STREAM_BRIDGE_REDIS_URL`）。
7. `sandbox.ownership.type` 不能为 `"memory"`。

此外，AIWP 业务系统中心若检测到多进程/多实例信号且 `business_center.protection.backend == "memory"`，会在 `BusinessService.start()` 中 fail-closed 拒绝开启（强制 Redis 限流熔断）。

### 2.2 启动失败与优雅停机的严格逆序（为什么必须先 drain 再关连接池）

- **启动失败会发生什么**：配置校验失败、7 项多进程门禁失败、`required: true` 扩展加载失败、AIWP `auto_migrate`（`startup_hooks`）失败、已启用的 `ScheduledTaskService` 启动失败，均会导致 `lifespan` 抛出异常并让 Uvicorn 拒绝进入 serving 状态；且已进入 `AsyncExitStack` 的资源会自动逆序释放，避免泄漏连接。而非必需的普通扩展服务、Monocle、IM 渠道或回收站清理则记录日志降级，不拖垮主 Gateway。
- **关闭顺序（[`app.py:849-988`](../../../../backend/app/gateway/app.py#L849-L988) → [`deps.py:875-899`](../../../../backend/app/gateway/deps.py#L875-L899)）**：
  1. 停止外围入口：回收站任务（5s 宽限后 cancel+drain） → 关闭 OIDC → **先停 `NotificationDeliveryWorker` 再停 `ChannelService`**（防止通知发往已关闭渠道变成假失败） → 停 `ScheduledTaskService` → 停 `McpTaskService` → 停 `SubagentBatchService` → 关闭本机与 Playwright 浏览器会话 → 暂停扩展系统回调并排空 Memory 队列 (`await_drained(_shutdown_memory_backend)`) → 退出 `workspace_files_runtime`。
  2. 排空在途 Run：关闭 `agent_runs_host` → **`run_manager.shutdown(timeout=5.0s)`**（向全部在途 Task 发 abort+cancel、停心跳、等待收尾、将未落终态任务标记为 `interrupted`） → 立即清理延迟中的流缓冲。
  3. LIFO 拆除基础设施：`conversation_metrics_store.close` → **逆序停止全部扩展 Services**（单服务独立预算默认 30s） → 关 `Store` → 关 `Checkpointer`（及缓存） → 关 SQLAlchemy `Engine` → 关 `StreamBridge` → 重置扩展通知循环。
  4. 最外层关闭 `MCPSessionPool.close_all()`（确保在途 Run 彻底结束后才断 MCP 长连接）。

> **Python 知识速解（`AsyncExitStack` 与 `await_drained`）**：`AsyncExitStack` 类似 Java 的嵌套 `try-with-resources` 动态栈，但支持异步 `__aenter__/__aexit__` 且保证无论中途哪一步抛异常都严格按注册的逆序释放。而 `await_drained()`（[`deerflow/utils/file_io.py`](../../../../backend/packages/harness/deerflow/utils/file_io.py#L70-L109)）用于解决 Python `asyncio.to_thread()` 的著名陷阱——取消一个等待线程池的协程**不会**杀掉后台线程，如果不 `shield` 等待它跑完，下一行就关闭数据库或删目录就会撞车；`await_drained()` 屏蔽重复取消信号直到线程工作安全退出。

---

## 3. 三类拦截机制对比：HTTP Middleware vs FastAPI 依赖 vs Agent Middleware

这是 Java/Spring 开发者转 FastAPI + LangGraph 最容易混淆的概念对比：

| 维度 | HTTP Middleware（Starlette） | FastAPI 依赖 / 装饰器（`Depends` / `@require_permission`） | Agent Middleware（LangChain `AgentMiddleware`） |
| --- | --- | --- | --- |
| **Spring Boot 类比** | `Servlet Filter`（如 `Spring Security FilterChain`） | `HandlerInterceptor` / `@PreAuthorize` / 方法参数注入 | **Spring 无直接对应物**（最接近在多步状态机/AOP 引擎的每一轮 LLM 与 Tool 边界织入切面） |
| **类比失效点** | ASGI `BaseHTTPMiddleware` 不能直接让路由里的 `HTTPException` 穿透到外层，且对 SSE 流式响应只在 header 发出时经过一次 | FastAPI `Depends` 支持 `yield` 资源清理和子依赖 DAG 缓存，比 Spring 参数解析器更灵活 | **只在异步后台 `run_agent` 协程内跑**，HTTP 响应头早已返回，且按钩子类型有正序/逆序/洋葱三种方向 |
| **本项目代表组件** | `TraceMiddleware`、`McpOAuthResponseMiddleware`、`CORSMiddleware`、`CSRFMiddleware`、`AuthMiddleware` | `get_run_manager`、`get_stream_bridge`、`@require_permission("runs", "create", owner_check=True)`、AIWP `BusinessRoute` / `OrgRoute` / `SemanticRoute` | 41 个核心中间件 + 扩展 `DataToolsMiddleware`、`BusinessTools`、`KnowledgeFirst`/`KnowledgeTools`、`BrowserHandoffMiddleware`、`OrgCollaboration` |
| **作用范围** | 每一个进入 Gateway 的 HTTP 请求（`/health` 等公开白名单跳过认证） | 绑定到具体路由或 Router，负责参数解析、细粒度权限、资源归属与预期身份核验 | 单次 Agent Run 内部的每次图启动、每轮 LLM 调用与每次 Tool 调用 |

---

## 4. 对照追踪：普通资源查询 vs 流式聊天请求

### 4.1 普通资源查询：`GET /api/threads/{thread_id}/state`

以读取会话当前状态（[`app/gateway/routers/threads.py:1622-1675`](../../../../backend/app/gateway/routers/threads.py#L1622-L1675)）为例，全链路同步在一次 HTTP 请求内完成：

1. **HTTP Middleware**：`TraceMiddleware` 绑定 `X-Trace-Id` → `CSRFMiddleware`（`GET` 豁免）→ `AuthMiddleware` 验证 `access_token` Cookie（或受白名单允许的 PAT），把用户写入 `request.state.user`、`request.state.auth` 和 `user_context` `ContextVar`；同时调用 `managed_thread_guard` 阻断普通浏览器直接访问智能组织私有线程 `org-*`（返回 404）。
2. **路由鉴权**：`@require_permission("threads", "read", owner_check=True)` 通过 `thread_store.check_access(thread_id, user_id)` 核实线程归属（非本人线程统一返回 `404` 避免探测存在性）。
3. **状态访问器装配**：调用 `build_thread_checkpoint_state_accessor(request, thread_id)` → 在装配线程池加载对应 `assistant_id` 的图 Schema（LRU 缓存 64 项）并绑定 `Checkpointer` 与冻结模式。
4. **读取与序列化**：`await accessor.aget(config)`（若模式不匹配抛 `409 CheckpointModeMismatchError`）；提取 `protected_interrupts`、经 `serialize_channel_values_for_api()` 清洗序列化、按需用 `stamp_messages_with_seq()` 附加持久化事件序号，返回 `ThreadStateResponse` JSON。整个过程**不创建后台任务、不碰 `StreamBridge`、不调用 LLM**。

### 4.2 流式聊天请求：`POST /api/threads/{thread_id}/runs/stream`

相比普通查询，流式聊天将请求拆成 **“HTTP 同步准入 + 后台异步执行 + SSE 订阅消费”** 三条并行时间线（完整源码步骤与断点教程见 [实战案例一](../walkthroughs/01-chat-and-breakpoint-debugging.md)）：

```mermaid
sequenceDiagram
    participant C as 浏览器 / SDK
    participant R as thread_runs.py::stream_run
    participant S as services.py::start_run
    participant Ext as Extension RunAdmission
    participant RM as RunManager
    participant W as asyncio.create_task<br/>(run_after_metadata -> run_agent)
    participant SB as StreamBridge

    Note over C,R: 阶段 A：HTTP 请求同步准入（毫秒级）
    C->>R: POST /api/threads/{tid}/runs/stream (带 Cookie + X-CSRF-Token)
    R->>R: Pydantic 校验 RunCreateRequest + @require_permission(runs:create, owner_check=True)
    R->>S: start_run(request, thread_id, body, idempotency_key)
    S->>S: 1. 若 multitask!=reject 复查 runs:cancel<br/>2. require_account + thread_access_allowed<br/>3. normalize_input 拒绝伪造 system/server 通道<br/>4. strip_internal_context_keys + 注入可信用户身份<br/>5. prepare_run_model 解析 AIWP 模型与 InvocationContext
    S->>RM: create_or_reject(admit_extension_policies=...)
    RM->>Ext: (锁内、落库前) prepare_run_policies() 冻结 Data/Business/Knowledge/Org 策略
    Ext-->>RM: 返回不可序列化 RunPolicyBundle
    RM-->>S: 持久化 RunRecord(status=pending) 并返回

    Note over S,W: 阶段 B：零 await 间隔派生后台协程
    S->>W: record.task = asyncio.create_task(scoped_run_after_metadata)
    S-->>R: 返回 RunRecord
    R->>SB: 返回 StreamingResponse(sse_consumer(bridge, record))

    Note over W,SB: 阶段 C：异步执行与流式消费并行推进
    W->>W: run_after_metadata(): 确保 thread_meta -> committed() -> remember_run_model -> run_agent()
    loop 模型生成 & 工具循环
        W->>SB: publish("metadata" / "messages" / "values" / "custom")
        SB-->>C: SSE 帧 (id / event / data)
    end
    W->>RM: 写终态、交付回执与指标
    W->>SB: publish_end(run_id)
    SB-->>C: event: end\ndata: null
```

#### 对照历史旧稿核实的关键变化点

对照 2026-10-13 旧稿第 7 章，当前源码中所有主链路符号均已核实并发现以下关键增量：

1. **函数名保持稳定，但职责显著增强**：`thread_runs.py::stream_run`（L980）→ `services.py::start_run`（L1914）→ `RunManager.create_or_reject`（L1562）→ `asyncio.create_task(scoped_run_after_metadata)`（L2644）→ `worker.py::run_agent`（L993）→ `assemble_lead_agent`（L878）→ `sse_consumer`（L2860）。
2. **新增 `admit_extension_policies(run_id)` 锁内冻结**（`services.py:2484-2550`）：在 `create_or_reject` 持有线程锁期间、写入数据库之前执行，且**仅对新 Run 生效**（幂等复用直接跳过），防止并发竞争或客户端篡改 `__run_policies`。
3. **新增受保护中断校验**：恢复 Run（`body.command.resume`）会校验当前 Checkpoint 的 `protected_interrupts`，防止客户端伪造确认或绕过服务端确认接口直接恢复业务写操作 / 浏览器交接（非法返回 `409 confirmation_invalid` / `server_confirmation_required`）。
4. **新增 `prepare_run_model` 与 `remember_run_model`**：接入 AIWP 供应商体系后，模型解析在 `start_run()` 内完成并将用户可见的独立 `AppConfig` 副本通过 `ContextVar` 传入后台协程，成功准入后更新 `aiwp_thread_model_settings` 和 `user_preferences.last_used_model_name`。
5. **严格的“零 `await` 间隔”派发**（`services.py:2609-2644`）：在 `create_or_reject` 返回与 `asyncio.create_task` 之间**绝不插入任何 `await`**，防止客户端在此时断开触发协程取消，留下永远停在 `pending` 无人接管的孤儿 Run。
