# V2：Data Agent 数据分析平台与企业级语义引擎

> [← 上一篇：V1.5 认证隔离与模型供应商中心](./03-v1.5-auth-isolation-and-model-center.md) ｜ [返回面试总纲](./00-overview-and-pitch.md) ｜ [下一篇：V3 业务系统中心与 WeKnora 知识库 →](./05-v3-business-center-and-knowledge-center.md)
>
> 配套源码字典：[modules/06 数据源与 Data Agent](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/06-data-sources-and-data-agent.md) · [modules/07 语义引擎](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/07-semantic-engine.md) · [walkthroughs/03 数据分析实战](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/walkthroughs/03-data-analysis-and-hybrid-policy.md)

---

## 一、一句话定位与解决的核心痛点

**一句话定位**：V2 是 AIWP 面向企业结构化数据的**全链路受控数据分析平台**，按演进分为三层：**D1 数据源安全基座（5 表） → D2/D3 Data Agent 与业务上下文 DBC（13 表） → 语义引擎 Semantic Engine（17 表 + `pgvector`）**，共 35 张零物理外键业务表、98 个 HTTP 接口（47 + 51）。

**直接把数据库连给大模型写 Text2SQL 会遇到 6 个致命痛点，V2 逐一给出了工程解法**：
1. **删库/拖库/越权查敏**：大模型写出 `DELETE`、`PG_SLEEP(60)` 或 `SELECT *` 把身份证号、工资列直接拉出来。
2. **大库表结构塞不下上下文、口径全靠猜**：企业 ERP 动辄上百张表、字段全是英文缩写、没有物理外键，直接塞 DDL 进 Prompt 既爆窗又容易拼错 JOIN 导致“扇出（Fanout）数据翻倍”。
3. **模型编造数据与 Excel 导出安全事故**：模型有时自己瞎编几个数字写进报告；或者导出 Excel 时，用户填的 `=HYPERLINK(...)` 触发**公式注入攻击**，18 位订单号/身份证号被 Excel IEEE-754 浮点数自动把后三位变成 `000`！
4. **大表导出或复杂计算卡死 Web 服务**：在 FastAPI 事件循环里直接用 `openpyxl` 写 10 万行 Excel 会把 Python GIL 和内存直接打崩。
5. **制度文档不读就乱写 SQL**：管理员明明上传了《销售复购率口径文档》，模型却偷懒跳过直接查库算错口径。
6. **业务纠偏沉淀不下来**：业务人员每次发现 AI 算错了都得在聊天里重新教一遍，团队知识无法复用。

> **面试必先划清一条边界：“上传销售表分析” vs “数据库查询分析”**
> - **上传文件分析**（用户传 Excel/CSV 到线程 `uploads/`）：不走 D1/D2；靠 V1 上传管线 + `markitdown` 转大纲 + Sandbox Python 画图写 `outputs/` + `present_files`。
> - **数据库查询分析**（本篇 V2）：经 D1 SQLGlot 只读护栏查询外部四方言库 → 原值私密落盘 `.private` CSV → 可选 Sandbox Python 深度分析 → 经独立子进程安全导出 Excel/CSV。

---

## 二、白板级技术架构图（D1 → D2/D3/DBC → 语义引擎三层全景）

```mermaid
flowchart TD
    subgraph Offline["离线配置与语义构建态 (管理员 / 维护者)"]
        D1Cfg["D1 数据源连接 (PG/MySQL/Oracle/SQLite)<br/>凭证加密 + 隐藏列 hidden_columns"]
        D2Cfg["D2 分析上下文扫描快照 + DBC 业务口径文档"]
        SemBuild["语义引擎 7 阶段编译 (aiwp_semantic_compile_units 断点续跑)<br/>受控采样画像(Opt-out PII) -> 隐式 FK 双阶段实证 -> 3-Way 合并"]
        SemIdx["发布 -> PostgreSQL pgvector 局部 HNSW 索引 (768/1024/1536)"]
        D1Cfg --> D2Cfg --> SemBuild --> SemIdx
    end

    subgraph Online["在线对话分析执行态 (员工交互 Session + Lead Agent)"]
        Admit["1. DataRunAdmission 冻结策略<br/>可见表/隐藏列/DBC版本/语义版本<br/>禁长期记忆 + 禁外部追踪"]
        SemSearch["2. search_semantics (替代 describe)<br/>授权投影 -> 词法BM25 + pgvector自适应<br/>-> RRF融合 + Rerank + BFS无扇出JOIN"]
        DBCInj["3. DBC MODEL_PHYSICAL 瞬态注入<br/>按真实 AIMessage.id 写已读回执"]
        SQLGate["4. query_data_source 执行前 4 重门禁<br/>DBC回执核验 -> SQLGlot 30.23.0 AST只读<br/>-> 隐藏列前置投影 -> 源库只读会话"]
        PostChk["5. 零IO后置 query_checks<br/>AST检测扇出/行翻倍/日期/枚举 最多2条告警"]
        Pub["6. 发布 .private CSV (Sandbox可读, 禁直接下载)<br/>+ 隔离目录权威描述符 .json"]
        Export["7. 独立可终止子进程 exports_worker<br/>校验SHA-256 + integerai-tabular 防公式注入/精度保护"]

        Admit --> SemSearch --> DBCInj --> SQLGate --> PostChk --> Pub --> Export
    end

    subgraph Feedback["在线纠偏闭环"]
        FB["员工纠偏投稿 / 历史SQL挖掘<br/>-> SQLGlot PII脱敏 -> 提炼提案 -> 采纳/复活墓碑"]
    end

    SemIdx -.提供已发布版本.-> SemSearch
    Pub -.交付查询反馈.-> FB
    FB -.合入草稿并发布.-> SemIdx
```

---

## 三、全量功能项详解（3 大层级 · 16 个核心功能项）

### 第一层：D1 数据源安全管理（5 张表，18 个 HTTP 接口）

#### 功能 1：四方言数据库连接、凭据加密与 SQLite 受控上传
- **初学者通俗理解**：就像企业版的 Navicat/DataGrip 连接管理器，支持接入 **PostgreSQL（默认 `sslmode=prefer`）、MySQL（`pymysql`）、Oracle（Thin 驱动 `oracledb==26.0.1`）和上传的 SQLite 文件**。
- **底层安全细节**（[`app/aiwp/data_sources/`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/)）：
  - 数据库密码加密存在 `aiwp_data_source_secrets` 表，网络连通性测试与 SQL 查询全部在控制面 SQL 事务之外执行。
  - **Oracle 专属加固**（[`oracle_transport.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/oracle_transport.py)）：为 Oracle Thin 驱动固定解析后 IP、SNI 并防重定向边界，杜绝 SSRF。
  - **上传 SQLite 隔离**：`POST /data-sources/{id}/sqlite-file`（Nginx 放宽至 201M）存入独立配额预算目录，与线程 Workspace/Sandbox 物理隔离，防止模型用 `bash` 篡改源库文件。

#### 功能 2：SQLGlot AST 静态只读护栏 + 隐藏列前置投影 + 源库会话只读（三道防线）
- **为什么不能用正则表达式防写库？** 正则极其容易被注释（`/*...*/`）、换行、嵌套 CTE（`WITH x AS (DELETE ...) SELECT ...`）或厂商方言函数绕过！
- **AIWP 三层硬防线**：
  1. **AST 语法树校验（[`sql_policy.v1.json`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/sql_policy.v1.json)）**：严格锁定 `sqlglot==30.23.0`，解析 SQL 成完整抽象语法树，**拦截 48 类写/DDL/事务/命令 AST 节点**（`Insert`/`Update`/`Delete`/`Copy`/`Pragma`/`Into` 等）、高危函数（`PG_SLEEP`/`PG_READ_FILE`/`LOAD_FILE`/`NEXTVAL`）与系统表目录；同时贴心兼容 MySQL 的 `SHOW TABLES/COLUMNS/INDEX` 与 `DESCRIBE`（自动规范化为安全只读查询）。
  2. **隐藏列前置投影（[`sql_metadata.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/sql_metadata.py)）**：无论在 Agent、手工查询、表预览还是语义试算中，**在 JOIN、CTE 和聚合之前**就展开通配符并按授权列投影——只要 SQL 里的 `SELECT *` 或任何子查询触达 `hidden_columns`（如身份证号、底薪），连源库门都进不去就直接报错拦截！
  3. **源库原生只读护栏**：PostgreSQL 强制开启只读事务 + `search_path=pg_catalog` + 语句超时；SQLite 启用 C 级 Authorizer 回调；结果集受行数、字节数、列数与存储配额多重上限裁剪。

#### 功能 3：控制面严格锁序、查询审计与跨 Gateway 组织查询路由
- **无物理外键下的防死锁协议**：写控制面数据严格按 **`线程父行 → 预算咨询锁 714150004 → 按 source_id 排序锁 SourceRow → 子记录（ExecutionRow/QueryContextRow）`** 顺序加锁。
- **跨 Gateway 组织查询路由（[`routing.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/routing.py)）**：多实例下由持有 PG 会话级咨询锁 **`714150003`** 的领导节点负责真实执行 SQL；领导节点通过在共享目录写 `.aiwp-data-route-{token}` 并在 `aiwp_data_query_routes` 表每 10 秒续约租约证明“锁 + 共享存储卷一致”。只有 `queued`/`claimed` 状态允许切节点接管，**已发往源库的查询永不盲目重查**，只按原 `query_id` 对账。

---

### 第二层：D2/D3 Data Agent 与业务上下文 DBC（13 张表，29 个 HTTP 接口）

#### 功能 4：分析上下文、异步 Schema 扫描快照与线程绑定
- **初学者通俗理解**：连上数据库（D1）后，管理员要创建一个“分析上下文（Analysis Context）”：一键异步扫描（`aiwp_data_source_scan_jobs`）生成冻结的表/列结构快照（`aiwp_data_source_snapshots`），把敏感列标为 `hidden_columns`，给表和字段写中文注释（`aiwp_data_source_annotations`）。
- **线程绑定**：员工在聊天窗口最多可同时绑定 **3 个**数据源分析上下文（`aiwp_thread_data_sources`，带乐观锁 `revision` 防并发覆盖），支持“已编译语义的库”与“未编译原始目录库”混绑！

#### 功能 5：`DataRunAdmission` 强准入冻结与交互+主 Agent 守卫
- **底层实现**（[`data_agent/admission.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/admission.py#L52-L176)）：
  - **严格准入边界**：普通路径下强制要求 `auth_source == "session"`（拒绝定时任务/PAT 绕过）且 `assistant_id in {None, "lead_agent"}`（拒绝自定义子 Agent 直接跑绑定分析；仅有 V4 智能组织走受信任组织路由例外）。
  - **一次冻结，全程防漂移**：Run 创建前在锁内冻结可见表/列、隐藏列、DBC 版本与语义版本，落库 `aiwp_data_run_snapshots`，同时强行返回 `RunPolicy(memory_write_allowed=False, external_tracing_allowed=False)`——**彻底阻断企业财务/业务明细泄漏进长期记忆或第三方 Tracing 平台**！

#### 功能 6：内存预算护栏与 V2 动态工具切换
- **内存护栏（[`run_guardrail.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/run_guardrail.py)）**：`RunGuardrailState` 限制单次 Run 最多翻 **20 页**元数据、最多派发 **20 次** SQL（按调用去重）、累计尝试 **50 次**、总单调时钟耗时 **300 秒**。派发前被策略拒绝的调用退还额度；SQL 语法/拼写等可自修错误不计入源库连续故障熔断，让模型有机会自己改对。
- **6 个数据工具的智能暴露**（`DataToolsMiddleware._view()`，挂在 `Placement.MODEL_PHYSICAL`）：`list_data_sources`、`describe_data_source`（开启语义融合后**自动替换为 `search_semantics`**）、`query_data_source`、`read_database_context`（无口径文档时自动隐藏）、`submit_analysis`。元数据页数用完只藏元数据工具，总预算用完藏全部查询工具，逼迫模型基于已有结果收敛作答。

#### 功能 7：业务上下文（DBC）瞬态注入与 `AIMessage.id` 已读收据强制校验
- **解决什么痛点**：管理员上传了《2026 销售指标口径说明.docx》并发布版本（`aiwp_data_business_context_versions`，附件独立记入 `aiwp_data_business_context_storage_budget`）。怎么防止模型既不污染对话历史、又绝对不能跳过口径文档瞎写 SQL？
- **极巧妙的闭环机制**（[`business_context/runtime.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/business_context/runtime.py)）：
  1. `DataToolsMiddleware.awrap_model_call()` 在每次物理请求前瞬态注入核心口径包和文档目录（不进 Checkpoint）；
  2. 模型返回后，后端取该条真实的 **`AIMessage.id`** 在 `aiwp_data_business_context_loads` 表落一笔**已读收据**；
  3. 接下来模型调用 `query_data_source` 派发 SQL 前，`require_query()` **强制二次核验该收据存在且文档哈希未漂移**，没读过口径或口径已变更直接拦截不准查库！

#### 功能 8：`.private` 可信 CSV 发布、`submit_analysis` 与独立子进程安全导出（D3）
- **解决什么痛点**：SQL 查出 5 万行结果，不能全塞进 LLM 上下文（会爆窗），又要让 Sandbox 里的 Python 脚本能读全量数据画图做统计，同时还绝对不能让用户或模型绕过公式安全检查把原始 CSV 直接下载走，也不能让沙箱脚本偷偷改写查询元信息！
- **D3 架构神来之笔**（[`publication.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/publication.py)、[`exports.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/exports.py)、[`integerai_tabular`](../../../autonomous-ai-work-platform/backend/packages/tabular/integerai_tabular/__init__.py)）：
  1. **数据与元数据物理分离**：SQL 查完后（检查 Sandbox 支持共享挂载 `uses_thread_data_mounts=True`，远程无挂载直接拒绝），流式把原值 CSV 写进 `{outputs}/.private/.data-agent-inputs/{query_id}.csv`（Sandbox 内 Python 可读，但 `/artifacts` 下载接口经 `file_visibility.py` **严禁下载 `.private` 目录**）；而包含 SHA-256、归一化前列类型（`result_types.py`）和 UI 预览的**权威描述符 `.json` 写在 Sandbox 挂载目录之外的受控目录 `data-agent-publications/`**，沙箱脚本根本碰不到、改不了！
  2. **可核验交付**：模型用 Python 画完图后调 `submit_analysis` 核验 `query_id` 属本人本轮成功查询，再在 `present_files` 前由 `delivery_publication.py` 规范化并强校验 `AnalysisManifest`。
  3. **独立可终止子进程安全导出**：用户点“导出 Excel/CSV”（`GET /api/threads/{tid}/data-queries/{qid}/export`），后端在并发配额（全局默认 2、每用户默认 1）下起**独立子进程 `exports_worker.py`**（彻底隔离 `openpyxl` 的 CPU/GIL 和内存峰值，支持超时强杀），核对 `.private` CSV 的 SHA-256 后，调用共享包 **`integerai-tabular`**（不重查源库！）：
     - `csv_cell()`：对非信任数值列以 `=`、`+`、`-`、`@` 或控制/制表符开头的字符串加单引号 `'` 中和 **Excel 公式注入**，同时放行合法负数；
     - `excel_cell()`：把**超过 15 位有效数字的大整数/高精度小数强制转为文本单元格**（彻底解决 Excel IEEE-754 精度丢失把 18 位订单号/身份证末尾变 `000` 的生产经典坑！），并拒绝超 32,767 UTF-16 码元或非法 XML 控制字符。

---

### 第三层：V2 语义引擎（Semantic Engine，17 张 PG 表 + `pgvector`，51 个 HTTP 接口）

> **初学者用一句话理解语义引擎**：如果说数据库表结构是“一堆没有说明书的零件”，语义引擎就是 AIWP 自动帮企业整理出一本**“带实证关系、带口径公式、支持向量+关键词秒搜的《企业数据字典与指标百科》”**，并且完全建在本地 PostgreSQL + `pgvector` 上，**无需额外部署 Milvus/Qdrant 等独立向量库**。

#### 功能 9：体验优先治理模型（Scope / 草稿 / 单步发布 vs 双人审阅 / 冲突裁决）
- 每个 `(tenant, source_id, context_id)` 对应一个 `SemanticScopeRow`，管理 6 类结构化语义资产：**`entity`（表实体）、`attribute`（字段）、`glossary`（术语）、`metric`（认证指标）、`sql_attribute`（计算属性）、`sql_example`（典型问答 SQL）** 以及表间关联边 `aiwp_semantic_relationships`。
- **Experience-First 默认姿势**：默认 `require_two_person_review=false`，单维护者支持 `POST /draft/publish` 一键原子发布；高敏共享源可切换开启双人审阅（提交 → 审阅人批准发布或驳回，支持版本一键 `/rollback`）。草稿采用 3-Way 合并保留人工编辑/认证/墓碑，冲突进 `aiwp_semantic_draft_conflicts` 由用户选覆盖或保留，不搞粗暴硬拒。

#### 功能 10：受控采样列画像与 Opt-out PII 自动排除
- **解决什么痛点**：只看字段名 `status INT`，模型根本不知道 `1` 是待支付还是已取消；只看 `dt VARCHAR`，不知道里面存的是 `2026-01-01` 还是 `20260101`！
- **工程平衡设计**（[`profiling.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/profiling.py)、[`pii_classifier.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/pii_classifier.py)）：
  - 默认开启受控采样（`sampling_enabled=true`），采用 **Opt-out（自动排除）而非繁琐的手工白名单**：自动跳过全部 `hidden_columns` 以及经 metadata-only 分类器识别的疑似 PII 列（手机号、身份证、邮箱、银行卡等）。
  - 单表流式采样上限 **1000 行**，受源库共享信号量保护（**优先让路在线交互查询**）；大表对高概率枚举列追加有界 `SELECT DISTINCT` 探测；画像结果缓存进 `aiwp_semantic_profile_cache`（24h TTL）。

#### 功能 11：原生 7 阶段 LLM 编译流水线与细粒度断点续跑（`aiwp_0024`）
- **为什么大库不能把 120 张表一次性发给 LLM 编译？** 既会超输入上下文，又会因为输出被截断失败，中途超时还前功尽弃！
- **7 阶段编译流水线**（[`native_compiler.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/native_compiler.py)、[`continuation.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/continuation.py)）：
  1. **输入准备**：抽取视图定义（把同库隐藏列替换为 `[hidden_column]`）与 DBC 分块（最多 4 块 × 24 KiB）。
  2. **受控画像**：执行上述采样缓存。
  3. **Stage 1 目录编译（装箱 + 递归二分）**：超过 24 列的宽表预拆分且首片保留 PK/FK/时间列；普通表用 **First-Fit Decreasing 装箱算法**严守 `compile_metadata_kb=96 KiB` 和 `compile_model_response_kb=192 KiB`；如果 LLM 输出仍被截断，自动**递归二分重跑（最深 5 层）**！
  4. **Stage 2 关联推断**：结合物理 FK + 向量/词法召回 Top 10 目标表（自动识别并合并 `approver_id_1..N` 编号列族）推断隐式关联。
  5. **Stage 3 知识提炼**：从 DBC（强制携带原文引用锚点）与视图计算逻辑中提炼 `metric`/`glossary`/`sql_attribute`/`sql_example` 与枚举补丁。
  6. **Stage 4 双阶段 FK 实证（见功能 12）**。
  7. **Stage 5–7 分析依据、描述补盲与 3-Way 合并**：`analysis_hints.annotate()` 自动识别小字典表（2–200 行）、表主体粒度、时间角色、状态规则与桥表；再对短描述或新证实 FK 补盲；最后 3-Way 合并（无冲突且配 `auto_publish_if_clean` 可在嵌套 Savepoint 自动发布）。
- **跨段断点续跑（`aiwp_semantic_compile_units`）**：每个编译单元的脱敏结果（**绝不存原始数据行**）独立落盘。作业超时或租约过期时，只要本段有新进展就立刻无退避重排续跑；无进展则退避 3 次后转 `paused`，管理员调 `/compile-jobs/{id}/resume` 无缝接续，大库编译再也不怕中途超时白干！

#### 功能 12：物理 + 隐式 FK 双阶段实证与 4 方言指标试算
- **双阶段 FK 实证（[`fk_verifier.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/fk_verifier.py)）**：AI 猜出来 `orders.uid -> users.id` 到底对不对？用真数据验证！
  - **Stage A（有索引点查）**：对有索引的目标基表（**绝不查视图防慢查询**）发起有界 `SELECT DISTINCT ... WHERE col IN (...)` 点查；
  - **Stage B（无索引/超时回退）**：在内存中用样本包含率计算匹配度；
  - **硬门槛**：`matched == 0` 直接否决、匹配率 `< 90%` 拒绝、**`>= 90%` 才晋升为 `business_verified`**！
- **4 方言指标校验与实时试算**（`validator.py`、`metric_preview.py`）：发布前校验指标 SQL 合法性（PG 用临时空表 `EXPLAIN`、SQLite 用内存空表、MySQL/Oracle 走静态 AST），支持工作台一键实时试算指标值。

#### 功能 13：权限感知混合检索引擎（`pgvector` HNSW + BM25 + RRF + Rerank + 无扇出 JOIN 规划）
- **核心在线召回管道（[`retrieval.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/retrieval.py)）**：
  1. **先做权限裁剪（`project_version()`）**：根据当前用户实时可见列 `physical_visibility()`，剔除墓碑、失效、试跑失败及任何依赖了 `hidden_columns` 的资产，得到严格授权集 `visible_keys`。
  2. **词法召回（`lexical_index.py`）**：**仅在授权集合上**计算 4 字段加权 BM25 + 名称精确匹配加成。
  3. **自适应向量召回（`vector_index.py`）**：`aiwp_semantic_embeddings` 用 `PgVectorType` 建了 **3 个按维度（768 / 1024 / 1536）拆分的局部 HNSW 余弦索引** + 双缓冲索引代数 `aiwp_semantic_index_generations`。
     - 当授权资产 `<= 3000` 条时，直接走 `unnest(visible_keys)` **精确余弦计算**（零召回损失且毫秒级）；
     - 当 `> 3000` 条且维数命中 `{768, 1024, 1536}` 时，走局部 HNSW 索引再按 `visible_keys` 后过滤，若后过滤结果不足自动回退精确扫描！
  4. **RRF 融合 + Scope Rerank**：采用 RRF（`k=60`，弱正文词法降权 `0.05`，业务资产加成 `1.15`）；若 Scope 绑定了 Rerank 模型则对 Top 20 重排（精确主名永远置顶）——**高分细节：仅更换 Rerank 模型不触发向量索引重建！**
  5. **已验证优先 BFS JOIN 规划（`join_planner.py`）**：优先选物理 FK 与 `business_verified` 边规划最短无扇出 JOIN 路径，并带默认角色消歧（如 `created_by` vs `approver_id`）。

#### 功能 14：运行时 `search_semantics` 替换、游标去重与零 IO 后置 `query_checks`
- **4 模式统一工具**：冻结 `semantic_fusion_enabled=True` 后，隐藏 `describe_data_source`，暴露统一的 `search_semantics(mode="search"|"describe"|"join_paths"|"metric")`。分页采用字节/字符双上限 + HMAC 签名游标，并与最近 64 条上下文里的历史结果比对哈希，重复已见项自动压缩成轻量 `reused_refs` 省 Token！
- **零 IO 后置 SQL 体检（[`query_checks.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/query_checks.py)）**：模型跑完 `query_data_source` 后，**不查源库、不调 LLM**，纯内存解析刚执行的 SQL AST + 缓存的授权语义投影，自动检测 **5 类经典分析陷阱**：
  1. `possible_join_fanout`（多对多/一对多 JOIN 聚合导致金额翻倍）；
  2. `possible_row_multiplication`（行膨胀）；
  3. 日期存储格式不匹配（如字段存 `YYYYMMDD` 却拿 `YYYY-MM-DD` 过滤）；
  4. 枚举码值不匹配（如库里存 `PAID` 却写 `已支付`）；
  5. 查询时间范围超出样本数据时间窗。
  最多附带 **2 条 `analysis_warnings`** 注入当次 `ToolMessage` 提醒模型自纠！

#### 功能 15：D1/D2/DBC 漂移同步失效（`policy_epoch` 强一致）
- **解决什么痛点**：如果管理员刚把 `salary` 列设成 `hidden_columns`，但语义引擎的向量索引和画像缓存里还残留着基于 `salary` 算出来的指标，在线检索岂不是泄露了？
- **原子联动防线**：隐藏列变更在**同一 SQL 写事务**中同步调用 `validity.py::drift_hook("hidden")` → 递增 `scope.policy_epoch`、清空画像缓存、退休旧向量代次、将受影响反馈提案标 `stale`、更新 `aiwp_semantic_validity`。在线检索在 Embedding、PG 向量扫描、Rerank 前后均复检 `policy_epoch`，一旦漂移立刻重刷丢弃脏资产！

#### 功能 16：在线反馈投稿 + 历史 SQL 挖掘纠偏闭环
- **全闭环演化**（[`feedback_service.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/feedback_service.py)、`feedback_mining.py`、`sql_redactor.py`）：
  - 业务员工对本人交付的查询一键提交纠偏投稿；管理员也可启动后台挖掘作业（`aiwp_semantic_mining_jobs`）分析历史成功/修复 SQL 和 4 类在线治理信号（`aiwp_semantic_usage_signals`：未认证指标/未验证关联/零命中/SQL 修复）。
  - 所有 SQL 进入 LLM 提炼前先经 **SQLGlot AST 级 PII 脱敏**（擦除具体人名/手机号字面量）；管理员审阅采纳提案时遇同名或墓碑冲突默认 `409` 展示对比，确认传入 `conflict_strategy="overwrite"` 可覆盖或**复活墓碑**，勾选 `auto_publish=True` 则在嵌套 Savepoint 中原子发布（发布失败只回滚发布、保留已合入的草稿）。

---

## 四、核心架构设计与技术权衡（Why not X?）

| 架构问题 | AIWP 方案 | 备选方案及放弃原因 |
| --- | --- | --- |
| **为什么用 PostgreSQL `pgvector` 局部 HNSW 而不是单独部署 Milvus/Qdrant？** | PG 原生 `pgvector` + 3 套分维度（768/1024/1536）局部 HNSW + `<=3000` 精确回退 | ① 私有化部署运维少一个重量级组件；② 最关键的是 **权限裁剪（`visible_keys`）与 `policy_epoch` 漂移事务能和业务表保持强一致**，避免独立向量库同步延迟导致已隐藏敏感列漏出！ |
| **为什么导出 Excel 要起独立子进程 `exports_worker.py`？** | 受控并发配额下 fork/spawn 独立 Python 子进程 + SHA-256 核验 | `openpyxl` 序列化大 Excel 既是 CPU 密集（锁 Python GIL 卡死整个 Gateway 的 SSE 流）又吃大量内存且难以回收；独立子进程跑完即释全部 OS 内存，超时可直接 `kill` 不伤主进程。 |
| **为什么原始 CSV 放 `.private`、元数据 `.json` 放 Sandbox 外面？** | `.private` 禁公开下载、描述符放挂载外 | 既满足 Sandbox Python 读全量数据做深度统计画图，又防止用户绕过公式注入中和直下原表，更防止沙箱里失控的 Python 脚本伪造查询元信息欺骗导出器。 |
| **为什么后置 `query_checks` 设计成纯内存 AST 检查而不是再调一次小模型 Review SQL？** | 利用内存缓存的授权投影做零 IO、零 LLM 确定性 AST 体检 | 零额外延迟、零额外 Token 成本、零随机幻觉；用确凿的粒度和枚举元数据精准抓出扇出/日期/枚举五大高频坑。 |
| **为什么采样画像采用 Opt-out 自动排除 PII 而不是全手工勾选白名单？** | 默认开启采样 + 自动跳过 `hidden_columns` 与疑似 PII（Experience-First） | 一个 100 张表 2000 个字段的库让管理员逐列手工勾选白名单，用户根本不会用；Opt-out 既守住敏感数据底线，又保证冷启动开箱即用。 |

---

## 五、关键数据表 / 接口 / 源码速记卡

- **35 张零外键 PG 表**：
  - **D1（5）**：`aiwp_data_sources`、`aiwp_data_source_secrets`、`aiwp_sql_executions`、`aiwp_data_source_storage_entries`、`aiwp_data_query_routes`
  - **D2/D3（7）**：`aiwp_data_source_analysis_contexts`、`scan_jobs`、`snapshots`、`annotations`、`aiwp_thread_data_sources`、`aiwp_data_run_snapshots`、`aiwp_data_query_contexts`
  - **DBC（6）**：`aiwp_data_business_contexts`、`versions`、`requests`、`loads`（`AIMessage.id` 收据）、`assets`、`storage_budget`
  - **语义引擎（17）**：`aiwp_semantic_scopes`、`versions`、`items`、`relationships`、`draft_conflicts`、`validity`、`compile_jobs`、`compile_units`（断点续跑）、`reviews`、`requests`、`index_generations`、`embeddings`（`pgvector`）、`profile_cache`、`feedback_proposals`、`feedback_submissions`、`mining_jobs`、`usage_signals`
- **核心路由**：D1 `/api/aiwp/v1/data-source*`（18）、D2/D3 `/api/aiwp/v1/data-analysis*` + `/api/threads/{tid}/data-*`（17）、DBC `.../business-context*`（12）、语义引擎 `/api/aiwp/v1/semantic/*`（51）。
- **核心源码锚点**：
  - SQL 护栏：[`data_sources/sql.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/sql.py)、[`sql_policy.v1.json`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/sql_policy.v1.json)、[`sql_metadata.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_sources/sql_metadata.py)
  - 准入、发布与导出：[`data_agent/admission.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/admission.py)、[`publication.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/publication.py)、[`exports.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/exports.py)、[`integerai_tabular`](../../../autonomous-ai-work-platform/backend/packages/tabular/integerai_tabular/__init__.py)
  - 语义编译、检索与体检：[`semantic/native_compiler.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/native_compiler.py)、[`fk_verifier.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/fk_verifier.py)、[`retrieval.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/semantic/retrieval.py)、[`data_agent/query_checks.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/data_agent/query_checks.py)

---

## 六、面试官高频连环追问（3 轮递进实战 Q&A）

### Q1：你们怎么做 Text2SQL 才能防止大模型删库、拖慢生产库或者把员工工资/身份证查出来？
- **第 1 轮（主回答）**：靠“准入冻结 + 三层 SQL 护栏 + 结果隔离”五重防线。① 静态用锁版本的 `sqlglot==30.23.0` 解析 AST 拦截 48 类写/DDL/高危函数节点；② `sql_metadata.py` 在 JOIN/CTE 之前展开通配符，任何触达 `hidden_columns` 的 SQL 直接拒发；③ 源库强制只读事务 + 语句超时 + 行数/字节/配额裁剪；④ Run 准入关闭长期记忆与外部追踪，防查询结果外泄。
- **第 2 轮（深挖：如果管理员在系统运行中突然新加了一个隐藏列，已经编译发布的语义层向量索引会不会把这列泄露出去？）**：不会！新增隐藏列会在**同一数据库事务**触发 `drift_hook("hidden")`：递增 `scope.policy_epoch`、清空画像缓存、退休旧向量代次并更新有效性叠加层；在线 `search_semantics` 在 Embedding、PG 扫描和 Rerank 前后都会复核 `policy_epoch`，且最前面先算 `physical_visibility()` 剥离所有依赖隐藏列的指标与属性。
- **第 3 轮（极限追问：如果用户导出的数据库内容本身带恶意文本或 18 位长订单号，导出 Excel 怎么防翻车？）**：原始查询结果落盘 `.private` 目录禁止直接下载，必须走 `/export` 启动独立子进程 `exports_worker.py` 校验 SHA-256，再用 `integerai-tabular` 做公式注入中和（对 `=+-@` 等前缀加单引号、放行合法负数）并把超过 15 位有效数字的大整数强制存为文本单元格，彻底防精度截断和公式执行。

### Q2：企业数据库有一两百张表、还没建物理外键，你们的语义引擎怎么做到既不爆上下文又减少 JOIN 幻觉？
- **第 1 轮（主回答）**：分“离线实证编译”和“在线混合检索 + 后置体检”两阶段。离线 7 阶段编译器用 FFD 装箱严守 96 KiB 输入/192 KiB 响应上限（宽表预拆、截断自动二分、按 `compile_units` 断点续跑），结合 1000 行受控采样画像和双阶段 FK 实证把真实关联沉淀成 `business_verified` 资产；在线用 `search_semantics` 替代 `describe_data_source`，通过权限过滤 + BM25 + `pgvector` 自适应向量检索 + RRF + Rerank + BFS 无扇出 JOIN 规划精准召回相关表和认证指标。
- **第 2 轮（深挖：双阶段 FK 实证具体怎么防大表扫死库？）**：Stage A 只对**有索引的基表**（绝不查视图）发起有界 `SELECT DISTINCT ... WHERE col IN (...)` 点查；无索引或超时自动回退到 Stage B 内存样本包含率验证；只有匹配率 `>= 90%` 才晋升为 `business_verified`，`0` 命中直接否决。同时采样受源库共享信号量保护，优先让路在线交互查询。
- **第 3 轮（极限追问：模型拿到语义后还是写出了多对多 JOIN 扇出或者日期格式写错了怎么办？）**：在 `query_data_source` 执行后挂载零 IO、零 LLM 的纯内存 AST 体检 `query_checks.py`，对照缓存的授权语义投影精准揪出 `possible_join_fanout`、行膨胀、日期格式、枚举码和超时间窗 5 类问题，附带最多 2 条 `analysis_warnings` 注入 `ToolMessage` 让模型当场自纠；如果确实是口径缺漏，员工还能一键纠偏投稿进反馈闭环。

### Q3：为什么你们的向量检索要在 `<=3000` 条时切精确余弦、超过 `3000` 条才走 HNSW 索引？
- **主回答**：这是经典的 **“带权限后过滤（Post-filtering）的 HNSW 召回退化”** 工程权衡！当带权限集合 `visible_keys` 过滤时，如果数据量本来就 `<= 3000` 条，在 PG 里直接 `unnest(visible_keys)` 算精确余弦只需几毫秒且 100% 无损；当资产规模超过 `3000` 条且维数命中 `768/1024/1536` 时才走局部 HNSW 索引加速，并做后过滤——一旦发现后过滤后返回条数不足，还会自动兜底回退精确扫描，兼顾了速度和权限安全下的召回率。

### Q4：你们怎么确保模型在写 SQL 之前真的看过了管理员上传的业务口径文档（DBC）？
- **主回答**：不是靠 Prompt 口头提醒，而是用**服务端落库收据强卡控**！每次物理发模型请求前，`DataToolsMiddleware` 在 `MODEL_PHYSICAL` 瞬态注入口径文档（不污染历史消息），模型响应后后端把真实的 `AIMessage.id` 和文档哈希写入 `aiwp_data_business_context_loads`；模型调用 `query_data_source` 前，`require_query()` 必须核验该已读收据存在且哈希未漂移，否则直接拒绝派发 SQL。
