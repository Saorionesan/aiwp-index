# V3：业务系统连接中心与企业知识中心（WeKnora v2）

> [← 上一篇：V2 Data Agent 与语义引擎](./04-v2-data-agent-and-semantic-engine.md) ｜ [返回面试总纲](./00-overview-and-pitch.md) ｜ [下一篇：V4 智能组织与 Browser Use 治理 →](./06-v4-organization-and-browser-governance.md)
>
> 配套源码字典：[modules/04 业务系统中心](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/04-business-system-center.md) · [modules/05 知识中心与 RAG](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/05-knowledge-center-and-rag.md) · [walkthroughs/02 工单读写与日报实战](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/walkthroughs/02-business-read-write-and-schedule.md)

---

## 一、一句话定位与解决的核心痛点

**一句话定位**：V3 让 AI 从“只查数据库的分析员”进化为**“能安全连接企业真实业务系统（读查、确认写入、定时日报）+ 能防幻觉防泄露查阅企业规章制度库”的实战业务助手**。由两大重量级子域构成：**业务系统中心（28 张 PG 表，96 个端点）** 与 **知识中心 WeKnora v2（7 张 PG 表，22 个端点，支持与旧 RAGFlow/LightRAG 互斥切换）**。

**解决的 6 个企业落地最硬核痛点**：
1. **业务系统协议五花八门且自定义代码不可信**：企业里有标准 REST/OpenAPI，有远程 MCP，还有老旧系统只能写定制 Python 连接器——怎么让第三方连接器跑起来、但**拿不到任何公司 API 密钥也不能乱连外网**？
2. **大模型写业务系统出事故（最致命！）**：模型幻觉填错参数把工单转错人、或者一个对话连着改了 5 条记录、或者发往 ERP 的 HTTP 写请求**超时了（不知道对面到底写没写成功）**，模型傻乎乎重发一遍造成双写事故！
3. **写操作权限与聊天模式混淆**：员工把聊天模式切到 `auto` 全自动模式，会不会把高危业务写确认也给跳过了？后台自动续跑时，模型顺手再发起第二次写操作怎么办？
4. **固定业务日报总被大模型“发挥创意”写歪**：每周一早 9 点要发的汇总日报，不能靠自由 LLM 发挥导致格式飘忽、幻觉捏造或整点并发洪峰打挂源系统。
5. **传统 RAG“模型懒得查、查不全、且机密制度文档到处留痕”**：模型经常凭训练记忆瞎答不调 `knowledge_search`；或者单篇制度很长、初次召回漏掉关键细则；更危险的是把机密合同摘录原样写进了 Checkpoint、RunEvent 日志、长期记忆和外部 Trace 平台！
6. **中途撤权与大文件上传风险**：管理员刚撤回小李对《薪酬制度库》的 `reader` 权限，正在跑的那条对话里缓存的文档切片还能喂给模型吗？上传 50 MiB Office 文档怎么防解压炸弹和宏病毒？

---

## 二、白板级技术架构图（V3 写操作状态机 + 知识中心防泄露检索流）

### 图 1：业务系统中心接入与写操作强一致状态机（面试顶级王牌图）

```mermaid
stateDiagram-v2
    [*] --> pending_confirmation: 模型调写工具 -> 预检(precheck) -> 语义指纹防重<br/>加密冻结 payload + source_contract -> 触发 Protected Interrupt
    pending_confirmation --> canceled: 用户取消 / 超时过期 / 账号或授权变更
    pending_confirmation --> pending_approval: 本人会话确认 (若策略要求额外审批人)
    pending_confirmation --> queued: 本人会话确认 (无需审批人)
    pending_approval --> rejected: 审批人驳回 (记录理由)
    pending_approval --> queued: 审批人批准 (二次全量复核)
    queued --> executing: 后台 aiwp-business-writes Worker<br/>FOR UPDATE SKIP LOCKED 领取
    executing --> failed: 派发前预检失败 / 4xx / 412 冲突 (未触达或明确被拒)
    executing --> succeeded: 2xx 同步成功 (生产要求有效 receipt_id_path)<br/>-> 后台以只读模式(剥离写工具)恢复对话
    executing --> outcome_unknown: claim_dispatch() 占位后遇超时/5xx/429/202/断连<br/>严禁自动重试! 部分唯一索引持续锁死同语义指纹!
    outcome_unknown --> outcome_unknown: 只读 /reconcile 对账 或 管理员 /resolve-unknown 核销<br/>写 resolution_status 释放防重锁 (永留 status=outcome_unknown 审计)
```

### 图 2：知识中心（WeKnora v2）强制首检与零泄露物理注入管道

```mermaid
flowchart LR
    Ask["员工选知识库提问"] --> Admit["1. KnowledgeAdmission 冻结授权库(<=50)<br/>禁长期记忆 + 禁外部追踪 (且禁 Monocle)"]
    Admit --> First["2. KnowledgeFirst (MODEL_LOGICAL 钩子)<br/>跳过寒暄 -> 代码直接合成 knowledge_search<br/>免去首次模型瞎猜, 100% 不漏检"]
    First --> WK["3. 调 WeKnora 检索<br/>aiwp_kb_retrieval_trace 只落引用元数据(零正文!)<br/>正文仅存进程内存 RunEvidence"]
    WK --> Phys["4. KnowledgeTools._model (MODEL_PHYSICAL 钩子)<br/>逐条复核实时 ACL/代次/token_version/会话<br/>仅把<=12KB片段塞入本次物理请求"]
    Phys --> Drill["5. 模型可自主补查 <=2 次 (总<=24KB)<br/>支持 within_citation 文档内 IDF 精查"]
    Drill --> Clean["6. _ensure_source_links() 引用兜底<br/>落 Checkpoint/Journal 前剥离物理正文"]
```

---

## 三、全量功能项详解（Part A 业务系统中心 8 项 + Part B 知识中心 6 项）

### Part A：V3/V4 业务系统连接中心（28 张 PG 表，96 个 HTTP 接口）

#### 功能 1：业务系统主档、连接、上下文与角色分级治理
- **初学者通俗理解**：就像企业里的“API 应用市场管理后台”。先建一个业务系统档案（`aiwp_business_systems`、系统图标、领域上下文说明），下面挂接一个或多个连接（`aiwp_business_connections`：测试环境/生产环境），支持 `GET /systems/{id}/impact` 变更影响评估。
- **角色分级隔离**：`admin` 管全租户系统、高危 Connector 审核、限时豁免审批与熔断器重置；`business_admin` 只能管理本人负责（`owner_id == actor`）的系统、工具发布、用户 Grant、日报模板与在线 `outcome_unknown` 核销。

#### 功能 2：三类外部协议统一接入与 `connector_worker` 零密钥容器隔离
- **三类接入路径**（[`app/aiwp/business/`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/)）：
  1. **REST / OpenAPI 3.0 & 3.1 选择性导入（`http_catalog.py`）**：解析 OpenAPI 文档，挑选需要的接口进入 HTTP 工作台（`HttpOperationRow` / `HttpVersionRow`），支持工作台试调后一键 `derive-tool` 生成工具草稿。
  2. **远程 HTTP MCP 同步（`sync.py`）**：对接 Streamable HTTP / SSE 远程 MCP Server，由 `aiwp-business-sync` 后台 Worker 周期拉取工具定义进入审核草稿（**同名时优先屏蔽宿主原生 MCP**）。
  3. **Custom Connector 隔离容器（`connectors.py` + `connector_worker/`）** — **顶级安全架构亮点**：
     - 上传 `.whl`/`.zip` 包先做 **Ed25519 数字签名验签 + Python AST 静态禁网/危险调用扫描** → 预览审核 → `aiwp-connector-installs` Worker 安装。
     - 运行时 [`supervisor.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/connector_worker/supervisor.py#L28-L55) 按内容哈希拉起一次性 OCI 容器，参数锁死为 **`--network=none --read-only --cap-drop=ALL --pids-limit=24 --memory=48..192m`**！
     - **容器里面彻底没有网、也没有任何 API 密钥！** 当自定义连接器代码需要调外部 ERP 接口时，它调用 `context.request(action_name)` 通过 stdout/WebSocket 回调 Gateway，**由 Gateway 侧的 `Connectors.proxy()` 负责解密注入凭据、走 `BusinessTransport` + Redis 限流熔断、按白名单裁剪 `response_fields` 并脱敏后，再把干净 JSON 喂回容器！**

#### 功能 3：能力版本审核、试用线程（`TrialRow`）与显式用户授权（`ToolGrantRow`）
- **严谨发布管线**：发现候选（1h 过期）→ 能力草稿（`pending_review`）→ 管理员测试环境试用线程试跑（`aiwp_business_trials`）→ 审核描述与写操作契约 → `POST /publish` 生成带不可变递增编号 `version_number` 的 `aiwp_business_versions` 并绑定 `published_config = connection.config_version`（连接配置一旦改版，旧发布版本立刻受控失效防止漂移）。
- **用户级显式授权（`aiwp_business_tool_grants`）**：唯一约束 `UQ(tenant_id, user_id, tool_id)`。即使工具已发布，员工没有对应的 `ToolGrantRow` 就**既看不到也调不到**，完全符合最小权限原则。

#### 功能 4：三层认证凭据体系（平台 / 个人静态 / 用户 OAuth PKCE）与传输安全
- **三层凭据按需选用**（`credentials.py`、`oauth.py`）：
  1. **平台共享凭据**：管理员加密配置在连接上，适用于公共只读数据。
  2. **用户个人静态凭据（`aiwp_business_user_credentials`）**：员工自己在页面录入个人 Token/API Key，`BoundSecretCipher` 绑定加密，谁用谁的权限。
  3. **用户 OAuth 2.1 + PKCE（S256）**：5 分钟 `aiwp_business_oauth_states`、令牌密文与单飞刷新租约存在 `aiwp_business_authorizations`、退订/离职走异步撤销重试队列 `aiwp_business_oauth_revocations`。
- **传输安全与源码实情透明化**：[`transport.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/transport.py) 强制执行 `not_allowed_targets` 内网/云元数据封锁、禁 3xx 重定向与 DNS 固定。**同时要诚实记住一条源码细节（面试被问安全边界极其加分）**：当前默认直连 HTTPS 暂设 `verify=False`，只有显式为连接配置 `tls_profile_id` 并指定 CA 证书路径时才开启严格 TLS 证书与主机名校验。

#### 功能 5：对话期按需冻结发现（`tool_search`）与 `awrap_tool_call` 6 重实时复核
- **为什么不把所有授权业务工具一股脑塞给 LLM？** 一个员工可能有 80 个业务工具，全塞进去必爆上下文。
- **精准控量机制**（`runtime.py`、`search.py`、`run_budget.py`）：
  - `BusinessAdmission` 在 Run 创建前只冻结用户有权使用的 `(capability_id -> published_version_id)` 快照，**不直接暴露业务工具 Schema**。
  - 对话中模型调 `tool_search` 检索并加载：**单次最多 5 个，整条 Run 在 `RunSnapshotRow FOR UPDATE` 行锁下累计最多 24 个**（缺个人凭据时返回连接引导卡且**不扣名额**），且加载后必须在**下一轮**才能调用（防模型瞎猜参数同轮硬调）。
  - **执行前 6 重实时复核（`BusinessTools.awrap_tool_call`）**：① 同轮已加载且来源合法；② 实时复查 `ToolGrantRow` 未撤销、账号未停用；③ 能力仍处于 `published` 且 `published_config == connection.config_version` 未阻断；④ 个人静态凭据或 OAuth 令牌有效；⑤ `RunBudget` 未超限（单 Run 最多 20 次调用 / 单连接 10 次 / 3 个写提案）且 Redis 熔断器未打开；⑥ 写操作强制切入冻结提案与中断流程。
  - **子 Agent 权限收窄**：`BusinessAdmission.delegate()` 共享父 Run 的 24 工具和调用预算，但**彻底禁止子 Agent 发起业务写操作**（直接返回 `parent_confirmation_required` 交回主 Agent 提请用户确认）。

#### 功能 6：企业级写操作保护状态机、原子 `claim_dispatch` 与 `outcome_unknown` 防重对账（王牌核心！）
这是整个 AIWP 后端最能打动 B 类通用后端与架构师面试官的硬核设计，拆成 6 步讲透：
1. **写前预检（`precheck`）**：事务外先查匹配目标记录数（15 秒有效期）：查到 `0` 条报 `409`、查到 `>1` 条报 `422`——**强制保证单记录精确写入，防批量误改！**
2. **生产写入硬门槛**：生产写操作强制要求 `protection.backend == "redis"`（Redis 不可达直接 fail-closed 返回 `503`），且必须具备运维配置的 `ProductionWriteEvidence`（`single_record` + `read_back` + `idempotent` + 预检声明匹配）或**双人分离的限时豁免 `WriteWaiverRow`**。
3. **冻结提案 + 语义指纹防重 + 保护性中断**：计算写操作语义指纹 `effect_digest` 检查无冲突后，加密冻结 `payload` 与 `source_contract`，插入 `OperationRow(status="pending_confirmation")`（受 `uq_aiwp_business_thread_confirmation` 限制同线程同时只允许 1 个待确认卡），触发 LangGraph `interrupt(locator)` 挂起。**无论聊天选 `auto` 还是 `collaborative`，绝不跳过此确认！**
4. **会话绑定确认与条件审批**：用户在浏览器点击确认调 `POST /threads/{tid}/operations/{oid}/confirm`，服务端**常量时间比对 `access_token` 的 `session_hash`**、核对乐观锁 `revision` 与 `validate_current()` 全量复核；若策略需审批人则进 `pending_approval`，否则入 `queued`。
5. **原子 `claim_dispatch()` 占位（不可逆分界线！）**：后台 `aiwp-business-writes` Worker `FOR UPDATE SKIP LOCKED` 领取入 `executing` → 重跑预检 + 抢 Redis 限流熔断租约 → **在 HTTP 字节发往网络前的最后一瞬执行原子 `claim_dispatch()`**，写入 `upstream_called=None` 与 `dispatch_claimed_at`！一旦占位落库，结构上永远不可能二次派发；请求携带固定 `operation_id` 作为 `Idempotency-Key` / `If-Match`。
   - **2xx 同步成功**：落 `succeeded` 与回执，后台 Worker 调宿主 `resume_thread_interrupt()` 自动恢复对话——**精妙安全细节**：因为后台恢复无浏览器 `access_token` Cookie，`BusinessAdmission` 自动置 `background_write_resume=True`，**剥离全部写工具并将 `tool_search` 锁定为只读**，杜绝模型借恢复之机顺手连发第二个写操作！
6. **超时/5xx/429/202/进程崩溃 → 锁死 `outcome_unknown`**：
   - 绝不自动重试！落库 `status="outcome_unknown"`, `upstream_called=True`，恢复对话给模型传 `do_not_retry=True`。
   - 只要 `resolution_status IS NULL`，PostgreSQL 部分唯一索引 **`uq_aiwp_business_op_active_effect(tenant_id, actor_id, capability_id, effect_digest)`**（`aiwp_0016`）会**硬拦截同一业务语义的任何新写提案**（返 `409 duplicate_write_unknown_outcome`）。
   - **解除闭环**：① 调 `POST /operations/{id}/reconcile` 按冻结 `source_contract` 只读查回确认；或 ② 管理员核对源系统后调 `POST /operations/{id}/resolve-unknown` 写入在线核销结论（`resolved_applied` 或 `resolved_not_applied`），**原 `status="outcome_unknown"` 永远保留作不可篡改审计证据，同时释放部分唯一索引防重锁！**

#### 功能 7：Redis 限流、熔断器与全链路审计/安全导出
- 单机可用内存实现，多实例或生产写入强制 Redis Lua 限流并发与熔断器（`protection.py` + `protection_scripts.py`），支持管理员手工重置熔断器 `POST /connections/{id}/circuit-breaker/reset`；所有只读执行记入 `aiwp_business_executions`（支持 `integerai-tabular` 公式安全 CSV 导出），全链路审计写入 `aiwp_business_audit`。

#### 功能 8：确定性固定业务日报（`task_kind="business_report"`）
- **为什么固定日报不让自由 LLM 跑？** 避免周报格式飘移、幻觉改数字和 Token 浪费！
- **底层实现**（[`reports.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/reports.py)、[`scheduling.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/scheduling.py#L820-L902)）：
  - 管理员配置日报模板（`aiwp_business_report_templates`），员工订阅创建任务（`aiwp_business_report_tasks` ID 对齐宿主 `scheduled_tasks`）。
  - 直接挂接宿主 `ScheduledTaskService` 的 `task_kind="business_report"` 扩展点，执行**单节点确定性只读 `StateGraph`（`START -> business_report -> END`）**，经过 6 道实时复核（模板/能力/连接/用户 Grant），支持确定性抖动 `occurrence_not_before` 打散整点洪峰，最终渲染 HTML 报表原子写入线程 `outputs/` 并记录投递回执 `aiwp_business_report_deliveries`。

---

### Part B：企业知识中心（WeKnora v2，7 张 PG 表，22 个 HTTP 接口）与 Legacy RAG

#### 功能 9：`weknora` vs `legacy`（RAGFlow / LightRAG）互斥切换与 Fail-closed
- **初学者通俗理解**：平台同时兼容旧的只读外部 RAG（RAGFlow / LightRAG，通过 `/api/knowledge` 暴露）和新的全功能企业知识中心（基于 WeKnora v0.9.0）。
- **核心安全约束**（`config.py`、`knowledge_scope_admission.py`）：
  - `ProviderConfig` 强制要求 **3 个互不相同的 WeKnora API Key**（`AIWP_WEKNORA_RETRIEVE_KEY`、`INGEST_KEY`、`MANAGE_KBS_KEY` 职责分离）+ 至少 32 字节的 `AIWP_KNOWLEDGE_SOURCE_SIGNING_KEY`。
  - 配了 `chat_provider: "weknora"` 一旦缺参数校验失败，**fail-closed 拒绝服务，绝不静默回退 RAGFlow**；启用后自动屏蔽旧 RAGFlow 工具；切换 Provider 实例后旧会话重放因 UUIDv5 不匹配返回 `409 KB_SCOPE_RESELECT_REQUIRED` 要求重选。
  - **关键隐私约束**：启用 WeKnora 对话模式时**强制要求关闭 Monocle 全局追踪**，防止全局 OTel Tracer 意外捕获发往 LLM 的受保护物理证据正文！

#### 功能 10：知识库生命周期、库级三角色 ACL 与默认模型解析
- 本地 PostgreSQL 掌控全部权限与状态真值（`aiwp_knowledge_base` + `aiwp_kb_grant`）：`admin` / `business_admin` / 白名单创建者建库自动成为 `owner`，可授予他人 `editor`（上传/重解析/删文档）或 `reader`（检索与对话引用），支持 `expires_at` 和 `revoked_at`。
- 建库时若未写死 Embedding/Summary 模型，派发前通过 `manage_kbs` 密钥查 WeKnora 默认租户设置，缺 `embedding_model_id` 提前报 `503` 不留远程脏库。

#### 功能 11：50 MiB 流式分块安全上传、ZIP 炸弹/宏查杀与异步对账 Worker
- **上传安全管线**（[`staging.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/staging.py)、[`jobs.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/jobs.py)）：
  - Nginx 放开 `client_max_body_size 0` + 关缓冲，由 Gateway 鉴权后 `MultiPartParser` 流式限长（默认 50 MiB）+ 并发信号量 2 + 全局暂存盘配额 500 MiB（`0o700` 目录）。
  - 严查文件魔数与安全：Office ZIP 检查加密、目录穿越、**VBA 宏**与**解压炸弹（<=128 MiB）**；PDF 验 `%PDF-` 魔数；纯文本验 UTF-8；`uq_aiwp_kb_active_hash` 阻止同库重复上传相同内容哈希。
  - `JobWorker`（`FOR UPDATE SKIP LOCKED` + 5 分钟租约 + `claim_token`）发送前以 `O_NOFOLLOW` 打开同一文件描述符复验 SHA-256 并流式分块传给 WeKnora（不整文件进内存）；若上传超时丢回执，`_verify()` 用 MD5 找到远程文档后回下核对 **SHA-256 一致**才放行发布。
  - 删文档或重解析会置 `blocks_retrieval=True` 并递增 `retrieval_revision`，暂停该库检索防读到半截旧索引。

#### 功能 12：`KnowledgeFirst`（`MODEL_LOGICAL`）强制首检机制
- **解决什么痛点**：很多 RAG 系统靠 Prompt 写“请务必先调 `knowledge_search`”，结果大模型还是经常偷懒不查直接靠记忆瞎编！
- **确定性代码解法**（[`runtime.py::KnowledgeFirst`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/runtime.py#L326)）：
  - 挂在 `Placement.MODEL_LOGICAL` 钩子。只要用户勾选了知识库，且输入不是纯寒暄/纯润色/明确要求“不要查知识库”，**在第一次调 LLM 之前，代码直接跳过模型、合成一条 `AIMessage(tool_calls=[knowledge_search])` 并进入 `ToolNode`！** 既省掉首次无效 LLM 往返延迟，又 100% 保证不会漏检。
  - 随后模型最多还可自主发起 **2 次补查**（单轮总预算 1 首检 + 2 补查 <= 24,000 B）。

#### 功能 13：`within_citation` 文档内精准二次钻取
- **解决什么痛点**：一份 80 页的《供应商准入制度.pdf》里，首次跨库向量检索只返回了目录和第 3 条摘要，漏掉了第 18 条补充例外条款。
- **底层实现**：模型可基于首检返回的 `source_handle` 调用 `knowledge_search(query=..., within_citation=handle)` → 后端解析签名句柄并复核 ACL 与 `index_generation` → 从 WeKnora 分页拉取该文档最多 2×50 分块 → **在 AIWP 扩展侧用精确 IDF 词项排序截取 1,600 B 精准窗口**返回给模型，补齐跨库粗召回的精度盲区。

#### 功能 14：零泄露物理请求证据注入、动态撤权复核与引用兜底
- **五重零泄露设计**（[`runtime.py::KnowledgeTools._model`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/runtime.py#L442)）：
  1. `ToolMessage` 中只留引用元数据和 `source_handle`，**文档正文片段只存进程内存 `RunEvidence`**；
  2. `aiwp_kb_retrieval_trace` 数据库表也**只存引用定位元数据（`kb_id/doc_id/chunk_id/generation/window`），绝不落盘正文摘录**（7 天后分批清理）；
  3. 每次物理发给 LLM 前（`MODEL_PHYSICAL`），逐条调用 `store.model_access()` **实时复核 ACL、`index_generation`、`token_version` 和 `session_expires_at`**——如果对话途中管理员刚撤掉小李的 `reader` 权限，或者小李登出触发 `session_ended()` 清空缓存，这一步立刻拒绝注入正文！
  4. 通过复核后将去重片段（`<= 12,000 B`）以 `with_model_only_tool_content()` 仅挂到本次物理请求上，落 Checkpoint 与 `RunJournal` 前由 `restore_journal_tool_message()` 彻底剥离；同时 `RunPolicy` 关闭长期记忆和外部追踪。
  5. 模型回答如果忘了附来源引用链接，`_ensure_source_links()` 自动在末尾兜底追加本轮真实注入的前 2 条“检索来源”。

---

## 四、核心架构设计与技术权衡（Why not X?）

| 架构问题 | AIWP 方案 | 备选方案及放弃原因 |
| --- | --- | --- |
| **写操作发给外部系统超时后，为什么宁可卡在 `outcome_unknown` 也不自动重试？** | `claim_dispatch()` 后遇超时/5xx/断连一律锁死 `outcome_unknown` + 部分唯一索引防重 | 外部企业系统（老旧 ERP/审批/工单）普遍缺乏强幂等保证，盲目重试 100% 会造成重复发单/双倍扣款；锁死并交由只读对账或管理员核销才是企业级底线。 |
| **为什么 Custom Connector 要做“断网 OCI 容器 + 回调 Gateway 代理注入密钥”？** | `--network=none` 容器零密钥 + `Connectors.proxy()` 注入凭据与脱敏裁剪 | 第三方或外部团队写的连接器代码不可完全信任；一旦给容器发密钥或放开出网，恶意/有 Bug 的连接器可直接把密钥和全量客户数据 POST 到外网。 |
| **为什么后台写操作完成恢复线程时要剥离所有写工具？** | `background_write_resume=True` 强制切换为只读恢复模式 | 后台恢复时没有真实用户的浏览器 `access_token` 会话绑定，必须切断写能力直到用户在浏览器发起下一条真实交互消息，防止模型链式自动连写。 |
| **为什么 KnowledgeFirst 用代码强制首检，而不是靠 Prompt 叮嘱模型？** | `MODEL_LOGICAL` 钩子直接合成首轮 `knowledge_search` 调用 | 实测大模型即使在强提示词下仍会因“自信幻觉”跳过检索直接作答；代码强制首检不仅把漏检率降到 0，还省掉了第一轮调模型再吐 `tool_calls` 的 1–2 秒 TTFT 延迟。 |
| **为什么知识库正文不存 Checkpoint 和 `retrieval_trace` 表？** | 仅存进程内存 `RunEvidence`，每次物理请求前实时复核 ACL 后瞬态注入 | 满足企业撤权即时生效和合规定密要求——员工离职或被撤出某机密知识库后，绝不会在旧历史日志、记忆或追踪平台里残留明文制度摘录。 |

---

## 五、关键数据表 / 接口 / 源码速记卡

- **业务系统中心 28 表（`aiwp_0007/0008/0011/0016`，PG 专用）**：重点记忆 `aiwp_business_systems`、`connections`、`capabilities`、`versions`、`tool_grants`、`user_credentials`、`authorizations`、`run_snapshots`、`executions`、**`operations`（含 `uq_aiwp_business_op_active_effect`）**、`write_waivers`、`report_templates`/`tasks`/`deliveries`。
- **知识中心 7 表（`aiwp_0009`，PG 专用）**：`aiwp_kb_provider_instance`、`aiwp_knowledge_base`、`aiwp_kb_grant`、`aiwp_kb_document_ref`、`aiwp_kb_job`、`aiwp_kb_retrieval_trace`、`aiwp_kb_audit`。
- **核心路由**：`/api/aiwp/v1/business/*`（96 端点）、`/api/aiwp/v1/knowledge-center/*`（22 端点）、`/api/knowledge/*`（Legacy 2 端点）。
- **核心源码锚点**：
  - 业务中心运行时与写状态机：[`business/runtime.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/runtime.py)、[`operations.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/operations.py)、[`write_dedup.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/write_dedup.py)、[`connector_worker/supervisor.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/connector_worker/supervisor.py)、[`scheduling.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/business/scheduling.py)
  - 知识中心与防泄露注入：[`knowledge_center/runtime.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/runtime.py)、[`staging.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/staging.py)、[`jobs.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/knowledge_center/jobs.py)

---

## 六、面试官高频连环追问（3 轮递进实战 Q&A）

### Q1：让大模型去调企业外部系统的“写接口”（比如转派工单、改订单状态），最危险的是什么？你们在后端怎么设计整套防线？
- **第 1 轮（主回答）**：最危险有三点——越权调用、参数幻觉误写、以及网络超时引发双写。我们建了完整闭环：① 准入冻结 + `tool_search` 限额加载 + `awrap_tool_call` 6 重实时复核（且禁止子 Agent 发起写操作）；② 写前 `precheck` 核实单记录匹配（`0 -> 409`、`>1 -> 422`）+ 加密冻结提案进入 `pending_confirmation` + 保护性中断（不受聊天 `auto` 模式豁免）；③ 用户会话比对确认（+ 可选审批人审批）后由后台 Worker 在发包前瞬间原子 `claim_dispatch()` 占位，携带固定 `operation_id` 派发。
- **第 2 轮（深挖：如果 `claim_dispatch()` 刚做完、HTTP 发出去 12 秒超时了，或者 Gateway 崩溃了怎么办？）**：绝不自动重试！立刻进入 **`outcome_unknown`** 并恢复对话告知模型 `do_not_retry=True`。同时 PostgreSQL 的部分唯一索引 `uq_aiwp_business_op_active_effect(tenant_id, actor_id, capability_id, effect_digest)`（`WHERE resolution_status IS NULL`）会从数据库层面死锁住任何同业务语义的新提案（报 `409 duplicate_write_unknown_outcome`）。
- **第 3 轮（极限追问：锁死了之后用户一直转不了单怎么办？解开锁会不会把历史故障记录抹掉？）**：提供两条受控解封路径——① 调 `/reconcile` 按冻结的 `source_contract` 只读查回源系统，核实已生效则置 `resolution_status="resolved_applied"`；② 管理员线下核对后调 `/resolve-unknown` 写入人工核销结论。**原记录的 `status="outcome_unknown"` 永远保留作不可篡改审计证据**，仅通过 `resolution_status IS NOT NULL` 自动释放部分唯一索引，恢复正常业务。

### Q2：你们支持接入自定义 Python 连接器（Custom Connector），把外部写的代码放到系统里跑不怕被注入后门偷密钥吗？
- **主回答**：绝对不信任连接器代码，采用**“事前验签扫描 + 事中零网零密钥容器 + 代理网关注入凭据”**三层沙箱隔离。① 上传包必须过 Ed25519 签名校验和 AST 禁网/高危调用静态扫描；② 独立守护进程 `connector_worker` 按哈希启一次性容器，锁死 `--network=none --read-only --cap-drop=ALL --pids-limit=24 --memory=48..192m`；③ 容器里没有任何密钥，代码调用 `context.request()` 回调 Gateway 的 `Connectors.proxy()`，由网关负责解密注入凭据、走限流熔断和字段白名单裁剪脱敏后再把 JSON 喂回容器。

### Q3：企业 RAG 系统常被吐槽“模型不查库瞎编”和“机密文档权限失效还在泄露”，你们对接 WeKnora 是怎么解决的？
- **第 1 轮（主回答）**：用两层精准钩子把“防漏检”和“防泄露”全部代码化。① 在 `MODEL_LOGICAL` 放 `KnowledgeFirst`，只要用户选了知识库且非寒暄，代码直接合成首轮 `knowledge_search` 跳过首次模型猜测，100% 防漏检；② 正文只存进程内存 `RunEvidence`，不在 Checkpoint、RunEvent 日志或 `aiwp_kb_retrieval_trace` 表里落盘任何摘录文本，且关闭长期记忆、外部追踪与 Monocle。
- **第 2 轮（深挖：如果首检召回太粗漏掉了长 PDF 里的关键细则，怎么查得更细？中途管理员把用户权限撤了怎么办？）**：① 允许模型最多追加 2 次补查，并支持传入 `within_citation=source_handle` 对同一文档分页拉取 2×50 分块在扩展侧做精确 IDF 词项排序截窗；② 在 `MODEL_PHYSICAL` 层每次发给 LLM 前，逐条调 `store.model_access()` 实时核验 ACL、`index_generation`、`token_version` 与会话过期时间，中途撤权或登出立刻阻断证据注入。
- **第 3 轮（极限追问：上传 50 MiB 文档到 WeKnora 时如果刚好网络超时丢回执，会不会导致本地和远端状态不一致？）**：上传先流式落本地 `0o700` 暂存并查 Office ZIP 炸弹/VBA 宏/加密与内容哈希防重；Worker 打开同一 `O_NOFOLLOW` FD 复验 SHA-256 流式上传，若超时丢回执，`_verify()` 会通过 MD5 定位远程文档并回下校验 **SHA-256 完全一致**才放行发布，否则安全重试或转人工确认。

### Q4：为什么你们给业务系统中心的固定日报单独搞了一个单节点图 `START -> business_report -> END`，而不是直接复用普通定时 Agent？
- **主回答**：因为企业固定日报追求的是**100% 确定性、零幻觉、零多余 Token 成本和可防整点洪峰**。普通定时 Agent 跑自由 LLM 循环既贵又可能偶尔改格式或漏字段；业务日报直接复用宿主 `ScheduledTaskService` 的 `task_kind="business_report"` 扩展点，跑确定性单节点只读图，经过 6 道实时权限/模板复核 + `occurrence_not_before` 确定性抖动错峰，稳定把 HTML 报表原子写到线程 `outputs/`。
