# 从扩展声明追到每次运行

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

为什么模型中心能在同一个 Gateway 提供路由，Harness 却不用导入 AIWP 的服务？看谁保管对象。Python 扩展把函数和对象交给宿主的注册表，宿主在恰当时机回调。

## 安装和运行是两次选择

[`pyproject.toml`](../../../../backend/pyproject.toml) 的 workspace、path source 和依赖组解决“能否 import”。[`manager.py · ExtensionManager`](../../../../backend/packages/harness/deerflow/extensions/manager.py#L146) 处理安装源与配置变更。[`loader.py · ExtensionSpec`](../../../../backend/packages/harness/deerflow/extensions/loader.py#L29) 的 use、enabled、required 等决定“这个应用加载谁”。[`插件样例`](../../../../config.example.yaml#L3592) 整段以注释给出。单靠样例不能证明 AIWP 已在某台机器启用。

1. [`app.py · create_app`](../../../../backend/app/gateway/app.py#L991) 调用 [`loader.py · load_extensions`](../../../../backend/packages/harness/deerflow/extensions/loader.py#L152)，按配置解析入口、检查契约并记录诊断。[`registry.py · ExtensionRegistry`](../../../../backend/packages/harness/deerflow/extensions/registry.py#L76) 记录贡献来自哪个安装项，支持标记、回退和构建结果。必需项加载失败会阻断启动。诊断需区分导入失败、路由挂载失败与服务启动失败。
2. [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 是仓内 App 的入口，传入 registry 和配置字典。它把 data_sources.agent、semantic、business_center、knowledge_center 等拆出，再校验模型部分。数据源配置异常可得到带 config_error 的服务，避免把模型配置一起丢弃。[`config.py · require_aiwp_declaration`](../../../../backend/app/aiwp/config.py#L115) 在需要表归属声明的路径要求唯一启用项及 `aiwp_` 前缀。
3. [`gateway.py · include_contributed_routers`](../../../../backend/packages/harness/deerflow/extensions/gateway.py#L530) 负责挂载，不能把自定义 lifespan 混进贡献路由。[`gateway.py · start_services`](../../../../backend/packages/harness/deerflow/extensions/gateway.py#L579) 先 await startup_hooks，失败抛出。随后给服务传 `ExtensionRuntimeDeps`，包括 app_store、策略、会话工厂、运行证据读取与恢复回调。普通服务启动异常可记诊断后继续，尝试过的服务仍需 [`停止`](../../../../backend/packages/harness/deerflow/extensions/gateway.py#L632)。
4. 请求相关的身份、指标、证据和 AgentRuns 由 [`宿主解析器`](../../../../backend/app/gateway/app.py#L1177) 按 request 交付。[`agent_runs.py`](../../../../backend/packages/extension-api/deerflow_extension_api/agent_runs.py) 是公开语义，[`extension_agent_runs.py`](../../../../backend/app/gateway/extension_agent_runs.py) 是宿主实现。不要把一次请求拿到的对象存为定时任务凭据。

## 四种扩展接口的使用时刻

|想做的事|契约和调用点|例子及影响|
|---|---|---|
|新增资源接口与长驻服务|[`contracts.py`](../../../../backend/packages/extension-api/deerflow_extension_api/contracts.py) → [`registry.py · routers`](../../../../backend/packages/harness/deerflow/extensions/registry.py#L198)、[`registry.py · service`](../../../../backend/packages/harness/deerflow/extensions/registry.py#L193)|[`extension.py · install`](../../../../backend/app/aiwp/knowledge_center/extension.py#L11) 让 HTTP 和运行中间件共享同一服务|
|在运行前决定可用能力|[`run_admission.py`](../../../../backend/packages/extension-api/deerflow_extension_api/run_admission.py) → [`run_policy.py · prepare_run_policies`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L79)|[`admission.py · DataRunAdmission`](../../../../backend/app/aiwp/data_agent/admission.py#L38) 读取真实主体和意图，失败可以在创建任务前返回|
|向模型或工具加入行为|[`placement.py`](../../../../backend/packages/extension-api/deerflow_extension_api/placement.py) → [`stack.py · compose_with_extensions`](../../../../backend/packages/harness/deerflow/extensions/stack.py#L134)|[`runtime.py · BusinessToolsContributor`](../../../../backend/app/aiwp/business/runtime.py#L733) 贡献钩子。宿主按位置和范围组合并检查顺序|
|只观察生命周期|[`notify.py · notify_task_start`](../../../../backend/packages/harness/deerflow/extensions/notify.py#L319)、[`notify.py · notify_task_stop`](../../../../backend/packages/harness/deerflow/extensions/notify.py#L339)、[`notify.py · notify_agent_assembled`](../../../../backend/packages/harness/deerflow/extensions/notify.py#L72)|独立于 HTTP 响应。还可订阅系统模型调用、压缩等，观察回调没有业务执行权|

运行策略每个 prepare 有 10 秒超时。返回 None 表示本项不贡献，其他结果必须满足 RunPolicy。明确拒绝保留 RunAdmissionError，非预期错误转 `503 run_policy_unavailable`。[`run_policy.py · RunPolicyBundle`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L29) 对记忆写入、外部追踪和宿主预算许可取 all，按照 namespace 取具体能力，子 Agent 只接受有 delegate 实现且实际返回的能力。committed、started 顺序回调，finished 逆序回调。调用点见 [运行线](runtime.md)。

## 以数据分析为例画出连接

```mermaid
flowchart LR
  I[AIWP install] --> D[DataSourceService]
  I --> A[DataAgentService]
  A --> D
  I --> M[ModelProviderService]
  I --> S[SemanticService]
  S --> M
  S --> D
  S --> A
  G[Gateway] --> P[DataRunAdmission]
  P --> A
  R[路由或本轮工具] --> A
```

箭头表示构造或使用。`agent.semantic = data_sources.semantic = semantic` 是创建后的回填，图略去回边。路由注册与 DataToolsContributor 的条件不同，工具贡献要求 agent.config.enabled 且无配置错误。[`extension.py`](../../../../backend/app/aiwp/organization/extension.py) 和 [`extension.py`](../../../../backend/app/aiwp/browser_governance/extension.py) 还要看父入口是否调用它们。具体读 [Data Agent](../modules/data-agent.md)。

新模块先找 [`公开契约`](../../../../backend/packages/extension-api/deerflow_extension_api/contracts.py) 能否表达，宿主依赖留在 Gateway。[`test_harness_boundary.py`](../../../../backend/tests/test_harness_boundary.py) 检查包方向，[`test_extension_api_surface.py`](../../../../backend/tests/test_extension_api_surface.py)、[`test_extension_loader.py`](../../../../backend/tests/test_extension_loader.py)、[`test_extension_ordering.py`](../../../../backend/tests/test_extension_ordering.py) 与 [`test_extension_service_stop_budget.py`](../../../../backend/tests/test_extension_service_stop_budget.py) 分别观察公开接口、装载、组合和关停。检查某个扩展能否独立分发时要实查 imports。`app.aiwp` 本身是仓内包，使用扩展入口并不自动具备脱离 App 安装的能力。
