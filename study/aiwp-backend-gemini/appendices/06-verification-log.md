# 附录六：静态审查核对记录、新同事三题自查与未验证边界

> 返回主文档：[《AIWP 后端技术架构与源码阅读指南》](../BACKEND_ARCHITECTURE.md)
>
> 本附录如实记录本次文档编写的源码基线、自动化核对过程与结果、发现并修正的偏差、新同事视角三题自查结论，以及**明确未验证的运行态事项**。

---

## 1. 源码基线与工作区完整性确认

| 核对项 | 实测结果 |
| --- | --- |
| **实际核对日期** | `2026-12-15` |
| **Git 分支** | `v4_newDataAgent` |
| **Git HEAD 提交号** | `fdd5d5565f6193e719117c1693fbcc9a65421f2f` |
| **工作区变更核验（`git status --short`）** | 仅包含本次新建的 `docs/architecture/aiwp-backend/`（24 份 Markdown 文档）以及任务开始前已存在的 `docs/AIWP_Backend_Architecture_Antigravity_Prompt.md` 与 `docs/eval/reports/bird_bird2_strat50_zh_run12/`；**零业务代码、零依赖锁文件、零数据库配置、零历史架构文档（`docs/architecture/BACKEND_ARCHITECTURE.md`）被修改**。 |
| **工作区包版本核对（`backend/uv.lock` & `pyproject.toml`）** | `Integer-AI==2.0.0`、`deerflow-harness==2.1.0`、`deerflow-extension-api==0.3.1`、`integerai-tabular==0.1.0`；关键依赖 `fastapi==0.136.1`、`uvicorn==0.46.0`、`pydantic==2.13.3`、`langchain==1.3.14`、`langgraph==1.2.9`、`sqlalchemy==2.0.49`、`sqlglot==30.23.0`、`oracledb==26.0.1`、`pymysql==1.2.3`、`openpyxl==3.1.5`。 |

---

## 2. 本次实际执行的静态与自动化检查

所有检查均为**本地只读 Python 脚本**对仓库源码与文档的静态核对：

1. **AST 全量数据库表与迁移链反查**：
   - 扫描全部 `__tablename__` 定义并与 Alembic 迁移脚本交叉比对，核实**宿主 ORM 共 29 张表**（对应 **44 个 `.py` 迁移脚本**，`0001_baseline`–`0042_user_last_login`，含 `0019`、`0023` 两对同号修订）、**AIWP 业务 ORM 共 103 张表**（对应 **24 个迁移脚本** `aiwp_0001`–`aiwp_0024` + 1 个 PostgreSQL 序列 `aiwp_browser_ref_seq` + 3 个分维度 `pgvector` HNSW 局部索引，**0 个物理外键**）。
   - 发现并修正了初稿中沿用粗略正则统计造成的“宿主 27 表 / 42 迁移、AIWP 92 表、Gateway 43 Router、AIWP 11 Service”等 4 处计数误差，已统一更新至全部 24 份文档（实测精确值：**宿主 29 表 / 44 迁移脚本、AIWP 103 表 / 24 迁移、Gateway 41 内置 Router 文件 + 2 应用探针、AIWP 15 Router 文件注册 18 个 `APIRouter` + 9 个 `ExtensionService` + 5 个 `RunAdmissionPolicy`**）。
2. **全量 Markdown 相对路径、代码行号锚点、标题锚点、返链与敏感信息扫描**：
   - 覆盖全部 **24 份文档**、**1,040+ 条相对路径链接**、**189+ 处精确 `#L...` 源码行号范围**与 **24 张 Mermaid 图表**。
   - 首轮扫描检出 15 处具体路径/锚点错误（如 `app/gateway/sse.py` 实为 `services.py::sse_consumer`、`business/tools.py` 实为 `business/runtime.py`、`config/reload_policy.py` 实为 `config/reload_boundary.py`、`organization/dispatcher.py` 实为 `organization/scheduler.py`、以及 2 处相对目录少写 `../appendices/`），已全部修正并通过复查达到 **0 断链、0 越界行号、0 孤立分册、0 敏感信息泄露、0 不支持的 Mermaid 图类型、0 未加引号的含括号节点标签**。
3. **关键源码冲突与事实裁决记录**：
   - **智能组织 Token 预算**：虽存在 `aiwp_org_tasks.tokens_reserved` 列且旧注释提及预扣，但核对 [`app/aiwp/organization/orchestrator.py`](../../../../backend/app/aiwp/organization/orchestrator.py) 与 [`runtime.py`](../../../../backend/app/aiwp/organization/runtime.py) 实测现行逻辑为“调用前在任务锁下检查已结算用量、调用后按 `call_id` 幂等结算厂商返回用量”，未做预估预扣（已在 [modules/09](../modules/09-subagents-org-and-background-runtimes.md) 与 [附录二](./02-diff-with-legacy-doc.md) 如实标明）。
   - **业务中心默认 HTTPS 校验**：核对 [`app/aiwp/business/transport.py`](../../../../backend/app/aiwp/business/transport.py#L137-L139) 发现默认直连 `verify=False`（仅显式配置 `tls_profile_id` 才严格校 CA），已在主文档第 8 章与 [modules/04](../modules/04-business-system-center.md) 显式提醒。
   - **运行事件默认存储**：核对 [`config.example.yaml`](../../../../config.example.yaml) 发现尽管 `database.backend` 为 `sqlite`，但 `run_events.backend` 默认仍为 `memory`（重启即失），已在主文档第 9 章与 [modules/10](../modules/10-observability-ops-and-troubleshooting.md) 醒目标注。

---

## 3. 新同事视角三题自查（仅凭本套文档作答）

### 问题 1：“用户发消息后，第一个后台任务在哪里创建？”

- **文档定位**：[主文档 §5.2 阶段 3 & §3.2 ②](../BACKEND_ARCHITECTURE.md)、[core/03 §4.2](../core/03-gateway-lifecycle-and-http-pipeline.md)、[walkthroughs/01 断点 3](../walkthroughs/01-chat-and-breakpoint-debugging.md)。
- **可验证答案**：
  - 用户发送流式消息命中 [`backend/app/gateway/routers/thread_runs.py::stream_run()`](../../../../backend/app/gateway/routers/thread_runs.py) → 调用 [`backend/app/gateway/services.py::start_run()`](../../../../backend/app/gateway/services.py#L1914)。
  - 在 `RunManager.create_or_reject()` 将 `RunRow` 原子落库后，**紧随其后且零 `await` 缝隙**地于 [`backend/app/gateway/services.py:2630-2637`](../../../../backend/app/gateway/services.py#L2630-L2637) 执行 `record.task = asyncio.create_task(worker)`（`worker = scoped_run_after_metadata(record)`）。
  - 随后该任务内部（`run_after_metadata` 的 `services.py:2303,2311`）才派生辅助的 `metadata_task` 与 `abort_task`，再进入 [`deerflow/runtime/runs/worker.py::run_agent()`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py)。
- **自查结论**：通过（位置、行号、零 `await` 动机与后续跳转均完整闭合）。

### 问题 2：“用户能看到工具却无法执行，应从哪两处开始查？”

- **文档定位**：[主文档 §6.3 & §9.3](../BACKEND_ARCHITECTURE.md)、[core/01](../core/01-harness-agent-assembly-and-loop.md)、[modules/04](../modules/04-business-system-center.md)、[modules/06](../modules/06-data-sources-and-data-agent.md)、[modules/10](../modules/10-observability-ops-and-troubleshooting.md)。
- **可验证答案**：工具暴露采用“看得见（Layer-1）/ 准入冻结（Admission）/ 真执行（Layer-2）”三关分离，因此模型已看到工具但调用被拒时，从以下两处入手排查：
  1. **底座 Layer-2 执行拦截器（Agent Middleware `wrap_tool_call`）**：检查 [`GuardrailMiddleware`](../../../../backend/packages/harness/deerflow/guardrails/middleware.py)（RBAC 权限或显式拒绝策略）、[`SkillToolPolicyMiddleware`](../../../../backend/packages/harness/deerflow/agents/middlewares/skill_tool_policy_middleware.py)（激活的 Skill 通过 `allowed-tools` 收敛了工具白名单）、[`ReadBeforeWriteMiddleware`](../../../../backend/packages/harness/deerflow/agents/middlewares/read_before_write_middleware.py)（未先读文件禁止写）及 [`SandboxAuditMiddleware`](../../../../backend/packages/harness/deerflow/agents/middlewares/sandbox_audit_middleware.py)。
  2. **AIWP 业务模块工具执行前实时复核门禁**：
     - 业务系统中心查 [`app/aiwp/business/runtime.py`](../../../../backend/app/aiwp/business/runtime.py) 的 `awrap_tool_call` 6 重实时检查（是否同轮经 `tool_search` 加载、`ToolGrantRow` 是否被撤销、能力版本是否仍发布且未阻断、用户静态凭据/OAuth 是否有效、Redis 熔断器是否打开、写工具是否转入 `OperationRow` 确认流程）；
     - Data Agent 查 [`app/aiwp/data_agent/tools.py`](../../../../backend/app/aiwp/data_agent/tools.py) 的 `DataToolsMiddleware`（是否满足只读 SQLGlot AST 规则、是否触碰 `hidden_columns`、是否满足 `session + lead_agent` 或受信任组织路由约束）。
- **自查结论**：通过（底座与业务两处排查入口、对应文件及观察 `run_events` 中 `ToolMessage` 错误码的方法均已明确落地）。

### 问题 3：“新增一项业务查询，应仿照哪个现有模块？”

- **文档定位**：[主文档 §9.4](../BACKEND_ARCHITECTURE.md) 与 [modules/10](../modules/10-observability-ops-and-troubleshooting.md)。
- **可验证答案**：严格遵循“扩展优先（不直接把业务塞进 `deerflow/` 核心）”，按查询形态对标以下 4 个现成样板：
  1. **纯只读企业 HTTP 报表/统计接口**：直接仿照极简模块 [`backend/app/aiwp/conversation_metrics/`](../../../../backend/app/aiwp/conversation_metrics/)（或 [`backend/app/aiwp/data_sources/router.py`](../../../../backend/app/aiwp/data_sources/router.py)），返回纯 `APIRouter` 并在 [`app/aiwp/extension.py::install()`](../../../../backend/app/aiwp/extension.py#L7-L98) 用 `registry.routers([...])` 挂载，加 `session` 校验、归属过滤与 `Cache-Control: no-store`。
  2. **外部企业系统（ERP/CRM/工单）只读查询**：优先**零代码**通过 [`app/aiwp/business/`](../../../../backend/app/aiwp/business/) 导入 OpenAPI、接远程 HTTP MCP 或写 Custom Connector 并配 `ToolGrantRow`；确需新协议适配时参照 `app/aiwp/business/connectors.py`。
  3. **企业关系型数据库自然语言只读分析**：复用 [`app/aiwp/data_sources/`](../../../../backend/app/aiwp/data_sources/) + [`data_agent/`](../../../../backend/app/aiwp/data_agent/) + [`semantic/`](../../../../backend/app/aiwp/semantic/)，直接获得 SQLGlot 守卫、隐藏列剥离与语义检索。
  4. **Agent 对话内新增只读工具**：通用底座工具仿照 [`deerflow/projects/tools.py`](../../../../backend/packages/harness/deerflow/projects/tools.py)；需要按用户动态鉴权的企业工具仿照 [`app/aiwp/data_agent/tools.py`](../../../../backend/app/aiwp/data_agent/tools.py) + [`admission.py`](../../../../backend/app/aiwp/data_agent/admission.py)（配 `RunAdmissionPolicy` 冻结与 `awrap_tool_call` 复核，并通过 `test_harness_boundary.py` 边界检查）。
- **自查结论**：通过（覆盖 HTTP、外部系统、数据库和 Agent 工具全部四类场景，均有可直接复用的源码路径与注册/测试清单）。

---

## 4. 明确仍未验证的事项（证据边界声明）

受限于“纯文档编写、不改代码/配置、不连接外部或生产环境”的任务约束，以下事项**本次未实际执行验证**，请在后续本地联调或预发布验收时补测：

1. **未实际启动任何运行进程**：未执行 `make dev`、`make up`、`uvicorn app.gateway.app:app` 或 `docker-compose up`，主文档 §9.1 与 [modules/10](../modules/10-observability-ops-and-troubleshooting.md) 中的启动命令系依据 `Makefile`、脚本与部署文档核实整理。
2. **未执行自动化测试套件**：未运行 `cd backend && make test`、`make test-blocking-io` 或 `cd frontend && pnpm test`；文档中引用的测试文件均核实真实存在于 `backend/tests/`，但其当前环境通过率未实测。
3. **未在浏览器中实际渲染 Mermaid 图表**：已通过脚本校验全部 24 张图表均使用受支持图类型且无未引号包裹的括号标签，但未做浏览器视觉排版渲染检查。
4. **未连接真实外部系统与数据库**：未对真实 PostgreSQL / `pgvector`、Redis、WeKnora v0.9.0、OpenSandbox 守护进程、`connector_worker` 容器、MySQL/Oracle 目标库、第三方 OIDC/MCP OAuth IdP、付费 LLM 供应商或真实企业工单/OA/BI 业务系统发起实际迁移或调用；多实例滚动重启、429 冷却并发压测及跨主机共享卷行为均属静态代码推理，未做现场压测。
