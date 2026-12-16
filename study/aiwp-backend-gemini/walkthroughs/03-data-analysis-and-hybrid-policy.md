# 实战案例五与六：销售表/数据库双路径分析 & 业务数据与知识库制度联合评估

> [← 上一篇：工单查询、写入与定时汇总](./02-business-read-write-and-schedule.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [知识中心专章](../modules/05-knowledge-center-and-rag.md) ｜ [数据源与 Data Agent](../modules/06-data-sources-and-data-agent.md) ｜ [语义引擎](../modules/07-semantic-engine.md)

本篇覆盖最后两个跨模块综合场景（统一虚构示例 ID：`u_demo_li` 采购/运营专员小李、`t_demo_ana_01`、`t_demo_sup_01`，仅用于教学与本地模拟）：
1. **案例五**：“分析上传的销售表，生成一份报告。”——完整追踪上传文件分析路径，并**单列数据库查询 + 语义引擎分析路径**做清晰对比。
2. **案例六**：“A 供应商是否满足我司准入规则？”——追踪业务数据（或外部业务工具）与知识中心制度检索如何协同选取、组合与引用，并精确标明**哪些由代码强制执行、哪些由大模型决定**。

---

## 案例五：“分析上传的销售表，生成一份报告。”（双路径对照）

### 路径 A：上传文件分析路径（无需开启 D1/D2/语义引擎）

- **前置条件**：已配置能执行 Python 代码的 Sandbox Provider（如 AIO / OpenSandbox / Shared OpenSandbox；注意默认 `LocalSandboxProvider` 关闭 `allow_host_bash: false` 时无法运行分析脚本）。

```mermaid
sequenceDiagram
    participant U as 小李
    participant UP as routers/uploads.py<br/>+ uploads/manager.py
    participant GW as Gateway start_run
    participant MW as ThreadData / Uploads / Sandbox MW
    participant AG as Lead Agent + Sandbox
    participant AR as routers/artifacts.py

    U->>UP: 1. POST /api/threads/t_demo_ana_01/uploads (sales_q4.xlsx)
    UP->>UP: 归属与大小校验 -> run_file_io 写 .upload-*.part -> 原子重命名<br/>-> markitdown 转换摘要存入 upload-companions/
    U->>GW: 2. POST /threads/t_demo_ana_01/runs/stream ("分析上传的销售表，生成一份报告")
    GW->>MW: 3. ThreadData 建目录 -> UploadsMiddleware 注入 <current_uploads> -> SandboxMiddleware 获容器挂载
    AG->>AG: 4. 模型用 bash/write_file 在 /mnt/user-data/workspace 跑 pandas 清洗与 matplotlib 画图
    AG->>AG: 5. 将图表与 report.md/report.pdf 写入 /mnt/user-data/outputs/
    AG->>AG: 6. 调用 present_files(["/mnt/user-data/outputs/report.pdf", ...])<br/>(若开 Data Agent D3, DataToolsMiddleware 前置校验 AnalysisManifest)
    AG-->>U: 7. Worker 校验 run.delivery 回执 -> 写 ThreadState.artifacts -> SSE 结束
    U->>AR: 8. GET /api/threads/t_demo_ana_01/artifacts/outputs/report.pdf (复查归属与防穿越后下载)
```

| 环节 | 精确代码入口 | 关键路径与状态快照（示意） |
| --- | --- | --- |
| **上传暂存与映射** | [`routers/uploads.py`](../../../../backend/app/gateway/routers/uploads.py)、[`deerflow/uploads/manager.py`](../../../../backend/packages/harness/deerflow/uploads/manager.py)、[`deerflow/config/paths.py`](../../../../backend/packages/harness/deerflow/config/paths.py) | 宿主机：`{DEER_FLOW_HOME}/users/u_demo_li/threads/t_demo_ana_01/user-data/uploads/sales_q4.xlsx`；模型可见：`/mnt/user-data/uploads/sales_q4.xlsx`。非共享挂载模式会自动调用 `sandbox.update_file()` 同步字节。 |
| **大纲预览上限** | [`uploads_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/uploads_middleware.py) | 不会把整张几万行 Excel 塞进 Prompt；只注入上限 2000 字符的伴随大纲与路径指引，由模型在沙箱读文件。 |
| **成果登记与下载** | [`present_file_tool.py`](../../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py)、[`routers/artifacts.py`](../../../../backend/app/gateway/routers/artifacts.py) | 仅 `/mnt/user-data/outputs/` 下非 `.private` 文件可登记与下载；若产出了文件却漏调 `present_files`，`RecursionBudgetMiddleware` 会在最后窗口强制仅开放 `present_files`，Worker 也会检查交付完整性。 |

### 路径 B：数据库查询 + 语义引擎分析路径（单列对比）

如果销售数据不在本地 Excel 里，而在企业 PostgreSQL/MySQL/Oracle 数据库中：

| 对比维度 | 路径 A：上传文件分析 | 路径 B：数据库查询 + 语义引擎分析（D1/D2/D3 + Semantic） |
| --- | --- | --- |
| **前置绑定** | `POST /api/threads/{tid}/uploads` | `PUT /api/threads/{tid}/data-sources`（绑定最多 3 个已扫描上下文 `ctx_sales_pg`） |
| **准入与隐私隔离** | 普通 Run（可按配置写长期记忆和外部 Trace） | `DataRunAdmission` 强校验 `session + lead_agent`；冻结 `v2_tier_a`、隐藏列、DBC 与语义版本；**强制 `memory_write_allowed=False` 与 `external_tracing_allowed=False`** |
| **理解数据结构** | `UploadsMiddleware` 注入 `<current_uploads>` + 沙箱脚本读表头 | 若开语义引擎，由 **`search_semantics`**（`pgvector` HNSW + BM25 + Rerank + 已验证优先 BFS JOIN 规划）替代 `describe_data_source`；`DataToolsMiddleware` 瞬态注入 DBC 口径并写 `AIMessage.id` 收据 |
| **取数与落盘位置** | 文件已在 `/mnt/user-data/uploads/` | 模型调 **`query_data_source`** → SQLGlot AST 只读 & 隐藏列前置裁剪 → 源库执行 → 原值落盘到 `/mnt/user-data/outputs/.private/.data-agent-inputs/{query_id}.csv`（不可直接下载） + 权威描述符写 `data-agent-publications/{query_id}.json` + 后置 **`query_checks`** 最多附 2 条 `analysis_warnings`（防扇出/日期/枚举错） |
| **交付与表格导出** | Sandbox 写 `outputs/` → `present_files` → `/artifacts` 下载 | Sandbox 读 `.private` CSV 画图 → 模型调 **`submit_analysis`**（核验 `query_id` 与使用指标）→ `present_files`（经 `delivery_publication.py` 校验 `AnalysisManifest`）→ 用户点导出走 `GET /api/threads/{tid}/data-queries/{qid}/export`（独立子进程 `exports_worker.py` + `integerai-tabular` 中和 Excel 公式与保护 15 位以上大整数精度） |

**异常分支（路径 B）**：若使用无共享线程挂载的远端 Sandbox，`ThreadPublication.publish()` 会直接抛 `result_storage_unavailable` 拒绝把未核实路径回报给模型；若模型 SQL 触碰了 `hidden_columns` 或写操作 AST，在进入源库前即被拦截并返回修复提示。

---

## 案例六：“A 供应商是否满足我司准入规则？”（业务数据 + 知识库制度联合评估）

### 前置条件与简化输入

- **已配置能力**：
  1. **AIWP 知识中心（WeKnora v2）**已启用：法务上传《供应商准入管理办法.pdf》至知识库 `kb_compliance_01`，小李拥有 `reader` 权限，并在发送消息时勾选了该知识库（`knowledge_scope: {"version": 2, "provider": "weknora", "mode": "selected", "kb_ids": ["kb_compliance_01"]}`）。
  2. **AIWP 业务系统中心（V3）**已启用：ERP/SRM 系统的只读能力 `cap_supplier_profile`（查询供应商工商资质、注册资本、成立年限、黑名单状态）已发布并授予小李 `ToolGrantRow`（若企业将供应商主数据放在关系库，也可改由 Data Agent `query_data_source` 替代，协同原理完全相同）。
- 用户消息（会话 `t_demo_sup_01`，Run `r_demo_sup_01`）：`"A 供应商是否满足我司准入规则？"`

### 联合协同执行时序图

```mermaid
sequenceDiagram
    participant U as 小李 (勾选 kb_compliance_01)
    participant ADM as start_run() 联合准入<br/>(KnowledgeAdmission + BusinessAdmission)
    participant KF as KnowledgeFirst<br/>(MODEL_LOGICAL 强制首检)
    participant KT as KnowledgeTools<br/>(MODEL_PHYSICAL 临时证据)
    participant BT as BusinessTools<br/>(MODEL_PHYSICAL tool_search + 读查)
    participant LLM as 大语言模型

    U->>ADM: POST /threads/t_demo_sup_01/runs/stream (带 v2 knowledge_scope)
    ADM->>ADM: [代码强制] 同时冻结:<br/>1) KnowledgeAdmission: kb_compliance_01 + 禁记忆/禁外部Trace<br/>2) BusinessAdmission: 冻结 cap_supplier_profile 版本快照
    KF->>KF: [代码强制] 第1次调 LLM 前截胡，确定性合成 knowledge_search("A 供应商是否满足我司准入规则")
    KF->>KT: ToolNode 原生执行 WeKnora 检索 -> 写 RetrievalTraceRow (仅存引用, 正文驻内存)
    KT->>LLM: [代码强制] 物理请求前复核 ACL/代次 -> 注入制度条款正文 (<=12KB) + #knowledge-引用指引
    Note over LLM: [模型决策] 读到制度要求“注册资本>=1000万、成立>=2年、无失信记录”，发现还缺 A 供应商真实数据
    LLM->>BT: [模型决策] 调用 tool_search("供应商 资质 工商") -> 加载 cap_supplier_profile
    LLM->>BT: [模型决策] 下一轮调用 aiwp_business_cap_supplier_profile(supplier_name="A供应商")
    BT-->>LLM: 返回实查数据 (注册资本 500万、成立 1年、无失信) + ExecutionRow 审计
    opt 若制度条款有缺失细节
        LLM->>KT: [模型决策] 调 knowledge_search(query="例外豁免条件", within_citation="cit_1") (同文档精查, 最多2次补查)
    end
    LLM-->>KT: [模型决策] 逐条比对实查数据与制度条款，输出“不满足”结论并附 [1](#knowledge-...)
    KT->>KT: [代码强制] _ensure_source_links() 引用兜底 + restore_journal_tool_message() 剥离物理正文
    KT-->>U: 流式输出带可点击制度引用锚点与业务数据来源的最终核查结论
```

### 关键切分：哪些步骤由代码强制执行，哪些由模型自主决定？

| 维度 | **代码强制执行（确定性安全与质量护栏）** | **大模型自主决定（推理与规划空间）** |
| --- | --- | --- |
| **权限与隔离** | `KnowledgeAdmission` + `BusinessAdmission` 联合冻结库/工具范围；`RunPolicy` 强制关闭长期记忆与外部 Trace；每次物理模型调用前 `store.model_access()` 复查库 ACL，每次业务查数前 `invocation()` 复查 Grant 与实时凭据。 | 模型无权扩大库范围、无权跳过授权或伪造用户身份。 |
| **制度首检** | 勾选知识库且非寒暄/润色请求时，[`KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326) 在首次模型调用前**强制安排原生 `knowledge_search`**，杜绝模型凭训练记忆胡编公司制度。 | 若首检片段缺少细节（如“战略合作供应商是否有豁免条款”），由模型决定是否发起最多 2 次补查或传 `within_citation` 钻取同一份制度文档。 |
| **业务数据获取** | `BusinessTools` 限制 `tool_search` 单次 <=5、单 Run <=24 且须下一轮调用；强制执行限流/熔断/字段脱敏与 `ExecutionRow` 审计。 | 模型决定搜索什么关键词加载哪一个业务工具（或数据库表）、传入什么查询参数（`supplier_name="A供应商"`），以及是否需要继续查关联历史合同。 |
| **规则比对与结论** | `KnowledgeTools` 仅把本轮通过复验的片段以瞬态方式喂给物理模型；若模型终答漏掉全部引用锚点，`_ensure_source_links()` **强制兜底追加前 2 条实际注入模型的有效引用**；落盘 `RunJournal` 前剥离正文片段。 | 将“制度阈值（1000 万 / 2 年）”与“实查指标（500 万 / 1 年）”逐条比对推理、判断是否满足准入及给出整改建议，由大模型综合完成。 |

### 异常分支

1. **知识库文档正在重新解析**：`aiwp_kb_document_ref.blocks_retrieval == True` 导致 `kb_compliance_01` 进入暂停检索状态，首检返回明确无可用检索提示，模型不会编造制度条文而是如实告知需待文档解析完成。
2. **小李缺少 ERP 个人凭据**：`tool_search` 命中 `cap_supplier_profile` 但发现 `availability == "authorization_required"`，不消耗 24 槽位配额并推送 `business_connection_required` 连接卡片；小李完成 OAuth 授权后继续提问即可补齐业务查数。

**本地离线验证参考**：`cd backend && PYTHONPATH=. uv run pytest tests/test_aiwp_knowledge_center_api.py tests/test_aiwp_data_agent_v2_phase3_search.py tests/test_uploads_manager.py -q`。
