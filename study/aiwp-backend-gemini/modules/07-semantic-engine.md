# 业务模块 07：Data Agent 语义引擎（Semantic Engine）

> [← 上一章：数据源与 Data Agent](./06-data-sources-and-data-agent.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：文件、沙箱与 Browser Use V4 →](./08-files-workspace-sandbox-and-browser.md)

**真实用户动作开场**：企业 ERP 数据库有 120 张表、字段全是英文缩写且缺少物理外键。业务管理员在语义工作台选好编译模型点击“一键冷启动编译”，后端在后台自动完成表采样画像（自动排除疑似 PII 与隐藏列）、隐式外键实证、字典表映射、指标/术语提炼与分析依据生成，随后点击“发布”同步构建 `pgvector` 向量索引；此后业务经理在聊天中问“上月华东大区退单率”，Agent 无需大海捞针读 120 张表结构，直接通过 `search_semantics` 命中认证指标、最优已验证 JOIN 路径与枚举含义，写完 SQL 后还自动触发后置 `query_checks` 帮模型避开扇出（Fanout）翻倍陷阱；若某次口径有误，员工一键纠偏投稿，管理员提炼合入即可闭环演化。

---

## 1. 职责与边界

- **解决什么问题**：解决传统 Text2SQL 的四大痛点——① 大库表结构塞不下上下文、② 隐式外键与多路径 JOIN 易产生扇出错误、③ 业务指标口径/枚举值/日期存储格式靠模型瞎猜、④ 线上纠偏无法沉淀为团队资产。
- **谁使用**：`admin` / `business_admin`（共享数据源语义维护者：冷启动/增量编译、草稿编辑、指标试算、单步发布/双人审阅、反馈采纳）、个人私有数据源所有者（管理本人私有 Scope）、以及普通员工（在 V2 Phase 3 对话中透明使用已发布语义，并可对本人成功交付的查询提交在线纠偏反馈）。
- **依赖哪些模块**：**PostgreSQL + `pgvector` 扩展（强依赖，修订 `aiwp_0024`）**、AIWP 模型服务（Chat 编译 + Embedding 向量化 + 可选 Rerank）、D1 数据源只读连接与并发池（受控采样/FK 点查/试算）、D2 分析上下文与 DBC 同步漂移钩子。
- **哪些工作交给外部系统**：编译 LLM、Embedding 和 Rerank 推理通过 AIWP `ModelProviderService` 调用外部模型服务；向量检索与部分 HNSW 索引完全由本地 PostgreSQL `pgvector` 承接，**不引入独立向量数据库**。

---

## 2. 代码地图与首处断点

| 模块 | 关键文件（均位于 [`backend/app/aiwp/semantic/`](../../../../backend/app/aiwp/semantic/) 及 `data_agent/`） | 核心职责 |
| --- | --- | --- |
| **配置、模型与仓储** | `config.py`, `models.py`, `repository.py`, `permissions.py`, `identity.py`, `pgvector_type.py` | `SemanticConfig`（`compile_metadata_kb=96`、`compile_model_response_kb=192`）、17 张语义表、`source -> context -> scope` 锁序 |
| **原生编译与续跑引擎** | `compile_plan.py`, `native_compiler.py`, `jobs.py`, `continuation.py`, `compile_meter.py`, `diff_engine.py`, `view_knowledge.py` | 冷启动/增量计划、7 阶段编译流水线、`aiwp_semantic_compile_units` 断点续跑、3-way 合并与冲突保留 |
| **画像、PII、拓扑与 FK 实证** | `profiling.py`, `pii_classifier.py`, `sampling_policy.py`, `enum_provenance.py`, `topology.py`, `fk_recall.py`, `fk_verifier.py`, `temporal.py`, `analysis_hints.py` | 采样画像（限 1000 行/表）、metadata-only PII 分类、物理 FK/桥表/分表族识别、双阶段 FK 实证、字典表提取与粒度/时间/状态分析依据 |
| **校验、试算与发布治理** | `validator.py`, `dry_run.py`, `metric_preview.py`, `governance.py`, `validity.py`, `service.py` | 4 方言 SQL/指标校验（PG 临时空表 `EXPLAIN` / SQLite 内存空表 / MySQL&Oracle 静态）、单步发布 vs 双人审阅、D1/D2/DBC 同步 `drift_hook` |
| **混合检索与 JOIN 规划** | `index_control.py`, `vector_index.py`, `embedding_text.py`, `lexical_index.py`, `hybrid_ranker.py`, `retrieval.py`, `join_planner.py` | `v5` 文本策略、`pgvector` 精确/部分 HNSW 自适应检索、授权语料 BM25、RRF 融合 + Scope Rerank（`aiwp_0023`）、已验证优先 BFS JOIN 路径规划 |
| **运行时集成与反馈闭环** | `data_agent/{semantic_tool,semantic_page,query_checks,submission,learning}.py`, `semantic/{feedback_service,feedback_mining,feedback_refiner,sql_redactor,usage_signals,router}.py` | `search_semantics` 替换 `describe_data_source`、签名游标与上下文去重、后置 5 类 `analysis_warnings`、SQLGlot PII 脱敏与反馈提炼/覆盖/复活墓碑、51 个 HTTP 接口 |

> **第一处值得打断点的位置**：[`app/aiwp/semantic/service.py::SemanticService.search`](../../../../backend/app/aiwp/semantic/service.py) 与 [`app/aiwp/data_agent/semantic_tool.py::search_semantics`](../../../../backend/app/aiwp/data_agent/semantic_tool.py)。  
> **原因**：这是语义引擎在线服务的核心交汇点，能同时观察权限裁剪 `project_version()` → 词法 BM25 + `pgvector` HNSW/Exact 检索 → RRF 融合 + Rerank → 字节/字符双预算分页与上下文去重。

---

## 3. 配置与执行

### 3.1 体验优先默认策略与开关

- `config.semantic.enabled` 默认 `false`；启用后需 PostgreSQL 升级至 `aiwp_0024` 且安装 `pgvector`。
- **Experience-First 默认值**：`require_two_person_review=false`（单维护者支持一步 `POST /draft/publish` 原子发布；共享源可选开启双人审阅）；`sampling_enabled=true`（opt-out 姿势：默认开启画像采样并自动排除 `hidden_columns` 和疑似 PII，无需逐列手工勾选白名单）；`hybrid_retrieval_enabled=true`、`fk_target_lookup_enabled=true`、`feedback_enabled=true`。
- **锁序铁律**：所有写操作严格按 **`SourceRow` → `ContextRow` → `SemanticScopeRow`** 加 `FOR UPDATE` 锁（编译作业入队额外先拿 PG 事务锁 `714150017` 控并发），获取锁后重读 `UserRow` 复鉴权；所有 LLM、Embedding、Rerank 与源库采样 SQL 均在 SQL 事务外运行。

### 3.2 原生 7 阶段编译与可续跑检查点

1. **输入准备**：抽取视图定义（并把同库所有隐藏列替换为 `[hidden_column]`）与 DBC 分块（最多 4 块 × 24 KiB）。
2. **受控画像（可选）**：单表流式采样 <=1000 行（受源库共享信号量保护，优先让路交互查询），大表对高概率枚举列追加有界 `SELECT DISTINCT` 探测，结果缓存进 `aiwp_semantic_profile_cache`（24h TTL）。
3. **Stage 1 目录编译**：宽表（>24 列）预拆分且首片保留 PK/FK/时间列，普通表用 First-Fit Decreasing 装箱严守 `compile_metadata_kb`（96 KiB）与 `compile_model_response_kb`（192 KiB），遇截断自动递归二分（最深 5 层）。
4. **Stage 2 关联推断**：结合物理 FK 与 `fk_recall`（向量/词法召回 Top 10 目标表，合并 `approver_id_1..N` 编号列族）推断隐式关联。
5. **Stage 3 知识提炼**：从 DBC 分块（强制携带原文引用锚点）和视图计算逻辑中提炼 `metric`、`glossary`、`sql_attribute`、`sql_example` 与枚举补丁。
6. **Stage 4 双阶段 FK 实证**：对 AI 推断的关联先做有索引目标点查（Stage A，`SELECT DISTINCT ... WHERE col IN (...)`，绝不查视图），无索引/超时回退内存样本包含率验证（Stage B）：`matched==0` 直接否决、`<90%` 拒绝、`>=90%` 晋升为 `business_verified`。
7. **Stage 5–7 分析依据、描述补盲与 3-Way 合并**：`analysis_hints.annotate()` 自动识别小字典表（2–200 行）、主体粒度、时间角色、状态规则与桥表；随后对短描述或新证实 FK 补全字段说明；最后经 `diff_engine.py` 3-Way 合并保留人工编辑/认证/墓碑，冲突记入 `aiwp_semantic_draft_conflicts`，若配置 `auto_publish_if_clean=True` 且无冲突则在嵌套 Savepoint 中自动发布。
- **跨段断点续跑（`aiwp_0024`）**：每个编译单元的脱敏结果（绝不存原始行）写入 `aiwp_semantic_compile_units`；若作业超时或租约过期，只要本段有进展就立即无退避重排续跑，无进展则退避 3 次后转 `paused`，管理员调用 `/compile-jobs/{id}/resume` 可无缝接续！

---

## 4. 接口与数据

### 4.1 17 张语义表（`aiwp_0017`–`0024`，PG 专用，零物理外键）

| 分组 | 表名 | 关键职责 |
| --- | --- | --- |
| **核心版本与资产（4 表）** | `aiwp_semantic_scopes`、`aiwp_semantic_versions`、`aiwp_semantic_items`、`aiwp_semantic_relationships` | Scope 绑定 `(tenant, source, context)` + Embedding/Rerank/Sampling 配置；不可变版本快照；6 类资产（`entity`/`attribute`/`glossary`/`metric`/`sql_attribute`/`sql_example`）与关联边（含 `evidence_json`、`is_default`、`analysis_hints_json`） |
| **治理、有效性、编译与回执（6 表）** | `aiwp_semantic_draft_conflicts`、`aiwp_semantic_validity`、`aiwp_semantic_compile_jobs`、`aiwp_semantic_compile_units`、`aiwp_semantic_reviews`、`aiwp_semantic_requests` | 3-way 合并冲突、D1/D2/DBC 漂移有效性叠加层、编译作业与可续跑单元、审阅审计、命令幂等回执 |
| **向量与画像（3 表）** | `aiwp_semantic_index_generations`、`aiwp_semantic_embeddings`、`aiwp_semantic_profile_cache` | 向量代次状态机；`PgVectorType` 向量表（含 `768`/`1024`/`1536` 三套部分 HNSW 余弦表达式索引）；24h 画像缓存 |
| **反馈与治理信号（4 表）** | `aiwp_semantic_feedback_proposals`、`aiwp_semantic_feedback_submissions`、`aiwp_semantic_mining_jobs`、`aiwp_semantic_usage_signals` | 聚合纠偏提案、个人投稿回执、历史 SQL 挖掘作业、在线 4 类治理信号（未认证指标/未验证关联/零命中/SQL 修复） |

### 4.2 51 个 HTTP 接口（Prefix `/api/aiwp/v1/semantic`，[`router.py`](../../../../backend/app/aiwp/semantic/router.py)）

- **Scope 与治理看板（7）**：`GET /scopes`、`POST /scopes/ensure`、`GET /scopes/{id}`、`/governance-backlog`、`/users`、`/compile-models`、`/compile-plan`
- **采样、隐藏列与索引控制（7）**：`GET/PATCH /scopes/{id}/sampling-policy`、`POST /scopes/{id}/hidden-columns`、`GET /embedding-models`、`PATCH /embedding-model`（含 Scope Rerank 绑定且不触发重建）、`GET /index-status`、`POST /index/rebuild`
- **版本、编译与预览（7）**：`GET /versions`、`GET /versions/{vid}`、`POST /preview-search`、`POST /compile`、`POST /compile-jobs/{jid}/{resume,cancel}`、`GET /compile-jobs/{jid}`
- **草稿、校验、试算与冲突（12）**：`/draft/{ensure,rebase,publish,items,validate-metric,metrics/preview,relationships,conflicts,conflicts/resolve,diff}`
- **双人审阅与回滚（6）**：`/reviews/{submit,publish,reject}`、`/rollback`、`GET /reviews/pending`、`GET /scopes/{id}/reviews`
- **反馈闭环与历史挖掘（12）**：`POST /feedback-proposals`、`GET /feedback-proposals/mine`、`/scopes/{id}/feedback-proposals*`（`PATCH`/`refine`/`adopt`/`reject`）、`/scopes/{id}/feedback/mining-jobs*`

---

## 5. 逐步跟读（混合检索成功路径 + 权限/漂移安全分支）

### 5.1 核心成功路径：V2 Phase 3 对话执行 `search_semantics` + 后置 `query_checks`

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | `DataRunAdmission._prepare` | [`semantic/service.py::freeze_run_contexts`](../../../../backend/app/aiwp/semantic/service.py#L386) | 在 PG `REPEATABLE READ READ ONLY` 事务中冻结每个上下文为 `v2_mode="published"`（锁定 `scope_id`/`version_id`）或 `raw_catalog` | 控制面读事务 |
| 2 | 模型调 `search_semantics` | [`data_agent/semantic_tool.py::search_semantics`](../../../../backend/app/aiwp/data_agent/semantic_tool.py) → [`semantic/retrieval.py::project_version`](../../../../backend/app/aiwp/semantic/retrieval.py#L66) | 计算当前用户实时可见列 `physical_visibility()`，剔除墓碑、失效、试跑失败及依赖任何隐藏列的资产，产出授权集合 `visible_keys` | 协程 + DB 读 |
| 3 | `SemanticService.search` | [`lexical_index.py`](../../../../backend/app/aiwp/semantic/lexical_index.py) + [`vector_index.py`](../../../../backend/app/aiwp/semantic/vector_index.py#L92-L206) | 词法侧在**仅限授权集合**上算 4 字段加权 BM25 + 名称精确加成；向量侧调 Embedding 后按规模自适应：`<=3000` 条走 `unnest(visible_keys)` 精确余弦，`>3000` 条且维数 ∈ `{768,1024,1536}` 走部分 HNSW 索引再 `visible_keys` 后过滤（不足自动回退精确） | 线程池 + 外部 Embedding + PG 向量检索 |
| 4 | `SemanticService.search` | [`hybrid_ranker.py`](../../../../backend/app/aiwp/semantic/hybrid_ranker.py#L160-L233) + `join_planner.py` | RRF 融合（`k=60`，弱正文词法降权 `0.05`，业务资产加成 `1.15`）；若启用 Rerank 则重排 Top 20（精确主名永远置顶）；`join_planner` 用已验证优先 BFS 规划无扇出/含默认角色消歧的 JOIN 路径 | 内存排序 + 可选外部 Rerank |
| 5 | `semantic_tool.py` | [`semantic_page.py`](../../../../backend/app/aiwp/data_agent/semantic_page.py) | 按字节/字符双上限裁剪分页、签发 HMAC 游标，并与最近 64 条上下文里的 `search_semantics` 结果哈希比对，把仍可见的重复项压缩为 `reused_refs`；缓存完整投影到 `RunGuardrailState` | 内存裁剪 |
| 6 | 模型执行 `query_data_source` 后 | [`data_agent/query_checks.py::analyze_executed_sql`](../../../../backend/app/aiwp/data_agent/query_checks.py) | **不查库、不调模型**，仅用缓存的授权投影解析刚执行的 SQL AST，检测 5 类隐患（`possible_join_fanout`、`possible_row_multiplication`、日期格式不匹配、枚举码不匹配、超出样本时间窗），最多附 2 条 `analysis_warnings` 仅注入本次 ToolMessage 正文 | 纯内存 AST 检查 |

### 5.2 源码可证安全 / 漂移分支

1. **D1 新增隐藏列同步失效**：维护者在数据源或语义工作台将某列标为隐藏 → 在**同一写事务**中触发 `validity.py::drift_hook("hidden")` → 递增 `scope.policy_epoch`、清空画像缓存、退休旧向量代次、标记受影响反馈提案为 `stale`、更新 `aiwp_semantic_validity`；在线检索在 Embedding/PG 扫描/Rerank 前后均复检 `policy_epoch`，一旦漂移立即重刷并丢弃受影响资产。
2. **在线反馈采纳遇同名/墓碑冲突（`feedback_service.py:1001-1159`）**：管理员调用 `POST .../adopt` 若草稿已存在同标识条目或墓碑，默认 `conflict_strategy="reject"` 返回 `409 semantic_feedback_adopt_conflict` 展示现有条目对比；管理员确认覆盖传入 `conflict_strategy="overwrite"` 时才覆写或**复活墓碑**，若同时勾选 `auto_publish=True` 则在嵌套 Savepoint 发布（发布受阻仅回滚发布、保留合法草稿合入）。

---

## 6. 与 Agent 的关系

- **无缝替换原始目录工具**：一旦 Run 冻结 `semantic_fusion_enabled=True`，`DataToolsMiddleware._view()` 隐藏 `describe_data_source`（若模型强行调用则拒绝并引导改用 `search_semantics(mode="describe")`），暴露 4 模式统一的 `search_semantics`（`search`/`describe`/`join_paths`/`metric`）。
- **混绑支持**：同一次对话绑定多个数据库时，可同时混合“已发布语义的库（`published`）”与“未编译的库（`raw_catalog`）”，每次检索、JOIN 与 SQL 均按该 `context_id` 的独立权限、版本与方言执行。

---

## 7. 调试、改动与自测

- **代表测试**（58 文件）：[`tests/test_aiwp_semantic_batch1_to_4_e2e.py`](../../../../backend/tests/test_aiwp_semantic_batch1_to_4_e2e.py)、[`test_aiwp_semantic_hybrid_retrieval.py`](../../../../backend/tests/test_aiwp_semantic_hybrid_retrieval.py)、[`test_aiwp_semantic_continuation.py`](../../../../backend/tests/test_aiwp_semantic_continuation.py)、[`test_aiwp_semantic_fk_verifier.py`](../../../../backend/tests/test_aiwp_semantic_fk_verifier.py)、[`test_aiwp_data_agent_query_checks.py`](../../../../backend/tests/test_aiwp_data_agent_query_checks.py)。
- **应观察变量**：`SemanticScopeRow.{published_version_id,policy_epoch,active_index_generation_id}`、`SemanticCompileJobRow.continuation_json`、`analysis_warnings`。
- **改动同步项**：修改语义 Schema、编译提示或 Phase 3 输出必须同步执行 `uv run --no-sync python -m scripts.generate_semantic_engine_contract --check` 与 `generate_data_agent_v2_phase3_contract --check`；修改分析依据推导逻辑须检查 `continuation.py` 的 `_HINT_DERIVATION_VERSION`。
- **一句话总结**：语义引擎在 PostgreSQL + `pgvector` 上实现了“可断点续跑的 AI+实证编译 → 权限感知混合检索与防扇出 JOIN → 零额外 IO 的后置 SQL 体检 → 脱敏反馈纠偏”完整数据智能闭环。
- **源码自测小问题**：如果只修改了一个 Scope 绑定的 Rerank 模型（`PATCH /scopes/{scope_id}/embedding-model` 改 `rerank_model_ref` 或 `rerank_disabled`），会不会触发 `aiwp_semantic_embeddings` 的全量向量重建？为什么？  
  - **参考答案**：**不会**。Rerank 仅对混合召回后的 Top 20 候选做在线精排，不改变向量空间或文本策略，因此 [`index_control.py:120-175`](../../../../backend/app/aiwp/semantic/index_control.py#L120-L175) 明确在仅改 Rerank 绑定时保持 `policy_epoch` 和当前 `active_index_generation_id` 不变，不入队向量重建。
