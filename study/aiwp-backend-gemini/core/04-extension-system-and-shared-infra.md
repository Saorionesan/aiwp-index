# 核心专题四：Python Extension 机制、双迁移链与共享基础设施

> [← 上一册：Gateway 启动与 HTTP 管道](./03-gateway-lifecycle-and-http-pipeline.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [业务专章 01：认证与隔离 →](../modules/01-auth-users-and-isolation.md)

理解 AIWP 后端最核心的架构理念是 **“扩展优先（Extension-First）”**：DeerFlow 提供通用的 Agent 执行内核与公开契约，而 AIWP 全部企业级业务（模型中心、数据源、Data Agent、语义引擎、业务系统中心、知识中心、Browser Governance、智能组织）**都以受信任 Python Extension 的形态挂载在底座之上**，而不是把业务逻辑硬编码进 `deerflow.*`。

---

## 1. 四层代码包与严格依赖方向

```mermaid
flowchart LR
    App["backend/app/gateway & channels & scheduler<br/>(应用宿主层 app.*)"] --> Harness["backend/packages/harness<br/>(deerflow-harness 2.1.0)"]
    App --> ExtAPI["backend/packages/extension-api<br/>(deerflow-extension-api 0.3.1)"]
    Harness --> ExtAPI
    AIWP["backend/app/aiwp/<br/>(AIWP 业务扩展套件)"] --> ExtAPI
    AIWP --> Harness
    AIWP --> Tabular["backend/packages/tabular<br/>(integerai-tabular 0.1.0)"]
    AIWP -.同仓受信任扩展按需复用.-> App
    IndExt["独立第三方/本地扩展<br/>(agent-teams / shared-opensandbox)"] --> ExtAPI
```

### 1.1 静态边界与 CI 门禁

- **硬约束**：[`backend/tests/test_harness_boundary.py`](../../../../backend/tests/test_harness_boundary.py#L1-L46) 使用 Python `ast` 静态扫描 `packages/harness/deerflow/` 下所有 `.py` 文件，**只要发现任何 `import app.` 或 `from app.` 语句立即失败**。
- **反方向如何通信（回调 / 依赖注入）**：
  - `Harness` 定义抽象协议（如 `HostModelRuntime`、`InteractiveOAuthTokenProvider`、`McpTaskSubmitter`、`SubagentBatchSubmitter`）或公开契约（`deerflow-extension-api`）。
  - `App` / `AIWP` 在启动或每次 Run 准入时，将具体实现注入 `app.state`、`AppConfig._host_model_runtime`（`PrivateAttr`）或运行时钩子表。
  - 这与 Java 中 `core-api` 定义 SPI 接口、`app` 通过 Spring DI 注入实现完全一致。

### 1.2 三种容易混淆的“扩展”

| 名称 | 本质 | 配置位置 | 安全边界 |
| --- | --- | --- | --- |
| **Skill** | 提示词手册 + 可选脚本资源包 | 文件系统 `skills/` + `extensions_config.json`（API 可改启停） | 经 `skillscan` 静态+LLM 扫描；沙箱隔离投影；受 `allowed-tools` 收敛 |
| **MCP Server** | 外部工具协议服务端 | `extensions_config.json` / 个人 MCP 配置 / 业务系统中心 | 进程/网络隔离；业务中心托管连接优先屏蔽同名原生 MCP |
| **Python Extension** | 在 Gateway 进程内直接 `import` 并执行的 Python 代码包 | **仅限运维只读 `config.yaml -> plugins:`**（绝不放入 API 可写的 `extensions_config.json`） | 拥有 Gateway 进程权限；须来自可信源；安装/启停后必须重启 Gateway |

---

## 2. `deerflow-extension-api` v0.3.1 完整契约全景

[`backend/packages/extension-api/deerflow_extension_api/`](../../../../backend/packages/extension-api/deerflow_extension_api/) 零外部依赖（仅用 Python 标准库），由 **21 个契约模块**构成，覆盖从 HTTP 路由到浏览器/沙箱底层接管的全部扩展点：

| 类别 | 契约模块 | 核心类型 / 能力 | 典型使用者 |
| --- | --- | --- | --- |
| **核心注册与生命周期** | `contracts.py`, `state.py` | `ExtensionRegistry`、`ExtensionService`（`start(deps)`/`stop()`）、`ExtensionRuntimeDeps`（注入 `app_store`、`policy`、`session_factory`、`run_evidence_reader`、`resume_thread_interrupt`）、`TaskLifecycleContributor`、`SystemModelCallObserver`、`ExtensionData` | 全部扩展（含 AIWP 全部 11 个 Service） |
| **身份与管理鉴权** | `auth.py` | `ExtensionPrincipal`、`resolve_principal`、`require_admin`、`require_plugin_management` | 独立扩展与 AIWP 路由（屏蔽 PAT admin 能力） |
| **Run 强失败准入** | `run_admission.py` | `RunAdmissionPolicy`（`prepare`/`committed`/`started`/`finished`/`delegate`/`thread_deleted`/`account_disabled`/`session_ended`）、`RunPolicy`（`memory_write_allowed`/`external_tracing_allowed`/`host_token_budget_allowed`/`capability`/`agent_profile`）、`RuntimeAgentProfile` | **Data Agent、Business Center、Knowledge Center、Browser Handoff、Organization** |
| **Agent Middleware 织入** | `placement.py`, `assembly.py`, `compaction.py`, `provenance.py`, `release.py`, `runtime_bridge.py` | `Placement`（`TOOL_VISIBLE`/`MODEL_LOGICAL`/`STANDARD`/`MODEL_PHYSICAL`/`TOOL_RAW`）、`AgentScope`、`MiddlewarePlacement`、`AgentAssemblyDescriptor`、`ContextCompactionObserver`、`MessageProvenance`、`record_scheduled_tool_call` | AIWP 各域 Middleware、`agent-teams` |
| **宿主受控能力** | `model_invocation.py`, `agent_runs.py`, `run_evidence.py`, `conversation_metrics.py` | `ModelInvoker`（运维 `host_access` 授权的逻辑角色调用，**非 BYOK**）、`AgentRuns`（请求/进程绑定句柄，**不可持久化跨重启**）、`RunEvidenceReader`、`ConversationMetricsReader` | `conversation_metrics`、全栈插件、`agent-teams` |
| **全栈插件与设置** | `plugins.py`, `settings.py` | `PluginContribution`、`BackendAction`、`ModelTool`、`BrowserAssets`/`BrowserModule`、`SettingsContribution` | `deerflow-extension-agent-teams`、`bookmarks` |
| **Browser & Sandbox 治理** | `browser_authority.py`, `browser_continuity.py`, `browser_governance.py`, `browser_runtime.py`, `sandbox_recovery.py` | `BrowserAuthority`、`RuntimeDispatchGate`、`BrowserGovernanceHook`、`BrowserContinuityHook`、`BrowserRuntimeResolver`、`SandboxRecoveryHook` | **AIWP `browser_governance` + `shared-opensandbox`** |

---

## 3. 实战解剖：`app.aiwp.extension:install` 如何把业务织入底座

以仓库中最核心的真实扩展入口 [`backend/app/aiwp/extension.py::install(registry, config)`](../../../../backend/app/aiwp/extension.py#L7-L98) 为例，完整展示一次业务模块从配置到挂载的 6 个步骤：

1. **配置声明（`config.yaml -> plugins:`）**：运维配置 `use: app.aiwp.extension:install`、`table_prefix: aiwp_`、`enabled: true`，并在 `config:` 下按子域分块填写 `data_sources`、`semantic`、`business_center`、`knowledge_center`、`browser_governance`、`organization` 及核心模型配置。
2. **故障隔离解析**：`install()` 先将各子域配置 `pop()` 出来，各自独立执行 Pydantic 校验；即使 `data_sources` 或 `semantic` 写错了一个配置项，也只把该子服务标为 `config_error=True`（返回 503），**绝不会拖垮核心聊天与模型服务**。
3. **注册启动前迁移钩子**：若 `auto_migrate: true`，调用 `registry.startup(migrate_on_startup)`。Gateway 在 `langgraph_runtime()` 中先于所有扩展 `service.start()` 执行它，保证业务服务启动时表结构已就绪。
4. **注册服务、路由、准入策略与中间件**：
   - `registry.service(...)`：注册 `DataSourceService`、`DataAgentService`、`ModelProviderService`、`SemanticService`、`McpInteractiveOAuthService`、`BusinessService`、`BrowserGovernanceService`、`KnowledgeCenterService`、`OrganizationService`（共 9–11 个服务，由宿主按注册序启动、逆序带超时排空停止）。
   - `registry.run_admission(...)`：注册 5 个 fail-closed 准入策略（Data、Business、Knowledge、Browser Handoff、Organization）。
   - `registry.middlewares(...)`：按开关注册对应的 `AgentMiddleware` 贡献者，在 `compose_with_extensions()` 中被包装进 `IsolatedMiddleware` 并校验 `ordering.py` 硬顺序约束。
   - `registry.routers([...])`：**严格传入普通 `APIRouter`**（禁止先 `include_router()` 合并再传入，因为合并会附带 lifespan 被宿主拒绝）。
5. **宿主路由挂载**：`create_app()` 末尾调用 `include_contributed_routers()`，检查路由无冲突、无越权路径后挂载到 FastAPI。
6. **服务启动注入**：`langgraph_runtime()` 调用 `start_services()` 把 `ExtensionRuntimeDeps`（含数据库连接、事件读取器、`resume_thread_interrupt` 回调等）传给每个扩展服务，由服务拉起各自的后台协程 Worker（如模型探测池、业务写执行器、知识上传 Worker、语义编译/向量 Worker、智能组织调度器等）。

---

## 4. 双持久化与双 Alembic 迁移链架构

本项目存在**两条完全独立、互不干扰的 SQLAlchemy `Base` 与 Alembic 迁移链**，再加上 LangGraph 自带的 Checkpointer/Store 表，共三组数据库表共存于同一 PostgreSQL 实例中：

| 迁移链 / 归属 | 版本表名 | 当前修订数与 HEAD | 维护位置 | 升级方式 |
| --- | --- | --- | --- | --- |
| **宿主 DeerFlow 链**（29 张 ORM 表） | `alembic_version` | 44 个修订脚本（`0001_baseline` – `0042_user_last_login`，含 `0019`/`0023` 两对同号脚本） | [`deerflow/persistence/migrations/versions/`](../../../../backend/packages/harness/deerflow/persistence/migrations/versions/) | Gateway 启动时 `bootstrap_schema()` 自动引导/升级（PG 咨询锁 `0x0DEE_12F1_0BEE_3682`）；开发用 `make migrate-rev` |
| **AIWP 业务链**（103 张 ORM 表 + 1 序列 + `pgvector` HNSW 索引） | `aiwp_alembic_version` | 24 个修订（`aiwp_0001_model_providers` – `aiwp_0024_semantic_continuation`） | [`app/aiwp/persistence/migrations/versions/`](../../../../backend/app/aiwp/persistence/migrations/versions/) | 两种受控路径（复用同一执行器 `migrate()` + PG 事务锁 `714150001`）：① 运维手工执行 `python -m app.aiwp.persistence.cli --config ... upgrade head`；② 插件配 `auto_migrate: true` 时在启动钩子升级（**仅限 PostgreSQL**） |
| **LangGraph Checkpointer & Store 表** | 框架自有管理 | 随 `langgraph-checkpoint-postgres` / `-sqlite` 版本 | 第三方包 `AsyncPostgresSaver` / `AsyncPostgresStore` | `make_checkpointer()` / `make_store()` 启动时执行 `.setup()` |

### 核心数据库设计原则（与传统 Java CRUD 项目的关键差异）

1. **`table_prefix: aiwp_` 防误删隔离**：宿主 Alembic 的 `include_object` 会排除插件声明的 `table_prefix`（`aiwp_*`），AIWP 的 [`schema_filter.py`](../../../../backend/app/aiwp/persistence/schema_filter.py) 反过来只包含 `aiwp_*`，确保双方执行 `--autogenerate` 时**永远不会互相误删对方或 LangGraph 的表**。
2. **新增业务表一律禁止物理外键（逻辑关联 + 一致锁序）**：所有 103 张 AIWP 业务表均无数据库级 `FOREIGN KEY` 或级联删除（由单元测试强制锁定），引用完整性改由业务 Repository 按严格锁序（如 `source -> context -> scope`、`thread -> source -> run`）在短事务内维护，并把网络 I/O 彻底移出 SQL 事务之外。
3. **按域独立 `schema_ready(engine, feature)` 门禁**：[`app/aiwp/persistence/database.py`](../../../../backend/app/aiwp/persistence/database.py#L232-L301) 为 15 个功能域维护显式表/列/索引/序列清单与 TTL 缓存（就绪 5s / 未就绪 1s）；若数据库未升级到某模块所需版本（如 `business_center` 缺 `aiwp_0016`、`semantic_engine` 缺 `aiwp_0024` 或 `pgvector`），仅该功能模块 fail-closed 返回 503，不影响其他已就绪模块。
4. **PostgreSQL 成为 AIWP 业务事实基线**：按 [`backend/AGENTS.md:187-189`](../../../../backend/AGENTS.md#L187-L189)，后续新增后端功能均以 PostgreSQL 为开发与验收基线；其中 `business_center`、`knowledge_center`、`mcp_oauth`、`organization`、`browser_use`、`semantic_engine` 均在代码中明确要求 PostgreSQL。

---

## 5. 配置解析优先级、热重载边界与共享基础设施

### 5.1 配置文件解析优先级

[`AppConfig.resolve_config_path()`](../../../../backend/packages/harness/deerflow/config/app_config.py#L470-L498) 严格按以下顺序查找主配置（`AIWP_*` 环境变量优先于兼容的 `DEER_FLOW_*`）：

1. 显式传入的 `config_path` 参数（不存在直接抛 `FileNotFoundError`，不静默回退）。
2. 环境变量 `AIWP_CONFIG_PATH` / `DEER_FLOW_CONFIG_PATH`（不存在同样直接报错）。
3. 项目根目录 `<project_root>/config.yaml`（`AIWP_PROJECT_ROOT` 或当前工作目录）。
4. 历史兼容路径：`backend/config.yaml` → `<repo_root>/config.yaml`。

配置值支持 `$ENV_VAR` 占位符展开（`about_deployment_badge` 例外），随后合并根目录 `extensions_config.json`（其中 `config.yaml` 的 `extensions:` 段优先级更高），最终再叠加旧 `ManagedModelStore` 或 AIWP `RuntimeView`。

### 5.2 热重载 vs 必须重启边界（`STARTUP_ONLY_FIELDS`）

修改 `config.yaml` 后，`get_app_config()` 会通过文件签名自动重新读取最新配置，但**并不意味着已经创建好的连接池或后台 Worker 会自动重建**！精确边界由 [`backend/packages/harness/deerflow/config/reload_boundary.py`](../../../../backend/packages/harness/deerflow/config/reload_boundary.py#L45-L105) 中的 **21 个 `STARTUP_ONLY_FIELDS`** 锁定：

- **必须重启 Gateway 才生效（21 项）**：`plugins`、`database`、`checkpointer`、`run_events`、`agent_storage`、`stream_bridge`、`sandbox`、`skills.container_path`、`log_level`、`logging`、`channels`、`channel_connections`、`scheduler`（**特例**：`scheduler.recursion_limit` 每次派发实时读取，无需重启）、`mcp_oauth`、`mcp_tasks`、`subagent_runtime`、`subagent_batches`、`deployment`、`run_ownership`、`dedupe_storage`、`auth.local.throttle_storage`。此外 `llm_call.max_concurrent_calls` 与模型 `request_admission` 分组策略也在首次使用时冻结。
- **支持热更新（下次请求或新 Run 装配生效）**：模型非基础设施参数、提示词与摘要/标题配置、工具开关、`loop_detection`、`token_budget`、`read_before_write`、`recursion_limit`/`max_recursion_limit`、登录失败阈值（`max_login_attempts`/`lockout_seconds`）等。

### 5.3 共享基础设施与 `integerai-tabular`

- **专用非阻塞线程池**：文件系统操作走 [`deerflow/utils/file_io.py::run_file_io`](../../../../backend/packages/harness/deerflow/utils/file_io.py)（保留 `ContextVar` 且防重入死锁），Agent/MCP 工具装配走 [`deerflow/utils/assembly_io.py::run_assembly`](../../../../backend/packages/harness/deerflow/utils/assembly_io.py)（默认 8 线程，30 秒饥饿告警），确保同步库与磁盘 I/O 不卡死 FastAPI 主事件循环（并由 `make test-blocking-io` 的 Blockbuster 套件严格检测）。
- **表格安全共享包 [`integerai-tabular`](../../../../backend/packages/tabular/integerai_tabular/__init__.py)**（仅 64 行，依赖 `openpyxl==3.1.5`）：被 Data Agent 独立导出进程（`exports.py`）、Business Center CSV 导出（`router.py`）、Browser Governance BI CSV 校验（`site_adapters.py`）和 Sandbox 分析脚本共同复用：
  - `csv_cell(value, logical_type)`：对非信任数值列中以 `=`、`+`、`-`、`@` 或前导控制/制表符开头的字符串加单引号 `'` 中和 Excel 公式注入，同时放行合法负数。
  - `xlsx_value()` / `excel_cell()`：强制将超过 15 位有效数字的大整数/高精度小数转为文本单元格（防止 Excel IEEE-754 精度截断丢失订单号/身份证号），并拒绝超过 32,767 UTF-16 码元或含非法 XML 控制字符的单元格。
- **健康与就绪探针（[`app/gateway/health.py`](../../../../backend/app/gateway/health.py#L347-L418)）**：
  - `GET /health`：纯存活检查（永远 200）。
  - `GET /health/ready`：在 3 秒总截止时间内并发探测 `database`、`checkpointer`、`stream_bridge`（三项为门禁项，任一不可达返回 `503 degraded`）与 `provisioner`（仅展示不门禁），并通过每事件循环锁 `_PROBE_GATES` 防止公开探针被高频探测打爆连接池。
