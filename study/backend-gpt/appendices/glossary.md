# 读代码时常用的中英文术语

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

遇到陌生词，先看第二列的问题，再点第三列。Java 对照只解释局部行为。

|中文与英文|在项目中解决什么问题|源码入口与类比边界|
|---|---|---|
|分发包 Distribution、导入包 Package|为什么装的是 deerflow-harness，代码却 import deerflow|[`pyproject.toml`](../../../../backend/packages/harness/pyproject.toml) 声明打包方式。类似构件坐标和包名的区别|
|模块 Module、动态导入 Dynamic import|怎样把 YAML 中的模块路径变成工具对象|[`resolvers.py · resolve_variable`](../../../../backend/packages/harness/deerflow/reflection/resolvers.py#L25) 和 [`resolvers.py · resolve_class`](../../../../backend/packages/harness/deerflow/reflection/resolvers.py#L73)。导入会运行顶层代码|
|类型标注 Type annotation|同一个 str 如何附带额外约束|[`ThreadId`](../../../../backend/packages/harness/deerflow/utils/thread_id.py#L33) 用 Annotated、长度、模式和校验器。普通标注仍需有人执行校验|
|装饰器 Decorator|权限和路由为什么写在函数上面|[`authz.py · require_permission`](../../../../backend/app/gateway/authz.py#L958) 包装可调用对象。与 Java 注解的使用感受相近，装饰器本身可以执行代码|
|数据模型 Schema|如何拒绝未知值并限定返回|[`run_models.py · RunCreateRequest`](../../../../backend/app/gateway/run_models.py#L29)、[`projects.py · ProjectResponse`](../../../../backend/app/gateway/routers/projects.py#L23)。类似 DTO 加字段验证，图状态另有合并机制|
|依赖注入 Dependency Injection|处理器如何拿到本次配置|[`projects.py · get_projects_config`](../../../../backend/app/gateway/routers/projects.py#L134) 用 Depends。app.state 和直接函数调用也能取依赖，但解析时机不同|
|应用生命周期 Lifespan|何时分配和释放连接|[`app.py · lifespan`](../../../../backend/app/gateway/app.py#L569)。yield 前准备，后面关停，异常时还需上下文清理|
|协程 Coroutine、任务 Task|调用 async def 为什么没立即跑起来|[`services.py · scoped_run_after_metadata`](../../../../backend/app/gateway/services.py#L2609) 返回协程对象，await 等待，create_task 交给事件循环，不等同线程池工作线程|
|异步生成器 Async generator|客户端如何持续收到帧|[`services.py · sse_consumer`](../../../../backend/app/gateway/services.py#L2860) 每次 yield 一帧，发帧后仍可等待|
|上下文管理器 Context manager|异常后谁归还连接|[`deps.py · langgraph_runtime`](../../../../backend/app/gateway/deps.py#L567) 的 AsyncExitStack。类似动态版 try-with-resources|
|上下文变量 ContextVar|并发时当前用户怎么传|[`user_context.py`](../../../../backend/packages/harness/deerflow/runtime/user_context.py)。有传播和恢复规则，不应把全局变量当用户会话|
|事务 Transaction|同意转派和调用外部系统能一起回滚吗|[`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 与 [`operations.py · execute`](../../../../backend/app/aiwp/business/operations.py#L719) 分阶段处理。远端调用有独立结果|
|主智能体 Lead agent|谁决定下一步是否使用工具|[`agent.py · assemble_lead_agent`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L878) 装出图，模型可提动作，代码控制范围|
|图 Graph、节点 Node|一条消息为什么能多次请求模型|[`worker.py · _stream_once`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1527) 执行 astream。模型、工具与控制分支可形成循环|
|状态 State、合并器 Reducer|不同节点同时更新字段怎么办|[`thread_state.py · ThreadState`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L374) 的 Annotated 字段指定合并逻辑|
|检查点 Checkpoint、保存器 Saver|对话中断后怎样继续|[`async_provider.py · make_checkpointer`](../../../../backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py#L220)。保存图进度，无法撤销外部事务|
|运行 Run、线程 Thread|为何一个聊天窗口有多条运行|[`model.py · RunRow`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L13) 用 thread_id 关联。Thread 在这里是会话标识|
|工具调用 Tool call、工具消息 ToolMessage|模型提出调用后怎样配对结果|[`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) 按工具调用 ID 回填，动态工具可由中间件执行|
|中间件 Middleware|为何工具尚未执行就返回问题|[`clarification_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/clarification_middleware.py) 可直接返回 Command 控制流|
|模型上下文协议 Model Context Protocol|怎样发现远端工具|[`client.py`](../../../../backend/packages/harness/deerflow/mcp/client.py) 和 [`tools.py`](../../../../backend/packages/harness/deerflow/mcp/tools.py) 负责连接与发现，用户权限另查|
|技能 Skill|如何提供可重用的操作指引|[`parser.py`](../../../../backend/packages/harness/deerflow/skills/parser.py) 解析技能资源，[`tool_policy.py`](../../../../backend/packages/harness/deerflow/skills/tool_policy.py) 处理工具规则|
|沙箱 Sandbox|如何隔离本次运行的文件视图|[`sandbox_provider.py · SandboxProvider`](../../../../backend/packages/harness/deerflow/sandbox/sandbox_provider.py#L15) 定义获取与释放，隔离强度由提供者决定|
|成果 Artifact|给用户的报告存在什么地方|[`present_file_tool.py`](../../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py) 登记路径，业务定位信息可能只保存 ID|
|服务器发送事件 Server-Sent Events|为什么响应已经开始还会失败|[`services.py · format_sse`](../../../../backend/app/gateway/services.py#L207) 序列化逐帧输出。浏览器 Live 使用另一种 WebSocket 协议|
|幂等 Idempotency|重复提交如何避免多执行一次|[`thread_runs.py · _scope_http_run_idempotency_key`](../../../../backend/app/gateway/routers/thread_runs.py#L101) 隔离调用者与线程，外部写仍需业务去重|
|租约 Lease|进程崩溃后谁能接管旧任务|[`sql.py · claim_queued_run`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/sql.py#L561)。拿到有期限的处理权，写回还要核对认领信息|
|检索增强生成 Retrieval-Augmented Generation|回答制度问题时证据从何而来|[`retrieval.py · KnowledgeRetrieval`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L414) 取受权片段。检索命中和最终论证质量需要分别判断|
|语义范围 Semantic scope|相同列名为什么有不同解释|[`repository.py · ensure_scope`](../../../../backend/app/aiwp/semantic/repository.py#L275) 管理与数据上下文有关的口径和版本|
|运行准入 Run admission|怎样阻止无权执行的请求进入图|[`run_policy.py · prepare_run_policies`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L79) 在运行开始前汇集扩展策略|
|可观测性 Observability|怎样区分模型慢、工具慢还是通知慢|[`trace_middleware.py`](../../../../backend/app/gateway/trace_middleware.py)、[`journal.py`](../../../../backend/packages/harness/deerflow/runtime/journal.py) 和独立交付记录串联证据|
