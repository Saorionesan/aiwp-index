# Gateway 从导入到关停

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

同事发现 `/health` 返回了 200，却无法创建计划。先把三个问题分开问。谁挂了这个地址？它需要的对象建好了吗？负责处理任务的循环启动了吗？三处证据分别在 [`app.py · create_app`](../../../../backend/app/gateway/app.py#L991)、[`deps.py · langgraph_runtime`](../../../../backend/app/gateway/deps.py#L567) 和 [`app.py · lifespan`](../../../../backend/app/gateway/app.py#L569)。

## 一次进程启动

```mermaid
flowchart TD
  U[Uvicorn 导入 app] --> A[create_app]
  A --> X[设置宿主解析器并加载插件]
  X --> R[内置路由与贡献路由]
  R --> L[lifespan 读取启动快照]
  L --> V[验证部署与数据库配置]
  V --> S[桥接器 引擎 检查点 Store]
  S --> E[Run 仓储与事件库 扩展启动钩子及服务]
  E --> M[线程仓储 RunManager 孤儿恢复]
  M --> W[管理员 回收 调度 渠道 长任务 批量任务]
  W --> Y[yield 开始接受请求]
  Y --> Z[停止应用服务 排空运行 退出资源栈]
```

箭头是正常路径的先后顺序。图中折叠了可选预热与异常分支，进程每启动一次就有自己的这一套对象。

1. 根目录 [`serve.sh`](../../../../scripts/serve.sh#L265) 切入 backend，用 `uv run --no-sync` 拉起 Uvicorn。[`模块 dev`](../../../../backend/Makefile#L10) 使用 `uv run --locked`。`app.gateway.app:app` 前半是可导入模块，后半是末尾 `app = create_app()` 的对象。可把导入阶段类比为 Spring 注册控制器。多个 Worker 会各自导入，Python 模块全局变量只在本进程共享。
2. [`读取 plugins`](../../../../backend/app/gateway/app.py#L1233) 在构造期完成。这里显式处理缺文件的情况，允许构造无扩展实例，实际生命周期仍会读配置。必需插件加载错误向上抛出。内置路由显式 include，GitHub 还有 `is_route_enabled` 分支，最后才 [`检查并挂载贡献路由`](../../../../backend/packages/harness/deerflow/extensions/gateway.py#L530)。
3. [`app.py · lifespan`](../../../../backend/app/gateway/app.py#L569) 加载 AppConfig、并发上限、日志、浏览器运行条件和公开技能投影。配置错误被包装为 RuntimeError。追踪初始化、记忆预热有独立容错，预热失败和应用启动失败要分开看。随后进入个人 MCP 权限、运行时和工作区文件三个异步上下文。
4. [`deps.py · langgraph_runtime`](../../../../backend/app/gateway/deps.py#L567) 先检查多进程、Agent 存储、登录限制与记忆索引，再使用 `AsyncExitStack`。它像可动态增加资源的 try-with-resources。注册清理后再初始化，后续一步抛异常时，已进入的上下文仍会退出。先建桥、引擎、Checkpointer 和 Store，按 session factory 是否存在分流到 SQL 或内存 RunStore。事件读者交给 [`gateway.py · start_services`](../../../../backend/packages/harness/deerflow/extensions/gateway.py#L579)。服务启动阶段不要假定后面才绑定的 `app.state.run_manager` 已可访问。
5. 创建线程、指标、项目、计划、MCP 与批次仓储，建立 [`manager.py · RunManager`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L289)。启动恢复先处理过期在途记录、清理遗留流并校准线程投影，绑定组织宿主，进入心跳管理。[`app.py · _ensure_admin_user`](../../../../backend/app/gateway/app.py#L173) 与回收任务随后运行。
6. 仓储存在时即使 scheduler 关闭，仍可能进入 `start_maintenance`。启用调度时启动异常会重抛。渠道启动有独立异常处理。MCP 任务会验证配置并注册普通驱动，开关打开才安装提交器。显式启用批次却无仓储会抛 RuntimeError。查 [`批次检查`](../../../../backend/app/gateway/app.py#L829)。
7. 正常关停从 `yield` 后继续，收回回收任务、OIDC、通知与渠道，停止调度、批次和 MCP 等服务。进入 [`排空 Run`](../../../../backend/app/gateway/deps.py#L337)、恢复清理、服务退出与资源栈回收。[`app.py · _runtime_with_mcp_pool_shutdown`](../../../../backend/app/gateway/app.py#L542) 单独处理连接池。显式 stop 顺序要读调用处，只有栈中资源保证按注册逆序退出。强制杀进程可能绕过这些动作。

## 两种入口怎样分开

真实摘录，来自 [`projects.py · get_project`](../../../../backend/app/gateway/routers/projects.py#L149)。

```python
row = await get_project_repo(request).get(project_id)
if row is None:
    raise _not_found()
```

`GET /api/projects/{project_id}` 通过权限装饰器后取得仓储，[`ProjectRepository.get`](../../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L88) 从当前身份解析 user_id，在 `async with self._sf()` 中按主键查 ProjectRow，再比较所有者。有用户范围时，查无此行和行属于别人都返回 None。正常结果经 `_to_response` 限定字段。这里打开会话只读，没有触发推理或新建 Run。

相邻的 [`projects.py · get_projects_config`](../../../../backend/app/gateway/routers/projects.py#L134) 用 `Depends(get_config)` 声明依赖。FastAPI 在一次请求内解析参数和依赖，[`deps.py · get_config`](../../../../backend/app/gateway/deps.py#L530) 负责提供配置。普通的 `get_project_repo(request)` 则是函数自己调用。二者都能取状态，只有前者由框架解析。Pydantic 的类型标注与校验器共同构成请求 DTO，普通 Python 函数签名中的标注本身不会强制执行。

|观察面|项目查询|[`流式聊天`](../../../../backend/app/gateway/routers/thread_runs.py#L982)|
|---|---|---|
|路由入口|装饰器要求项目权限|runs/create 并检查已有线程归属|
|主要异步等待|数据库取行|接纳完成后返回 StreamingResponse|
|响应写出时|已持有 DTO|迭代器还会等待桥上的事件|
|请求离开后|会话上下文已退出|是否取消取决于连接角色、配置和运行状态|

## 三种拦截发生在哪一层

- HTTP 层关注整次 ASGI 请求。[`应用装配`](../../../../backend/app/gateway/app.py#L1098) 从 Auth、CSRF、条件 CORS 到 OAuth 响应处理与 Trace。按用户中间件外包关系，请求先经最后加入的 Trace。这里先区分公共路径、身份与请求来源。参见 [`auth_middleware.py · dispatch`](../../../../backend/app/gateway/auth_middleware.py#L92)、[`csrf_middleware.py`](../../../../backend/app/gateway/csrf_middleware.py)。
- 端点层的装饰器、Depends、参数模型决定具体资源能不能读、请求体是否有效。路由内仍会查所有者。参见 [身份分册](../modules/identity.md)。
- 图中的 Agent Middleware 能看到消息和工具调用，一轮 HTTP 可能走多轮模型钩子。计划等入口也能触发它。它拿不到普通项目 GET 的控制权。参见 [装配过程](agent.md)。

第一次调试先在 [`就绪路由`](../../../../backend/app/gateway/app.py#L1389) 对照 [`health.py`](../../../../backend/app/gateway/health.py)，再看服务对象和具体开关。回归入口为 [`test_gateway_startup.py`](../../../../backend/tests/test_gateway_startup.py)、[`test_gateway_lifespan_shutdown.py`](../../../../backend/tests/test_gateway_lifespan_shutdown.py)、[`test_gateway_runtime_cleanup.py`](../../../../backend/tests/test_gateway_runtime_cleanup.py) 与 [`test_projects_router.py`](../../../../backend/tests/test_projects_router.py)。
