# AIWP 后端 V1–V4 功能架构与面试实战总纲

> **适用目标**：面向 **A 类（AI Agent 平台 / 大模型应用后端：Python / FastAPI / LangGraph）** 与 **B 类（通用后端工程师 / Java Spring Boot 转 AI 工程）** 面试备战。
>
> **源码基线**：核实自 `autonomous-ai-work-platform` 仓库 `v4_newDataAgent` @ `fdd5d5565f6193e719117c1693fbcc9a65421f2f`（核对日期 `2026-12-15`）。本套手册**所有功能项、架构图、类/函数/表名与量化数据均来自当前真实源码**，无任何虚构或历史过时结论。
>
> **与源码字典的关系**：本目录（`aiwp-interview/`）按 **V1 → V1.5 → V2 → V3 → V4 功能与产品演进线** 编写，全部按“王牌主讲模块”深度展开，重点讲清 **每个功能项是什么（初学者能懂）+ 技术架构怎么实现 + 为什么这么设计 + 面试连环追问怎么答**；需要按代码包逐行查阅断点、完整 132 张表清单或全部 ~330+ 路由时，可随时跳转配套源码字典 [`BACKEND_ARCHITECTURE.md`](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/BACKEND_ARCHITECTURE.md)。

---

## 一、全套 8 篇王牌手册导航

| 编号 | 文档 | 覆盖阶段与核心范围 | 适合应对的面试方向 |
| --- | --- | --- | --- |
| **00** | **本文（总纲）** | 全局演进逻辑、白板三总图、真实量化速记卡、Java 转 AI 叙事策略、1/3/10 分钟口述提纲、V1–V4 简历 STAR 模板 | 开场自我介绍、简历包装、全局架构拉齐 |
| **01** | [V1（上）：DeerFlow 原生核心引擎](./01-v1-a-gateway-runtime-and-agent-core.md) | Gateway 生命周期与 5 层 HTTP Middleware、7 项多实例门禁、Embedded Runtime、`RunManager` 并发/幂等/租约、零 `await` 缝隙 `create_task`、`StreamBridge` 断线续传、Lead Agent 装配、**41 个 Agent Middleware（47 槽位）上下文工程**、`ThreadState` 与 `full`/`delta` Checkpoint | FastAPI 异步、SSE 流式、LangGraph 状态机、上下文工程 |
| **02** | [V1（下）：DeerFlow 原生外围基座与扩展架构](./02-v1-b-tools-sandbox-memory-and-extensions.md) | `tool_search` 延迟发现、Skill 扫描/投影/`allowed-tools`、6 套 Sandbox 与文件上传/成果下载、Custom Agent/项目文档架/回收站、DeerMem FTS5 长期记忆、原生 Subagent/批处理/定时调度/MCP 长任务/10 类 IM 渠道、**Extension API 0.3.1 与双 Alembic 迁移链** | 工具与 Skill 治理、沙箱安全、长期记忆、插件架构设计 |
| **03** | [V1.5：企业级身份隔离与模型供应商中心](./03-v1.5-auth-isolation-and-model-center.md) | 多模式认证、**PAT 零通配路由白名单**、账号生命周期与踢下线、双层授权与 `X-Expected-User-Id`、**15 家模型供应商中心（BYOK/共享/YAML 三层）**、Fernet 绑定加密、`ManagedChatModel` 实时复核、429 冷却排队、签名图片 URL 回退、对话指标与 MCP 交互式 OAuth | 企业鉴权隔离、多模型网关、高并发限流与密钥安全 |
| **04** | [V2：Data Agent 与语义引擎](./04-v2-data-agent-and-semantic-engine.md) | D1 四方言数据源与 **SQLGlot AST 只读策略**；D2/D3 分析上下文、隐藏列、`.private` 可信 CSV、**独立子进程 Excel/CSV 安全导出（`integerai-tabular`）**、业务上下文 DBC（`MODEL_PHYSICAL`）；**语义引擎**（冷启动/续跑编译、受控采样与 PII 排除、FK 实证、**`pgvector` HNSW+BM25+Rerank 混合检索**、后置 `query_checks` 与反馈挖掘闭环） | Text-to-SQL / Data Agent、防幻觉、混合检索、数据安全 |
| **05** | [V3：业务系统连接中心与知识中心（WeKnora v2）](./05-v3-business-center-and-knowledge-center.md) | **业务系统中心**（REST/OpenAPI、Remote MCP、**`connector_worker` 隔离容器连接器**、能力版本发布与 `ToolGrantRow`、三层凭据与 OAuth、6 重实时执行复核、**写确认/审批/语义指纹防重/超时 `outcome_unknown` 锁死对账**、固定业务日报）；**知识中心 WeKnora v2**（50 MiB 分块上传、库级 ACL、`KnowledgeFirst` 强首检、物理请求临时证据注入） | Tool-use 外部系统写入一致性、分布式幂等对账、企业级 RAG |
| **06** | [V4：智能组织编排（P1/P2）与 Browser Use 治理](./06-v4-organization-and-browser-governance.md) | **智能组织**（部门树与跨模块授权、不可变版本化岗位/团队、3 种多智能体拓扑、**Transactional Outbox + 租约调度**、BIGINT Token 预算、P2 联动 V3 写审批与经验提炼组织 Skill、4 种多智能体方案横向对比）；**Browser Use V4 治理**（17 个 CDP 工具、域名出口策略 Redis 广播、OA/BI 适配、`browser_handoff` 人工接管、Shared OpenSandbox 容器池） | Multi-Agent 编排、分布式 Outbox、浏览器自动化与容器治理 |
| **07** | [跨模块高频连环追问与架构权衡总题库](./07-cross-cutting-qa-and-tradeoffs.md) | 聚焦 A+B 岗位的 **24 道高难深度追问**（AI 工程、Python 异步与 GIL、分布式一致与幂等、数据库与混合检索、Java↔Python 思维迁移、诚实回答已知边界） | 模拟面试、压力深挖、架构 Trade-off |

### 备战使用建议

- **只有 1 天临时抱佛脚**：精读本文（`00`）+ 挑你最想主讲的 2 篇版本文档 + 通读 `07` 题库。
- **有 3–5 天系统备战**：按 `00 → 01 → 02 → 03 → 04 → 05 → 06 → 07` 顺序通读，每读完一篇合上文档，自己拿一张 A4 纸重画该篇的白板架构图并口述 3 分钟。
- **挑选你的“绝对王牌模块”**：全套 5 个版本都写到了能抗住 3 轮连环追问的深度。实际面试时建议主讲 **“1 个底座亮点（V1 上/下）+ 2 个企业深水区亮点（例如 V2 Data Agent+语义 或 V3 业务写入一致性 或 V4 智能组织 Outbox）”**，其余模块做到清晰概括、有问必答。

---

## 二、为什么 AIWP 会从 V1 演进到 V4？（面试叙事主线）

面试官听完项目背景，最怕听到“我们接了个大模型，做了聊天、知识库、查数据库、调接口、多智能体……”这种报菜名式的流水账。你要用**“企业真实落地的 5 道递进难题”**把整个后端串成一条逻辑严密的故事线：

1. **V1（能干活的通用智能体底座）**：先把通用 Agent 跑稳——解决“长对话上下文撑爆、SSE 流式断线丢消息、高并发下同线程竞态写坏状态、工具调用死循环、本地代码与文件安全隔离”五大基础工程问题，并打好 `Extension API` 插件地基。
2. **V1.5（能给企业全员用起来）**：个人 Demo 上企业私有化部署的第一步，必须解决“多用户身份认证与越权隔离、PAT 自动化令牌权限边界、以及 15 家国内外模型供应商 + 个人 BYOK/企业共享配额 + 高并发限流冷却”的统一治理。
3. **V2（让 AI 精准分析企业真实数据库）**：直接把数据库表扔给 LLM 写 SQL 会翻车（越权改库、泄露工资/手机号等敏感列、大库上百张表找错表、口径理解错、导出 Excel 带公式注入）。于是分三层建起 **D1 只读 SQLGlot 护栏 → D2/D3 分析上下文与安全导出 → 语义引擎混合检索与纠偏闭环**。
4. **V3（让 AI 安全读写外部业务系统 + 查制度文档）**：企业数据不只在数据库，还在 ERP/CRM/工单系统（REST/MCP/自研系统）和规章制度文档里。写外部系统最大难题不是调通 HTTP，而是**“防止模型越权、防止幻觉误写、以及网络超时不知道外部有没有写成功时绝对不能盲目重发”**；知识库最大难题不是调通 RAG，而是**“确保不漏检、有库级 ACL、且检索证据不污染历史上下文”**。
5. **V4（从“单人问答助手”升级为“跨岗位团队协作 + 替人操作无 API 系统”）**：复杂企业流程需要多个岗位按流水线/主管派单协作，且任务可能跨小时、跨节点、需人工审批与沉淀团队经验，于是引入 **持久化 Outbox 编排的智能组织**；而对于没有 API 的老旧 OA/BI 系统，则通过 **带域名策略与人工接管（`browser_handoff`）的 Browser Use V4 治理**补齐最后一公里。

---

## 三、面试白板必画的三张总图

### 图 1：系统部署与进程边界图（白板 90 秒画完版）

> **画图口诀**：先强调**“整个 Python 后端默认只有一个核心进程（Gateway 嵌入 Runtime），不是十几个微服务”**，瞬间展现你对真实拓扑的清晰把控！

```mermaid
flowchart LR
    User["浏览器 / IM 渠道 / Webhook"] -->|HTTP / SSE / WS| Nginx["Nginx 入口 :2026<br/>/api/langgraph/* -> /api/*<br/>SSE 关缓冲与压缩"]
    Nginx --> FE["Next.js 前端 :3000"]
    Nginx --> GW["Gateway + Embedded Runtime :8001<br/>(唯一核心 Python 进程)<br/>FastAPI + LangGraph + 宿主后台 + AIWP 9 个 Service"]

    GW --> PG["PostgreSQL (+ pgvector)<br/>宿主 29 表 + AIWP 103 表<br/>+ Checkpointer"]
    GW -.-> Redis["Redis (多实例必选)<br/>StreamBridge + 限流熔断 + 策略广播"]
    GW --> FS["本地 / 共享文件卷<br/>uploads / outputs / .private / DeerMem"]

    GW -->|HTTPS| LLM["15 家 LLM / Embedding / Rerank"]
    GW -.-> WK["WeKnora v0.9.0 (V3 知识中心)"]
    GW -.-> Biz["外部业务系统 / 业务数据库 (V2/V3)"]
    GW -.-> SB["OpenSandbox / connector_worker / exports_worker<br/>(隔离执行容器与临时导出子进程)"]
```

- **图解要点**：实线是必经主路，虚线是按配置开关启用的外部服务或隔离进程；`exports_worker` 是导出 Excel 时临时拉起的独立 Python 子进程（绕开 GIL 并隔离内存峰值），`connector_worker` 是跑第三方自定义连接器代码的独立 Docker 容器。

### 图 2：单底座 + 单扩展套件的源码包依赖边界图

```mermaid
flowchart TD
    ExtAPI["deerflow-extension-api (0.3.1)<br/>21 个纯标准库契约模块 (零业务依赖)"]
    Tabular["integerai-tabular (0.1.0)<br/>CSV/XLSX 防公式注入 & 精度守卫"]
    Harness["deerflow-harness (2.1.0, deerflow.*)<br/>Agent 装配 / 41 中间件 / Runtime / 持久层 / 沙箱 / 记忆"]
    App["Integer-AI 应用层 (2.0.0, app.*)<br/>Gateway / Auth / Scheduler / Channels / Batches"]
    AIWP["AIWP 内置受信任扩展 (app.aiwp.*)<br/>单入口 install() 挂载 10 大企业业务子域"]
    Indep["独立可选扩展 (config.yaml -> plugins)<br/>agent-teams / shared-opensandbox"]

    Harness -->|单向依赖| ExtAPI
    App -->|依赖| Harness
    App --> ExtAPI
    AIWP -->|仅通过公开契约挂入底座| ExtAPI
    AIWP --> Tabular
    Indep -->|仅通过公开契约挂入底座| ExtAPI
```

- **架构亮点（面试必提）**：由 [`test_harness_boundary.py`](../../../autonomous-ai-work-platform/backend/tests/test_harness_boundary.py) 静态锁定 **`deerflow.*` 绝对禁止反向 `import app.*`**。V1.5–V4 的全部 AIWP 企业能力都以 Extension 方式注入（`startup_hooks`、`routers`、`service`、`run_admission`、`middlewares`、`HostModelRuntime`、`BrowserGovernanceHook`），实现“底座演进不伤业务，业务迭代不污染核心 Agent 循环”。

### 图 3：V1 → V4 能力演进与数据资产全景图

```mermaid
flowchart LR
    V1["V1 DeerFlow 基座<br/>41 内置 Router / 41 Agent MW<br/>宿主 29 表 (44 迁移)<br/>Extension API 0.3.1"]
    V15["V1.5 认证隔离 & 模型中心<br/>PAT 白名单 / 账号生命周期<br/>15 厂商 BYOK+共享 / 限流冷却<br/>+7 模型表 +2 MCP OAuth 表"]
    V2["V2 Data Agent & 语义引擎<br/>4 方言 SQLGlot / 隐藏列 / 安全导出<br/>冷启动编译 / pgvector 混合检索<br/>+5 数据源表 +13 DA表 +17 语义表"]
    V3["V3 业务中心 & WeKnora<br/>REST/MCP/Connector 隔离<br/>写确认 + outcome_unknown 对账<br/>WeKnora ACL + 强制首检<br/>+28 业务表 +7 知识库表"]
    V4["V4 智能组织 & Browser 治理<br/>多拓扑 Outbox 编排 / 经验提炼<br/>CDP 17 工具 / OA·BI 适配 / 人工接管<br/>+16 组织表 +8 浏览器表 (+1 序列)"]

    V1 --> V15 --> V2 --> V3 --> V4
```

---

## 四、100% 源码核实的量化事实速记卡

面试中报数字最忌讳张口就来、前后矛盾。以下数字全部经 AST 与迁移脚本直接核实，可直接放心引用：

| 维度 | 精确核实数字 | 对应位置 / 说明 |
| --- | --- | --- |
| **核心技术栈版本** | FastAPI `0.136.1`、Uvicorn `0.46.0`、Pydantic `2.13.3`、LangChain `1.3.14`、LangGraph `1.2.9`、SQLAlchemy `2.0.49`、SQLGlot `30.23.0` | `backend/uv.lock` |
| **HTTP 路由规模** | Gateway **41 个内置 Router 文件 + 2 探针**；AIWP 扩展 **15 个 Router 文件注册 18 个 `APIRouter`（~291 个业务端点）** | `app/gateway/app.py`、`app/aiwp/extension.py` |
| **HTTP & Agent 中间件** | **5 层** HTTP Middleware（LIFO）；**41 个** 核心 Agent Middleware（排列为 **47 个精确槽位** + **5 个** 扩展注入锚点 `Placement`） | `app.py`、`lead_agent/agent.py`、`extensions/ordering.py` |
| **双数据库迁移链** | 宿主：`alembic_version`，**44 个迁移脚本 / 29 张表**；AIWP：`aiwp_alembic_version`，**24 个迁移脚本 / 103 张零物理外键表 + 1 序列 + 3 个分维度 `pgvector` HNSW 局部索引** | `deerflow/persistence/`、`app/aiwp/persistence/` |
| **AIWP 扩展装配组件** | 单入口 `app.aiwp.extension:install`（`table_prefix: aiwp_`），挂载 **10 大业务子域**、**9 个 `ExtensionService`**、**5 个 `RunAdmissionPolicy`** | `backend/app/aiwp/extension.py` |
| **多模态与外围生态** | **15 家**模型供应商（10 标准 + 5 订阅套餐）、**4 种**数据库方言、**6 套** Sandbox Provider、**17 个** `browser_*` 工具、**10 类** IM 渠道适配器、**7 项**多进程/多实例启动强门禁 | 各模块配置与路由源码 |

---

## 五、Java / Spring Boot 工程师切入 AI 后端的“加分叙事策略”

面对面试官质疑“你以前主要写 Java，转 Python AI 后端会不会不熟练？”，不要心虚，要学会**把 Java 企业级后端的底层功底转化成做 AI 平台的稀缺优势**：

| 面试官担忧的点 | 你的转化话术（用 AIWP 真实案例证明） |
| --- | --- |
| **“AI 项目是不是就是调 OpenAI API + 写 Prompt？”** | 恰恰相反。调通大模型只占 10%，企业级 AI 平台 90% 是硬核后端工程：比如我们在 AIWP 中处理**同线程并发冲突与幂等复用、零 `await` 缝隙的异步任务派发、跨实例租约心跳与孤儿回收、外部写操作超时 `outcome_unknown` 锁死与对账、以及 Transactional Outbox 多智能体调度**——这些本质都是高可靠分布式后端问题。 |
| **“Python 异步和 Java 多线程区别大吗？”** | 我专门梳理过两者的核心差异与踩坑点：FastAPI/asyncio 是单线程协作式事件循环，所以**绝对不能用 `threading.local()`（会串用户请求，必须用 `ContextVar`）**；遇到同步阻塞驱动（如 Oracle/SQLite/扫描）必须用 `asyncio.to_thread()`，且停机时还要用 `await_drained()` 防止取消协程不杀线程导致撞车；遇到重内存/CPU 的 Excel 导出则起独立子进程 `exports_worker.py` 绕开 GIL。 |
| **“你理解 LangGraph 中间件和 Spring 拦截器的区别吗？”** | 非常清楚：HTTP Middleware 像 Servlet Filter（注意 Starlette 是 LIFO 逆序包裹，且对 SSE 响应体只过一次）；FastAPI `Depends` 像请求级动态依赖注入；而 LangChain/LangGraph 的 **Agent Middleware 运行在后台协程的执行图循环里**，每轮思考和调工具都会触发，而且 `after_model` / `after_agent` 是**逆序执行**（所以 `ClarificationMiddleware` 必须排在最后第 47 槽才能最先接管中断）。 |
| **“数据一致性怎么保证？”** | AIWP 103 张业务表全部**禁用数据库物理外键**（避免跨模块迁移耦合与死锁），并且严禁在 SQL 事务内做 LLM 或外部 HTTP 网络 I/O；我们采用“短事务 + 严格固定锁序 + 活跃唯一索引 + 事务发件箱（Outbox）”保障一致性，思路和 Java 微服务高并发实践一脉相承。 |

---

## 六、1 分钟 / 3 分钟 / 10 分钟口述提纲

### 1 分钟电梯版（电话初筛 / 快速开场）

> “我最近深度参与/负责的项目是 **AIWP（产品名 IntegerAI）**，一套面向单企业私有化部署的多用户企业级 AI 平台。后端技术栈是 Python + FastAPI + LangGraph + PostgreSQL（含 `pgvector`）+ Redis。
> 架构上我们没有盲目拆成一堆微服务，而是采用**‘单底座 + 受信任扩展套件’**设计：底层是基于 DeerFlow 演进的嵌入式 Runtime 与 47 槽位上下文引擎，保证流式对话、断线续传、沙箱隔离和权限控制高可靠；上层通过纯标准库的 `Extension API` 零侵入挂载了 AIWP 企业套件，从 V1.5 到 V4 依次落地了 **15 厂商模型中心、带语义引擎的 Data Agent、支持安全写入对账的业务系统连接中心与 WeKnora 知识库、以及基于持久化 Outbox 的多岗位智能组织与浏览器治理**。我可以从底座并发流式、Data Agent 语义层、或者业务写保护状态机里任选一块展开细聊。”

### 3 分钟标准自我介绍版（一面核心叙事，主动埋钩子）

1. **前 30 秒（定位与拓扑）**：交代单企业私有化部署定位、Nginx(`2026`) → 单核心进程 Gateway+Embedded Runtime(`8001`) → PG(`pgvector`)/Redis 的清晰边界，以及 `App → Harness → Extension API` 单向依赖铁律（测试看守）。
2. **中间 90 秒（按 V1→V4 抛 4 个硬核钩子）**：
   - **底座与流式（V1）**：聊 `RunManager` 并发锁/幂等 + 零 `await` 缝隙 `create_task` + `StreamBridge`（Memory/Redis）`Last-Event-ID` 断线续传 + 双门控上下文压缩。
   - **企业隔离与模型（V1.5）**：聊 PAT 零通配路由白名单、`session + X-Expected-User-Id` 防切号，以及 15 家模型供应商 BYOK/共享叠加 + `ManagedChatModel` 每请求实时复核与 429 冷却。
   - **数据分析与语义（V2）**：聊 SQLGlot AST 只读防线 + 隐藏列强剥离 + `.private` 可信 CSV 与独立子进程防公式注入导出 + `pgvector` HNSW+BM25+Rerank 混合检索语义引擎。
   - **业务写保护与智能组织（V3/V4）**：聊写工具冻结提案 + 保护性中断 + 外部超时 `outcome_unknown` 锁死防重；以及 V4 智能组织的不可变版本化岗位、Transactional Outbox 多实例租约调度与 Browser 人工接管。
3. **最后 30 秒（收口引导）**：把话筒递回面试官——“这几块里您最想先深入听哪一块？比如流式运行时的并发幂等、语义引擎怎么控 SQL 幻觉，还是业务中心写操作超时防重？”

### 10 分钟白板深挖串讲节奏

- **第 0–2 分钟**：在白板上画出「图 1（部署拓扑）」+「图 2（扩展依赖边界）」，点出双 Alembic 迁移链（宿主 29 表 vs AIWP 103 零外键表）。
- **第 2–5 分钟**：画一次流式聊天从 `POST /runs/stream` 到 SSE `end` 的左右并行泳道（HTTP 准入冻结 `RunPolicyBundle` → `create_or_reject` → 后台 `create_task` → 47 槽位 Agent 循环 → `StreamBridge` 推流）。
- **第 5–8 分钟**：挑 1 个企业深水区展开画状态机（推荐：**V3 写操作状态机含 `outcome_unknown` 锁死对账**，或 **V2 语义引擎编译 + 混合检索 + `query_checks` 闭环**，或 **V4 智能组织 Outbox 租约调度**）。
- **第 8–10 分钟**：主动讲 2 个你在工程里做过的取舍权衡（例如“为什么不用数据库物理外键”“为什么 `MODEL_PHYSICAL` 临时注入证据而不写进 Checkpoint”），体现架构思考深度。

---

## 七、简历项目描述 STAR 模板（按版本自选组合）

> **使用提示**：简历上每放 1 条，面试官就一定会顺着问 3 轮；请确保放上去的每一条，你都精读了对应的分册文档。

### 通用项目概述（放在简历项目标题下方）
> **AIWP（IntegerAI）企业级私有化 AI 平台 | 后端开发工程师**  
> 基于 Python、FastAPI、LangGraph、PostgreSQL（`pgvector`）与 Redis 构建的企业级智能体平台。采用“嵌入式运行时底座 + 受控 Extension 契约（`deerflow-extension-api`）”单向分层架构，围绕企业私域部署落地了多厂商模型中心、带语义层的 Data Agent、业务系统安全读写中心、WeKnora 知识中心及多岗位智能组织，独立维护 103 张零物理外键业务表与 24 个增量迁移。

### 分版本 STAR Bullet 备选池（任选 4–6 条写入简历）

- **[V1 嵌入式 Runtime 与流式可靠性]** 负责/参与智能体流式执行与并发调度底座，基于 `RunManager` 同线程活跃唯一约束、请求级 `Idempotency-Key` 载荷指纹校验及零 `await` 缝隙 `asyncio.create_task` 派发，消除断连取消竞态与并发写坏 Checkpoint 问题；结合 Redis `StreamBridge` 实现 `Last-Event-ID` 断线续传与 `event: gap` 状态自愈，并通过 7 项多进程门禁与租约心跳保障多实例高可用。
- **[V1 上下文工程与插件解耦架构]** 深度参与 41 个 Agent Middleware（47 槽位 + 5 个扩展锚点 `Placement`）上下文治理体系，实现 `RequestCompactionMiddleware` + `ContextCompactionGate` 双门控压缩、`RecursionBudgetMiddleware` 步数交付窗口与 `tool_search` 延迟工具发现，有效控制长程任务 Token 膨胀与工具调用死循环；基于单向依赖边界与双 Alembic 迁移链实现企业业务零侵入挂载。
- **[V1.5 认证隔离与企业模型中心]** 落地企业多用户安全隔离与 15 家模型供应商统一网关：实现 PAT 零通配严格路由白名单、账号 `token_version` 即时失效与 `session + X-Expected-User-Id` 防切号核验；构建个人 BYOK / 企业共享 / YAML 三层叠加模型视图，采用上下文绑定 Fernet 加密与 `ManagedChatModel` 每请求实时授权复核，配套 Memory/Redis 并发排队与 429 冷却退避以及 HMAC 签名多模态图片托管与 Base64 自动回退。
- **[V2 Data Agent 与语义引擎]** 落地支持 PG/MySQL/Oracle/SQLite 四方言的企业级 Data Agent 与语义层：通过 SQLGlot AST 只读策略与隐藏列强剥离守住数据安全底线，采用 `.private` 可信 CSV 描述符防模型捏造数据，并借助独立子进程 `exports_worker` 与 `integerai-tabular` 解决大文件 Excel 导出的 GIL 阻塞、公式注入及超 15 位数字精度丢失；基于 PostgreSQL `pgvector`（多维局部 HNSW）+ BM25 + RRF + Rerank 构建语义引擎，配套断点续跑编译、受控采样 PII 排除、后置 `query_checks` 告警与在线反馈纠偏闭环。
- **[V3 业务系统连接中心与 WeKnora 知识库]** 构建统一接入 REST/OpenAPI、远程 HTTP MCP 与容器隔离 `connector_worker` 自定义连接器的业务能力中心，实施“工具发现冻结 → 用户 Grant → `awrap_tool_call` 6 重实时复核”三关鉴权；针对外部写操作设计冻结提案、保护性中断、语义指纹防重索引与超时 `outcome_unknown` 锁死对账机制，杜绝大模型盲目重试引发双写事故；集成 WeKnora v2 知识中心，落地 50 MiB 分块上传、库级 ACL、`KnowledgeFirst` 强制首检与防污染历史对话的 `MODEL_PHYSICAL` 临时证据注入。
- **[V4 智能组织编排与 Browser Use 治理]** 落地支持流水线、主管派单与同侪移交三种拓扑的企业多智能体组织引擎，通过不可变版本化岗位/团队目录、持久化 Transactional Outbox（`aiwp_org_run_commands`）多实例租约调度与任务锁下实结 BIGINT Token 预算，打通跨轮次澄清返工、业务写审批联动及经验自动提炼为不可变组织 Skill；协同落地 Browser Use V4 企业治理（域名出口策略 Redis 广播、OA/BI 站点适配、`browser_handoff` 人工接管与 Shared OpenSandbox 容器池）。
