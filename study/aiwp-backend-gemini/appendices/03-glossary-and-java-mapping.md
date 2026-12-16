# 附录三：核心术语表与 Java / Spring Boot 概念对照

> 返回主文档：[《AIWP 后端技术架构与源码阅读指南》](../BACKEND_ARCHITECTURE.md)
>
> 本附录面向具备 **Java Web / Spring Boot** 背景、刚开始系统学习 Python、FastAPI、LangChain、LangGraph 与 Agent 架构的后端开发者。所有概念均结合 AIWP 仓库当前源码给出“**为何需要它 → 真实代码位置 → 与 Java 的差异及类比失效点**”。

---

## 1. Python 与 FastAPI 异步编程必备概念

刚从 Java 切入 Python 后端时，最容易踩坑的不是语法，而是**包导入边界、协程并发模型与类型运行期行为**。下面按你在 AIWP 源码里遇到的顺序拆解。

| 概念（英文） | 在 AIWP 中解决什么具体问题 | 简洁中文解释 | 仓库真实位置 |
| --- | --- | --- | --- |
| **Workspace 包与单向导入（Monorepo Packages）** | 防止通用智能体底座 `deerflow` 反向耦合具体业务 `app.aiwp`，保证引擎可独立测试与复用。 | 本项目通过 `uv` Workspace 管理多个 Python 包：`deerflow-extension-api`（纯契约）← `deerflow-harness`（`deerflow.*`）← 应用层（`app.*` 含 `app.aiwp.*`）。单向依赖由单测强制看守，不允许反向 `import`。 | [`backend/pyproject.toml`](../../../../backend/pyproject.toml)、[`test_harness_boundary.py`](../../../../backend/tests/test_harness_boundary.py) |
| **类型标注（Type Hints / `TypedDict` / `Annotated`）** | LangGraph 需要知道状态字段有哪些、以及多节点同时更新同一字段时如何合并（Reducer）。 | `TypedDict` 描述字典结构（如 `ThreadState`），运行期本质仍是普通 `dict`；`Annotated[list[str], merge_artifacts]` 把字段类型与合并函数绑在一起，供 LangGraph 编译图时通过反射读取。 | [`deerflow/agents/thread_state.py`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L374-L394) |
| **Pydantic 模型（`BaseModel`）** | 校验前端传入的 HTTP JSON 请求体、`config.yaml` 配置与大模型工具参数，避免非法字段静默生效。 | 运行期强校验的数据模型类。AIWP 扩展配置普遍设置 `ConfigDict(extra="forbid", frozen=True)`，写错一个配置键直接报错拒绝，并防止运行期被意外篡改。 | [`app/aiwp/image_config.py`](../../../../backend/app/aiwp/image_config.py#L12-L27)、[`app/gateway/run_models.py`](../../../../backend/app/gateway/run_models.py) |
| **装饰器（Decorator `@...`）** | 把“路由注册、权限校验、工具声明、生命周期包装”等横切逻辑声明式地套在函数外层。 | 本质是接收函数并返回新函数的高阶函数语法糖。例如 `@router.post("/runs/stream")` 注册路由，`@require_permission(...)` 在执行处理函数前校验用户权限，`@tool` 将 Python 函数封装为 LangChain 工具。 | [`app/gateway/authz.py`](../../../../backend/app/gateway/authz.py)、[`app/gateway/routers/thread_runs.py`](../../../../backend/app/gateway/routers/thread_runs.py) |
| **协程与事件循环（`async def` / `await`）** | 一台单 Worker 的 Gateway 需要同时维持成百上千条 LLM 流式 SSE 长连接和等待外部 HTTP/DB 响应。 | 单线程协作式多任务：函数在 `await`（等待网络/DB）时主动让出 CPU 给其他请求。**关键陷阱**：一旦在 `async def` 中调用同步阻塞 I/O（如同步 Oracle 驱动或大文件解析），会卡死整个事件循环，必须用 `asyncio.to_thread()` 丢给线程池或用独立子进程。 | [`app/aiwp/data_sources/service.py`](../../../../backend/app/aiwp/data_sources/service.py)、[`app/aiwp/data_agent/exports_worker.py`](../../../../backend/app/aiwp/data_agent/exports_worker.py) |
| **后台协程任务（`asyncio.create_task`）** | HTTP 流式聊天接口必须先尽快返回 `StreamingResponse` 推送 SSE，同时让 Agent 在后台独立跑完（即使前端断网）。 | 把一个协程对象提交给当前事件循环并发调度。AIWP 在 `RunManager.create_or_reject()` 落库后**零 `await` 缝隙**立刻 `record.task = asyncio.create_task(worker)`，防止中途取消信号落空。 | [`app/gateway/services.py`](../../../../backend/app/gateway/services.py#L2630-L2638) |
| **异步生成器（Async Generator `async def ... yield`）** | 边从 `StreamBridge` 收到大模型吐出的 Token 事件，边实时按行写出 SSE 字节流给浏览器，不把全量结果攒在内存里。 | 含 `yield` 的 `async def` 函数，调用方用 `async for chunk in gen:` 逐帧消费。也用于 FastAPI `lifespan`：`yield` 前是启动逻辑，`yield` 后是优雅停机清理逻辑。 | [`app/gateway/services.py`](../../../../backend/app/gateway/services.py)、[`app/gateway/app.py`](../../../../backend/app/gateway/app.py) |
| **上下文管理器与 `AsyncExitStack`** | Gateway 启动时要顺序打开数据库、Checkpointer、Store、Redis Bridge、调度器、9 个 AIWP Service，停机时必须严格按逆序关闭且不漏资源。 | `async with obj:` 类似 Java `try-with-resources`；当要管理的资源数量动态可变（比如按配置启停扩展服务）时，用 `AsyncExitStack` 动态压栈，退出时自动 LIFO 逆序释放。 | [`app/gateway/deps.py`](../../../../backend/app/gateway/deps.py) |
| **协程上下文变量（`ContextVar`）** | 在异步调用链深处（如模型适配器、记忆写入策略、Trace 日志）读取当前请求的 `app_config`、`trace_id` 或 `memory_write_allowed`，无需层层透传参数。 | 协程隔离的上下文槽位。调用 `asyncio.create_task()` 时会自动复制父协程当前的 `ContextVar` 快照，互不干扰。 | [`deerflow/config/app_config.py`](../../../../backend/packages/harness/deerflow/config/app_config.py)、[`deerflow/runtime/memory_policy.py`](../../../../backend/packages/harness/deerflow/runtime/memory_policy.py) |
| **FastAPI 依赖注入（`Depends(...)`）** | 在路由处理函数参数里自动提取当前登录用户、校验权限或获取共享服务实例。 | 在**每次 HTTP 请求到来时**按依赖图解析函数返回值并注入路由函数，支持带 `yield` 的请求级资源清理。 | [`app/gateway/deps.py`](../../../../backend/app/gateway/deps.py)、[`app/gateway/authz.py`](../../../../backend/app/gateway/authz.py) |

---

## 2. LangChain / LangGraph / DeerFlow / AIWP 领域术语表

| 术语（英文原名） | 中文含义 | 在 AIWP 中解决什么具体问题 | 仓库真实位置 |
| --- | --- | --- | --- |
| **LLM / ChatModel** | 大语言模型 / 对话模型客户端 | 根据消息列表和工具定义生成回复文本或工具调用指令（`tool_calls`）。AIWP 用 `ManagedChatModel` 包装底层模型实现每请求复核授权与限流。 | [`deerflow/models/factory.py`](../../../../backend/packages/harness/deerflow/models/factory.py)、[`app/aiwp/chat_adapter.py`](../../../../backend/app/aiwp/chat_adapter.py) |
| **Agent / Lead Agent** | 智能体 / 主智能体 | 围绕“思考（调模型）→ 调工具 → 观察结果 → 再思考”循环自主完成任务的可执行图；Lead Agent 是面对用户线程的主调度者。 | [`deerflow/agents/lead_agent/agent.py`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py) |
| **Harness** | 智能体运行底座包 | 提供 Agent 装配、41 个 Middleware、Runtime、Checkpointer、Sandbox、Memory、MCP、Skills、Extension 机制的通用内核包（`deerflow.*`）。 | [`backend/packages/harness/deerflow/`](../../../../backend/packages/harness/deerflow/) |
| **Gateway** | API 网关与 Web 服务层 | FastAPI 进程外壳：承接浏览器/IM/Webhook HTTP 与 WS 请求，负责认证、CSRF、路由分发、SSE 推流及托管 Embedded Runtime 与后台服务。 | [`backend/app/gateway/app.py`](../../../../backend/app/gateway/app.py) |
| **Embedded Runtime** | 嵌入式运行时 | 本项目默认拓扑中，LangGraph 执行引擎、Run 管理器和事件流直接运行在 Gateway 进程内部（端口 `8001`），无需单独起 LangGraph Server 进程。 | [`deerflow/runtime/`](../../../../backend/packages/harness/deerflow/runtime/) |
| **Thread / `ThreadMeta`** | 会话线程 / 线程元数据 | 代表用户侧边栏里的一条连续对话。`threads_meta` 存列表展示元数据与归属 `user_id`；真正的历史消息与工具状态存在 Checkpointer。 | [`deerflow/persistence/thread_meta/`](../../../../backend/packages/harness/deerflow/persistence/thread_meta/) |
| **Run / `RunRecord` / `RunStatus`** | 单次执行 / 运行记录 / 运行状态 | 用户在某 Thread 中发一次消息（或恢复一次中断）即创建一条 Run。状态机含 `pending` / `running` / `success` / `error` / `timeout` / `interrupted` / `cancelled`。 | [`deerflow/runtime/runs/schemas.py`](../../../../backend/packages/harness/deerflow/runtime/runs/schemas.py)、[`manager.py`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py) |
| **State / `ThreadState`** | 图状态 / 线程状态 | LangGraph 每一步（Superstep）流转的完整上下文快照，含 `messages`、`artifacts`、`todos`、`sandbox`、`skill_context`、`summary_text`、`promoted` 等字段。 | [`deerflow/agents/thread_state.py`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L374-L394) |
| **Reducer** | 状态归约函数 | 当图节点只返回局部更新（如新增 1 条消息或 1 个产物路径）时，决定如何把新值合并到旧状态（如去重追加 `merge_artifacts`、幂等防冲突 `merge_sandbox`）。 | [`deerflow/agents/thread_state.py`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L80-L160) |
| **Checkpoint（`full` vs `delta`）** | 检查点（全量 vs 增量通道） | LangGraph 每一步落库的状态快照，用于多轮记忆、断线重读和人工确认后恢复。`delta` 模式用 `DeltaChannel` 避免长对话每步重复序列化全量消息。 | [`deerflow/runtime/checkpoint_state.py`](../../../../backend/packages/harness/deerflow/runtime/checkpoint_state.py) |
| **Tool / Deferred Tool** | 工具 / 延迟发现工具 | 暴露给大模型可调用的能力函数。当 MCP 与业务工具极多时，用 `tool_search` 默认隐藏 Schema，模型按需搜出并提升（`promoted`），大幅节省 Token。 | [`deerflow/tools/tools.py`](../../../../backend/packages/harness/deerflow/tools/tools.py)、[`deerflow/tools/builtins/tool_search.py`](../../../../backend/packages/harness/deerflow/tools/builtins/tool_search.py) |
| **Skill / `allowed-tools`** | 技能包 / 技能允许工具集 | 以 `SKILL.md` + 可选脚本组成的任务操作手册。激活后会注入提示词，若声明了 `allowed-tools` 还会动态收敛本轮允许模型调用的工具范围。 | [`deerflow/skills/`](../../../../backend/packages/harness/deerflow/skills/)、[`skill_tool_policy_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/skill_tool_policy_middleware.py) |
| **MCP / MCP Task** | 模型上下文协议 / MCP 后台长任务 | 标准化外部工具协议（Stdio/SSE/Streamable HTTP）。耗时极长的 MCP 工具可交由 `McpTaskService` 在后台持续轮询并推回线程，不阻塞主 Agent。 | [`deerflow/mcp/`](../../../../backend/packages/harness/deerflow/mcp/)、[`app/mcp_tasks/`](../../../../backend/app/mcp_tasks/) |
| **Sandbox / Virtual Path** | 沙箱执行环境 / 虚拟路径 | 安全隔离代码、Shell 与文件读写。模型只见 `/mnt/user-data/{uploads,workspace,outputs}` 等虚拟路径，执行时实时映射到宿主机或远端容器真实路径。 | [`deerflow/sandbox/`](../../../../backend/packages/harness/deerflow/sandbox/) |
| **Artifact / Tool Artifact** | 交付成果 / 工具大载荷制品 | `artifacts` 是经 `present_files` 登记供用户下载的最终文件；`tool_artifacts` 是过长工具输出转存到外置存储的轻量句柄，防上下文撑爆。 | [`deerflow/agents/middlewares/artifact_capture_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/artifact_capture_middleware.py) |
| **SSE / `Last-Event-ID` / `StreamBridge`** | 服务端推送事件 / 断点续传 ID / 流桥接 | 浏览器通过单向 HTTP 长连接实时接收模型流式输出。`StreamBridge`（Memory 或 Redis Stream）缓冲短窗事件，前端断网重连带 `Last-Event-ID` 无缝续接，超出窗口发 `event: gap`。 | [`deerflow/runtime/stream_bridge/`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/)、[`app/gateway/services.py`](../../../../backend/app/gateway/services.py) |
| **Lease / Watermark / Heartbeat** | 租约 / 水位线 / 心跳 | 防止单机崩溃或多实例并发时 Run / 定时任务 / 组织命令变成“僵尸任务”或被重复执行。Worker 定期续约心跳，超时后由其他实例安全接管或标失败。 | [`deerflow/runtime/runs/manager.py`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py)、[`app/scheduler/service.py`](../../../../backend/app/scheduler/service.py) |
| **`Idempotency-Key`** | 幂等键 | 前端重试同一条发消息请求时避免创建两条并发 Run 或触发 `409 Conflict`。后端持久化首请求指纹，复用原 Run（若载荷不同则报 409）。 | [`app/gateway/services.py`](../../../../backend/app/gateway/services.py#L2579-L2607) |
| **`RunAdmissionPolicy` / `RunPolicyBundle`** | 运行准入策略 / 冻结策略包 | 在 Run 落库前由各 AIWP 业务扩展执行 Fail-closed 检查，并把已校验的权限、工具、上下文冻结为仅内存可见、不可序列化的策略对象传给执行图。 | [`deerflow_extension_api/run_admission.py`](../../../../backend/packages/extension-api/deerflow_extension_api/run_admission.py) |
| **Protected Interrupt** | 保护性中断 | 业务写操作确认、浏览器人工接管等关键停顿点，由后端登记受保护中断 ID 与归属，防止恶意客户端伪造 `resume` 载荷跳过人工确认。 | [`deerflow/runtime/runs/worker.py`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py)、[`app/gateway/services.py`](../../../../backend/app/gateway/services.py) |
| **Agent Middleware vs HTTP Middleware** | 智能体中间件 vs HTTP 中间件 | HTTP Middleware 包裹单次 HTTP 请求进出（认证、CSRF、Trace）；Agent Middleware 包裹一次 Run 内部的**每一轮模型调用与工具调用**（47 个槽位 + 5 个扩展锚点 `Placement`）。 | [`core/01`](../core/01-harness-agent-assembly-and-loop.md)、[`core/03`](../core/03-gateway-lifecycle-and-http-pipeline.md) |
| **`OperationRow` / `outcome_unknown`** | 业务写操作记录 / 结果未知态 | AIWP 业务系统中心对外部写请求的持久化状态机。若发往外部系统的 HTTP 写入超时，系统强制锁死在 `outcome_unknown` 禁止盲目重试，需对账或管理员核销。 | [`app/aiwp/business/models.py`](../../../../backend/app/aiwp/business/models.py#L122)、[`modules/04`](../modules/04-business-system-center.md) |
| **RRF / HNSW / `pgvector`** | 倒数排名融合 / 层次可导航小世界索引 / PG 向量扩展 | AIWP 语义引擎的混合检索底座：PostgreSQL `pgvector` HNSW 索引负责向量召回，BM25 负责关键词精确召回，RRF 融合两路排名再送 Rerank 模型精排。 | [`app/aiwp/semantic/retrieval.py`](../../../../backend/app/aiwp/semantic/retrieval.py)、[`modules/07`](../modules/07-semantic-engine.md) |
| **Zero Physical FK（无物理外键）** | 零数据库物理外键约束 | AIWP 全部 103 张业务表严禁 DDL 级 `FOREIGN KEY` 与级联删除，规避跨模块迁移耦合与死锁，改由业务 Repository 按固定锁序在短事务内保障一致性。 | [`app/aiwp/AGENTS.md`](../../../../backend/app/aiwp/AGENTS.md)、[`core/04`](../core/04-extension-system-and-shared-infra.md) |
| **Transactional Outbox（事务发件箱）** | 持久化命令发件箱 | AIWP 智能组织（`aiwp_org_run_commands`）与定时通知（`notification_deliveries`）把“状态变更”与“待投递命令”写在同一事务内，由后台 Worker 抢租约可靠执行，防止进程宕机丢单。 | [`app/aiwp/organization/scheduler.py`](../../../../backend/app/aiwp/organization/scheduler.py)、[`modules/09`](../modules/09-subagents-org-and-background-runtimes.md) |

---

## 3. Java / Spring Boot 概念对照表（重点：类比在哪一步会失效）

用熟悉的 Spring Boot 概念建立直觉很有用，但以下表格**显式标出了每个类比的边界与失效点**——读懂右列，你就能避免 80% 的迁移误判。

| Java / Spring Boot 概念 | AIWP / FastAPI / LangGraph 对应物 | 相似之处 | **类比在哪一步失效（避坑关键）** |
| --- | --- | --- | --- |
| **`@RestController` + `@RequestMapping`** | FastAPI `APIRouter` + `@router.get/post(...)` | 定义路径前缀、HTTP 方法、请求/响应模型。 | ① AIWP 的扩展路由不是靠注解扫描，而是由 `ExtensionRegistry.routers()` 动态挂载并经过**路径防遮蔽检查**（禁止抢占宿主路由）；② AIWP 扩展严禁在子 `APIRouter` 上带 `lifespan` 或嵌套 `include_router`（见 [`app/aiwp/extension.py:96-98`](../../../../backend/app/aiwp/extension.py#L96-L98)）。 |
| **Servlet `Filter` / `SecurityFilterChain`** | ASGI HTTP Middleware（`app.add_middleware(...)`） | 拦截全部 HTTP 请求进出，做鉴权、CORS、CSRF、TraceId 注入。 | ① FastAPI `add_middleware` 按 **LIFO（后注册先执行）** 包裹，源码里最后注册的 `TraceMiddleware` 反而在最外层；② 对于 `StreamingResponse`（SSE 聊天流），Middleware 在响应头发出后即退出包装，无法拦截后续流式推送中途的业务事件；③ 鉴权失败后若涉及用户禁用，还会走独立 `AccountUnavailableError` 异常处理器。 |
| **`HandlerInterceptor` / Spring AOP** | LangChain / DeerFlow **Agent Middleware** | 在核心业务执行前后织入横切逻辑。 | **完全不在 HTTP 生命周期里！** 它运行在后台协程的 LangGraph 执行图内部：一次 HTTP 请求可能触发 10 轮“模型调用 + 工具调用”，每轮都会重走 `before_model` / `wrap_model_call` / `after_model` / `wrap_tool_call`；且 `after_model` 和 `after_agent` 是**逆序执行**（故 `ClarificationMiddleware` 必须排在列表最后才能最先抢占中断）；中间件还能返回 `Command` 改写图状态或暂停整个图等待人工输入。 |
| **Spring IoC Bean / `@Autowired`** | `app.state` 单例 + FastAPI `Depends(...)` | 提供共享服务实例给路由层使用。 | Python 没有全局代理 IoC 容器和自动 `@ComponentScan`。所有长生命周期单例都在 [`app/gateway/deps.py`](../../../../backend/app/gateway/deps.py) 的 `langgraph_runtime()` 中显式构造并挂在 `app.state`；`Depends()` 在**每次 HTTP 请求**重新调用函数解析上下文，而非启动期注入静态单例字段。 |
| **Java DTO + Bean Validation (`@Valid`)** | `Pydantic BaseModel` + `TypedDict` | 声明请求/响应数据结构并做入参校验。 | 切勿把 `TypedDict` 当成 DTO 校验器：`ThreadState` 等 `TypedDict` 在 Python 运行期只是普通 `dict`，不会自动校验字段类型或剔除多余字段；只有继承 `pydantic.BaseModel` 的模型才会执行运行期验证。 |
| **Spring `@Transactional`** | SQLAlchemy `async with session.begin():` | 保证多条 SQL 原子提交或异常回滚。 | ① 没有基于 AOP 动态代理的“方法注解自动传播事务”；② AIWP 严禁在 SQL 事务内做任何网络 I/O（LLM、MCP、外部业务 HTTP、WeKnora），否则长连接会迅速打光数据库线程池；③ 103 张 AIWP 表全部**无物理外键**，删改父子记录必须手工遵守固定锁序。 |
| **Java `ThreadLocal<T>`** | Python `contextvars.ContextVar` | 在同一执行链路中隐式传递用户/租户/追踪上下文。 | **在 `asyncio` 中绝对不能用 `threading.local()` 替代 `ThreadLocal`！** 因为成百上千个并发请求共享同一个 OS 线程上的事件循环，用 `threading.local()` 会导致用户 A 串到用户 B 的数据。必须使用 `ContextVar`。 |
| **`ExecutorService` / `CompletableFuture`** | `asyncio.create_task()` + `asyncio.to_thread()` + 独立子进程 | 把耗时操作放到后台异步执行。 | `asyncio.create_task()` **不新开线程**，只是在同一个事件循环里多一个协程；只有遇到同步阻塞库（如同步 SQL 驱动、本地文件压缩）才用 `asyncio.to_thread()` 进线程池；遇到重 CPU 或不可信/高内存操作（Excel 导出 `exports_worker.py`、Custom Connector `connector_worker`）则干脆起**独立操作系统进程或独立容器**，绕开 Python GIL 并做内存/安全隔离。 |
| **Java SPI / Spring Boot Starter** | `deerflow-extension-api` + `config.yaml -> plugins:` | 以插件形式向底座注入新路由、服务、拦截器和扩展点。 | AIWP **禁止自动扫描 classpath/site-packages**（安全边界：导入 Python 代码即获得 Gateway 权限），必须由运维在受控 `config.yaml -> plugins:` 显式登记，且每次增删插件必须重启 Gateway 才能生效。 |
