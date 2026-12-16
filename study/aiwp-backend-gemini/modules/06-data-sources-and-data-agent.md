# 业务模块 06：数据源管理（D1）、Data Agent（D2/D3/V2）与业务上下文

> [← 上一章：知识中心与 RAG](./05-knowledge-center-and-rag.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：Data Agent 语义引擎 →](./07-semantic-engine.md)

**真实用户动作开场**：数据分析师在“数据源”页面接入企业生产订单 PostgreSQL 只读库（并在分析策略里把身份证号、手机号列标为 `hidden_columns`，还上传了一份《2026 销售指标口径说明.docx》作为业务上下文）；业务经理在聊天窗口绑定该数据库上下文并提问：“分析今年各区域复购率变化，生成带图表的报告并提供 Excel 导出。”后端先冻结本轮可见表/列与口径文档，在只读 AST 护栏下执行 SQL，把全量结果私密落盘到 Sandbox `.private` CSV 供 Python 画图，最终通过独立可终止子进程输出防公式注入的 Excel 表格。

---

## 1. 职责与边界

- **解决什么问题**：打通“**数据源安全连接与手工查询（D1）→ 分析上下文扫描/隐藏列/线程绑定与 Agent 受控 Text2SQL（D2 / V2 Phase 1）→ 业务口径文档注入与可核验收据（DBC）→ 沙箱 Python 深度分析、交付清单校验与独立子进程安全导出（D3）**”的完整数据智能管道。
- **核心区分——“数据库查询分析” vs “上传文件分析”**：
  - **上传文件分析**（Excel/CSV 直接上传到 `/api/threads/{tid}/uploads`）：无需开启 D1/D2；文件进入线程 `uploads/` 经 `markitdown` 转大纲，由 Sandbox Python 读取分析后写入 `outputs/` 并调 `present_files`（若开启 D3，`delivery_publication.py` 也会在零库分析时规范化其 `AnalysisManifest`）。
  - **数据库查询分析**（本模块 + 语义引擎）：需开启 `data_sources` 与 `data_sources.agent`；数据从外部关系库（PG/MySQL/Oracle/上传的 SQLite）经 SQLGlot 策略与只读会话安全取回，原值落盘到 Sandbox `.private/.data-agent-inputs/{query_id}.csv`（**禁止直接暴露下载**），可信元信息写进受控线程目录 `data-agent-publications/{query_id}.json`，最终由独立导出进程做单元格公式中和后交付。
- **谁使用**：`admin`/`business_admin`（管理共享数据源、分析上下文、隐藏列与业务上下文包）、普通员工（管理个人私有数据源/上传 SQLite、在交互聊天中绑定最多 3 个数据库进行分析与导出）、智能组织岗位（通过共享已扫描上下文与组织路由执行分析）。
- **依赖哪些模块**：PostgreSQL/SQLite 控制库（`aiwp_0003`–`0006` + `0012` 路由表）、4 种源库驱动（`psycopg`、`pymysql`、`oracledb==26.0.1`、`sqlite3`）、`sqlglot==30.23.0`、共享包 `integerai-tabular`、支持线程共享挂载的 Sandbox Provider（`uses_thread_data_mounts=True`）、可选语义引擎（见 [下一章](./07-semantic-engine.md)）。

---

## 2. 代码地图与首处断点

| 子域 | 关键目录与文件 | 核心类 / 函数 |
| --- | --- | --- |
| **D1 数据源与 SQL 执行** | [`app/aiwp/data_sources/`](../../../../backend/app/aiwp/data_sources/)：`config.py`, `models.py`, `connectors.py`, `sql.py`, `sql_metadata.py`, `sql_policy.v1.json`, `oracle_transport.py`, `network.py`, `routing.py`, `storage.py`, `repository.py`, `service.py`, `router.py`, `query_timing.py` | `DataSourceService`、`Connector`（4 方言）、`sql_policy.v1.json`、`OrganizationQueryRoute`（PG 会话锁 `714150003` / 预算锁 `714150004`）、18 个路由 |
| **D2/V2 Data Agent 运行时** | [`app/aiwp/data_agent/`](../../../../backend/app/aiwp/data_agent/)：`admission.py`, `config.py`, `models.py`, `repository.py`, `service.py`, `tools.py`, `sql.py`, `query_policy.py`, `run_guardrail.py`, `error_classifier.py`, `v2_prompt.py`, `submission.py`, `learning.py`, `router.py` | `DataRunAdmission`、`DataRunCapability`、`DataToolsMiddleware`、`RunGuardrailState`、6 个 Agent 工具、17 个路由 |
| **D3 交付、发布与安全导出** | `publication.py`, `delivery.py`, `delivery_publication.py`, `exports.py`, `exports_worker.py`, `result_types.py`, [`packages/tabular/integerai_tabular/__init__.py`](../../../../backend/packages/tabular/integerai_tabular/__init__.py) | `ThreadPublication`、`prepare_delivery_manifests()`、`DataExports` + 独立子进程 `exports_worker`、`csv_cell()` / `excel_cell()` |
| **业务上下文（DBC）** | [`app/aiwp/data_agent/business_context/`](../../../../backend/app/aiwp/data_agent/business_context/)：`models.py`, `repository.py`, `service.py`, `files.py`, `storage.py`, `content.py`, `runtime.py`, `router.py` | `BusinessContextService`、`BusinessContextRuntime`（`prepare`/`inject`/`record`/`require_query`）、12 个路由 |

> **第一处值得打断点的位置**：[`app/aiwp/data_agent/admission.py::DataRunAdmission._prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52) 与 [`app/aiwp/data_agent/tools.py::DataToolsMiddleware.awrap_tool_call`](../../../../backend/app/aiwp/data_agent/tools.py#L587)。  
> **原因**：前者决定本次 Run 是否获准进入数据分析（是否强制 `session + lead_agent`、是否激活 `v2_tier_a` 与语义融合、是否禁用长期记忆和外部追踪）；后者拦截全部数据工具与 `present_files` 交付清单，是预算、校验与业务上下文核验的枢纽。

---

## 3. 配置与执行

### 3.1 四种源库方言与 SQLGlot 只读防线

- **连接默认值**：新建数据源默认 PG `sslmode=prefer`、MySQL `disabled`、Oracle `tcp/1521`（[`oracle_transport.py`](../../../../backend/app/aiwp/data_sources/oracle_transport.py) 为 Oracle Thin 26.0.1 固定解析后 IP、SNI 与防重定向边界）、SQLite 支持通过 `POST /data-sources/{id}/sqlite-file` 上传受控文件（Nginx 限 201M，存于独立预算目录，与 Workspace/Sandbox 物理隔离）。
- **多层只读保障（缺一不可）**：
  1. **静态 AST 校验（[`sql_policy.v1.json`](../../../../backend/app/aiwp/data_sources/sql_policy.v1.json) + `sql.py`）**：严格绑定 `sqlglot_version == "30.23.0"`，拦截 48 类写/DDL/事务/命令 AST 节点（`Insert`/`Update`/`Delete`/`Copy`/`Pragma`/`Into` 等）、高危函数（`PG_SLEEP`/`PG_READ_FILE`/`LOAD_FILE`/`NEXTVAL` 等）及各方言系统目录；MySQL `SHOW TABLES/COLUMNS/INDEX` 与 `DESCRIBE` 规范化为 `SELECT`。
  2. **隐藏列前置投影（[`sql_metadata.py`](../../../../backend/app/aiwp/data_sources/sql_metadata.py)）**：Agent、手工查询、表预览和语义校验共用同一套隐藏列判定——在 JOIN、CTE 和聚合之前即对授权目录逐输入投影可见列，禁止 `SELECT *` 或整行引用触达 `hidden_columns`。
  3. **源数据库会话只读**：PostgreSQL 强制只读事务 + `search_path=pg_catalog` + 语句超时；SQLite 启用 Authorizer 回调；执行结果受行数、字节数、列数与剩余存储预算双重上限裁剪。

### 3.2 控制面锁序与多 Gateway 执行路由

- **严格锁序**：`线程父行` → `预算咨询锁 714150004（需要时）` → `按 source_id 排序锁 SourceRow` → `子记录（ExecutionRow/QueryContextRow）`；**外部源库网络查询绝不持有控制面 SQL 事务**。
- **跨 Gateway 执行节点路由（[`routing.py`](../../../../backend/app/aiwp/data_sources/routing.py)）**：普通入口由持有 PostgreSQL 会话级咨询锁 **`714150003`** 的执行节点负责执行；当智能组织启用多实例时，领导节点通过在共享目录写入 `.aiwp-data-route-{token}` 并在 `aiwp_data_query_routes` 表续约 10s 租约证明“锁 + 共享卷一致”，任意 Gateway 均可安全入队和读取同一查询结果。只有 `queued`/`claimed` 可换节点接管；已发往源库的查询永不盲目重查，仅按原 `query_id` 对账。

### 3.3 Data Agent V2 护栏、业务上下文与独立子进程导出

- **V2 准入冻结（`admission.py:137-176`）**：`data_sources.agent.v2` 默认开启。满足“交互 `session` + `lead_agent` + 非空绑定全部属于 4 种支持方言”的新 Run 会冻结 `v2_profile="v2_tier_a"` 与 `binding_version=1`；若同时启用语义引擎，立即冻结每个上下文的语义版本并置 `semantic_fusion_enabled=True`。
- **内存护栏（[`run_guardrail.py`](../../../../backend/app/aiwp/data_agent/run_guardrail.py)）**：`RunGuardrailState` 限制单 Run 元数据页数（20 页，用完只停元数据工具）、SQL 派发次数（20 次，按调用去重）、累计尝试（50 次）与单调时钟总耗时（300s）；明确在派发前被拒的调用退还额度；可修复的 SQL 语法/表名错误不计入源库连续失败熔断。
- **业务上下文（DBC，`business_context/runtime.py`）**：
  - 管理员上传制度/口径文档（Word/PDF/Markdown 等，有独立全局文件预算表 `aiwp_data_business_context_storage_budget`）并发布不可变版本（`aiwp_data_business_context_versions`）。
  - `DataToolsMiddleware.awrap_model_call()` 在每次物理模型请求前调用 `business.runtime.prepare()` + `inject()`，把核心口径包和文档目录以**请求级瞬态系统块**注入（不写进持久消息），模型返回后以**真实 `AIMessage.id`** 在 `aiwp_data_business_context_loads` 写入已读收据；随后 `query_data_source` 执行前调用 `require_query(cap, context_id, assistant_id)` **二次核验收据存在且哈希未漂移**，否则拒绝派发 SQL！
- **`.private` CSV 发布与独立进程安全导出（D3）**：
  - SQL 查询成功后，`ThreadPublication.publish()`（[`publication.py:112-180`](../../../../backend/app/aiwp/data_agent/publication.py#L112-L180)）检查 `get_sandbox_provider().uses_thread_data_mounts`（远程无挂载明确报 `result_storage_unavailable`），流式把原值写入 `{outputs}/.private/.data-agent-inputs/{query_id}.csv`（Sandbox 内 Python 可读，但被 `file_visibility.py` 禁止直接作为用户下载文件），同时将含 SHA-256、列类型（`result_types.py` 在归一化前采集）与 UI 预览的可信描述符原子写入线程隔离目录 `data-agent-publications/{query_id}.json`，随即释放临时结果表占用。
  - 用户点击“导出 Excel / CSV”调用 `GET /api/threads/{tid}/data-queries/{qid}/export`：[`exports.py`](../../../../backend/app/aiwp/data_agent/exports.py) 校验 `session + X-Expected-User-Id + owner`，在受控并发配额（`max_concurrent` 默认 2、每用户 `max_concurrent_per_user` 默认 1）下启动**独立可终止子进程 `exports_worker.py`**，核对 `.private` CSV SHA-256 后使用 **`integerai-tabular`**（`csv_cell` / `excel_cell`）完成公式注入中和与大整数精度保护再流式返回，**不重查源库**。

---

## 4. 接口与数据

### 4.1 17 张持久化表（`aiwp_0003`–`0006` + `0012`，零物理外键）

- **D1 数据源（4+1 表）**：`aiwp_data_sources`、`aiwp_data_source_secrets`、`aiwp_sql_executions`、`aiwp_data_source_storage_entries`、`aiwp_data_query_routes`（`0012`）。
- **D2 Data Agent（7 表，`aiwp_0004`）**：`aiwp_data_source_analysis_contexts`、`aiwp_data_source_scan_jobs`、`aiwp_data_source_snapshots`、`aiwp_data_source_annotations`（含 `hidden` 标记与业务注释）、`aiwp_thread_data_sources`（线程绑定，默认最多 3 个库去重）、`aiwp_data_run_snapshots`（冻结策略与提交回执）、`aiwp_data_query_contexts`（查询与工具调用关联及发布状态）。
- **业务上下文 DBC（6 表，`aiwp_0005`–`0006`）**：`aiwp_data_business_contexts`、`aiwp_data_business_context_versions`、`aiwp_data_business_context_requests`、`aiwp_data_business_context_loads`（`AIMessage.id` 收据）、`aiwp_data_business_context_assets`、`aiwp_data_business_context_storage_budget`。

### 4.2 全部 HTTP 接口（47 个）

- **D1（18 接口，`/api/aiwp/v1`）**：`/data-source-types`、`/data-sources`（CRUD、`/test`、`/credentials/{replace,reveal}`、`/sqlite-file`、`/preview`、`/queries`）、`/data-source-tests`、`/data-source-queries/{qid}`（详情、`/rows`、`/cancel`、`/result`）、`/data-source-storage`。
- **D2/D3（17 接口，`/api/aiwp/v1` & `/api/threads`）**：`/data-analysis/{capabilities,starter-prompts}`、`/data-sources/{sid}/analysis-contexts{,/prepare}`、`/data-source-scan-jobs/{jid}`、`/data-analysis-contexts/{cid}/{schema,policy,snapshots/{sid}/diff,annotations}`、`/{tid}/data-sources`（GET/PUT 绑定）、`/{tid}/runs/{rid}/data-analysis`、`/{tid}/data-queries{,/{qid},/{qid}/export}`。
- **DBC（12 接口）**：`/api/aiwp/v1/data-analysis-contexts/{cid}/business-context`（GET/PUT、`/versions*`、`/preview`、`/assets*`）及 `GET /api/threads/{tid}/runs/{rid}/business-context-sources`。

---

## 5. 逐步跟读（核心数据库分析成功路径 + 隐藏列/非交互拒绝分支）

### 5.1 核心成功路径：绑定数据库 → SQL 查询 → `.private` CSV → Python 画图 → `submit_analysis` + `present_files`

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | 浏览器绑定库 | `PUT /api/threads/{tid}/data-sources` | 校验 `owner` 与最多 3 个共享/私有上下文，更新 `ThreadBindingRow` 乐观锁 `revision` | HTTP 短事务 |
| 2 | 聊天发消息 | `start_run()` → [`DataRunAdmission._prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52) | 校验 `session + lead_agent`；冻结当前可见表/列/隐藏列/DBC 版本与语义版本，返回 `RunPolicy(memory_write_allowed=False, external_tracing_allowed=False)`；`committed()` 落库 `RunSnapshotRow` | 协程 + 控制面线程池 |
| 3 | 模型理解结构 | `list_data_sources` → `describe_data_source`（或语义模式 `search_semantics`）→ 可选 `read_database_context` | 在 `DataToolsMiddleware._view()` 暴露对应工具；`awrap_model_call` 注入 DBC 并按 `AIMessage.id` 写 `BusinessLoadRow` | 协程 + DB 读 |
| 4 | 模型提交 SQL | [`tools.py::query_data_source`](../../../../backend/app/aiwp/data_agent/tools.py) → `DataSourceService` | 校验 DBC 收据 `require_query` → SQLGlot AST 只读 & 隐藏列检查 → 预算锁预留容量 → 事务外连接源库执行 → 流式落盘并发布 `.private/.data-agent-inputs/{qid}.csv` + 可信描述符；返回预览 JSON + 虚拟路径（以及可选 `query_checks` 最多 2 条 `analysis_warnings`） | 协程 + 源库网络 + 磁盘 I/O |
| 5 | 模型深度分析与交付 | Sandbox `bash`/`write_file` → `submit_analysis` → `present_files` | Sandbox 读取 `.private/...csv` 画图写报告到 `outputs/`；`submit_analysis` 核验 `query_id` 属本人本轮成功查询并绑定输出；`DataToolsMiddleware` 在 `present_files` 前通过 [`delivery_publication.py`](../../../../backend/app/aiwp/data_agent/delivery_publication.py) 规范化并严格校验 `AnalysisManifest` | 沙箱执行 + 文件 I/O |

### 5.2 源码可证拒绝分支

1. **试图用定时任务或自定义 Agent 直接跑 D2 绑定分析**：[`DataRunAdmission._prepare:96-100`](../../../../backend/app/aiwp/data_agent/admission.py#L96-L100) 校验若非组织受信任意图，则必须满足 `auth_source == "session"`（否则抛 `interactive_session_required`）与 `assistant_id in {None, "lead_agent"}`（否则抛 `invalid_analysis_request`）。
2. **模型编写含隐藏列的 SQL（如 `SELECT * FROM customers` 含隐藏列 `id_card`）**：在进入源库前即被 `sql_metadata.py` 展开通配符检测并拒绝，返回结构化错误与修复指引，不产生源库查询，也不计入源库连续故障熔断。
3. **工具结果超出存储容量或并发上限**：返回明确 `guidance`（[`tools.py:477-482`](../../../../backend/app/aiwp/data_agent/tools.py#L477-L482)）禁止模型用 `bash sleep` 轮询等待配额。

---

## 6. 与 Agent 的关系

- `DataToolsContributor`（[`tools.py:609-613`](../../../../backend/app/aiwp/data_agent/tools.py#L609-L613)）仅向 **Lead Agent（`ctx.scope == AgentScope.LEAD and ctx.agent_name is None`）** 在 `Placement.MODEL_PHYSICAL` 注入 `DataToolsMiddleware`。
- 工具列表根据运行态动态切换：未启用 V2 隐藏 `submit_analysis`；开启语义融合时**用 `search_semantics` 替换 `describe_data_source`**；未配置业务上下文文档时隐藏 `read_database_context`；元数据页数耗尽只藏元数据工具，总预算耗尽则藏全部数据查询工具逼迫模型收敛回答。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_aiwp_data_sources*.py`](../../../../backend/tests/)、`test_aiwp_data_agent_*.py`、`test_aiwp_data_query_optimizations.py`、`test_aiwp_data_business_context*.py`。
- **应观察变量**：`DataRunCapability.{v2_profile,semantic_fusion_enabled,guardrail}`、`QueryContextRow.publication_state`、日志中的 `AIWP_DATA_QUERY_TIMING` 分段耗时。
- **改动同步项**：修改 V2 协议、DBC 或 D3 导出契约时必须同步运行对应生成器脚本 `--check`（`scripts.generate_data_agent_v2_phase1_contract`、`generate_data_business_context_contract`、`generate_data_agent_d3_contract`）。
- **一句话总结**：D1/D2/D3 把外部数据库分析严格限制在“AST 只读 + 隐藏列前置裁剪 + `.private` 隔离 CSV + 独立子进程防公式注入导出 + DBC 收据绑定”五道护栏内，杜绝模型越权删库或泄露敏感原表。
- **源码自测小问题**：Data Agent 查出全量数据写成了 `.private/.data-agent-inputs/{query_id}.csv` 供 Sandbox 里的 Python 脚本使用，为什么不直接把这份 CSV 放在普通 `outputs/` 目录让用户下载？  
  - **参考答案**：为了**防止原值 CSV 绕过权限与公式安全检查直接下载，以及防止 Agent 篡改权威元数据**。[`publication.py:31-37`](../../../../backend/app/aiwp/data_agent/publication.py#L31-L37) 把原始 CSV 放在 `PRIVATE_FILE_SEGMENT`（`.private`）下（Artifacts 下载 API 经 `file_visibility.py` 拒绝公开下载 `.private` 路径），而用户导出必须走 `GET .../data-queries/{qid}/export`，经独立子进程 `exports_worker.py` 核对 SHA-256 并用 `integerai-tabular` 完成公式注入中和与精度保护后才能下载；权威描述符 `.json` 则放在 Sandbox 挂载外的受控目录 `data-agent-publications/` 中防止被脚本篡改。
