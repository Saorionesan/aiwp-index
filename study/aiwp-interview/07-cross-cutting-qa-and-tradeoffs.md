# 跨模块高频连环追问与架构权衡总题库（24 题实战版）

> [← 上一篇：V4 智能组织与 Browser Use 治理](./06-v4-organization-and-browser-governance.md) ｜ [返回面试总纲](./00-overview-and-pitch.md)
>
> **使用说明**：本篇面向 **A 类（AI Agent 平台/应用后端）+ B 类（通用后端/Java 转 AI 工程）** 面试中的“跨模块深挖、分布式原理、架构 Trade-off 与压力反问”环节。每道题都给出**核心答题骨架（30 秒直击要点）+ 源码级加分展开**，帮你把 V1–V4 的知识点真正串成一张网。

---

## 一、AI Agent 平台工程与上下文治理（Q1 – Q4）

### Q1：长对话 + 上百个工具 + 超长工具输出，你们如何系统性解决上下文爆炸与 Token 失控？
- **答题骨架**：从**工具定义、工具输出、历史消息、存储序列化、步数收尾** 5 个维度全链路治理，绝不只靠“超长截断”。
- **源码级加分展开**：
  1. **工具定义控量**：开启 `tool_search` 延迟发现（业务中心限制单次 ≤5、单 Run 在行锁下 ≤24），未提升工具不传完整 JSON Schema；高频工具用 `McpRoutingMiddleware` 按关键词预提升。
  2. **工具大载荷外置**：`#3 ToolOutputBudgetMiddleware` 与 `tool_artifacts` 将超长终端/API 输出落盘 `.tool-results` 只返摘要+短句柄；`viewed_images` 只存 SHA-256 元数据（上限 32）绝不把图片 Base64 写进历史。
  3. **双门控最终载荷压缩**：`#45 ContextCompactionGate` 在 `MODEL_PHYSICAL` 业务/知识证据注入完成后按**真实最终载荷**估算 Token，超限抛 `_CompactionRequired` 弹回 `#0 RequestCompactionMiddleware` 压历史并重跑转换层（同步触发记忆刷盘与 `TaskContinuity` FTS5 归档）。
  4. **增量 Checkpoint 存储**：支持 `delta` 通道模式（`DeltaChannel` + 周期快照 + `CachedHistorySaver`），避免长对话每步按 $O(N^2)$ 重复序列化全量历史。
  5. **预算与交付窗口**：`LoopDetection` 控死循环、`TokenBudget` 控 Token、`RecursionBudgetMiddleware` 在步数将尽时收敛为仅开 `present_files` 逼模型交成果再文本收尾。

### Q2：你们怎么划分“哪些让大模型自主决定，哪些必须由代码强制执行”？请举 4 个具体例子。
- **答题骨架**：**意图理解、工具参数组织、多步推理和内容总结交给 LLM；权限边界、数据安全、防漏检、外部写入确认与防重必须 100% 代码强制。**
- **4 个王牌实证**：
  1. **知识库首检（V3）**：勾选知识库后的第 1 次 `knowledge_search` 由 `KnowledgeFirst`（`MODEL_LOGICAL`）直接由代码合成调用，不指望模型自觉；第 2/3 次补查与 `within_citation` 钻取才由模型自主决定。
  2. **数据库口径文档阅读（V2）**：DBC 在 `MODEL_PHYSICAL` 瞬态注入并按真实 `AIMessage.id` 落已读收据，派发 SQL 前由 `require_query()` 代码强校验收据和哈希，防模型跳过口径瞎查。
  3. **外部业务写操作（V3）**：模型可填参数发起调用，但写确认提案、保护性中断、`precheck` 单记录校验、语义指纹防重和超时 `outcome_unknown` 锁死全由代码强执行，**不受聊天 `auto` 模式豁免**。
  4. **OA 网页提交（V4）**：模型可帮用户填写 OA 表单草稿，但 `allow_oa_action` 硬锁 `submit=False`，点最终提交按钮代码直接拦截转人工接管。

### Q3：如果线上反馈“用户界面上能看到这个工具（或接口返回 200），但对话里调用时却被拒绝/无法执行”，你从哪两处开始查？
- **答题骨架**：因为我们实行 **Layer-1（看得见）→ RunAdmission（准入冻结）→ Layer-2（执行前实时复核）** 三关分离，所以“看得见却执行不了”优先查 `run_events` 中该 `tool_call_id` 对应的错误 `ToolMessage`，聚焦两处：
  1. **底座 Layer-2 执行拦截器（`wrap_tool_call`）**：检查 `GuardrailMiddleware`（RBAC / 显式拒绝）、`SkillToolPolicyMiddleware`（激活 Skill 的 `allowed-tools` 收窄了白名单）、`ReadBeforeWriteMiddleware`（写文件前未先读）、`SandboxAuditMiddleware`。
  2. **AIWP 业务模块执行前实时门禁**：业务系统中心查 `BusinessTools.awrap_tool_call` 6 重复核（是否同轮经 `tool_search` 加载、Grant 是否刚撤销、能力是否下线/配置漂移、个人凭据/OAuth 是否过期、Redis 熔断器是否打开、是否由子 Agent 或后台恢复误调写工具）；Data Agent 查 `DataToolsMiddleware` 的 DBC 收据、SQLGlot AST 规则与 `hidden_columns` 检查。

### Q4：多智能体（Multi-Agent）协作时，怎么防止“子 Agent 拿父 Agent 的身份越权干坏事”？
- **答题骨架**：遵循**“上下文隔离、权限只缩不扩、关键高危能力禁止下放”**原则。
- **源码实证**：父 Run 冻结的 `RunPolicyBundle` 在委派时调用 `.for_subagent()` 向下收窄——例如业务中心 `BusinessAdmission.delegate()` 允许子 Agent 共享父 Run 的 24 工具和读调用预算，但**彻底禁止子 Agent 发起业务写操作**（直接返 `parent_confirmation_required` 交回主 Agent 提请用户确认）；Data Agent 默认要求 `session + lead_agent`；知识中心子 Agent 继承相同授权库但关闭强首检循环；同时子 Agent 刻意拆分 `tool_call_id` 与服务端 `execution_id` 防跨 Run 碰撞。

---

## 二、Python 异步并发、GIL 与分布式状态机（Q5 – Q8）

### Q5：FastAPI 跑在单线程 `asyncio` 事件循环上，最容易出现什么性能雪崩？AIWP 是怎么防住的？
- **答题骨架**：最大坑是在 `async def` 里误写了同步阻塞操作（文件读写、bcrypt、同步 DB 驱动、`openpyxl`、大模型装配扫描），一个请求卡住事件循环 2 秒，同进程里几百条 SSE 流全部一起卡死！
- **AIWP 四重治理**：
  1. **分层专用线程池**：本地文件操作统走 `deerflow/utils/file_io.py::run_file_io`（自动透传 `ContextVar` 防重入死锁）；Agent 与 MCP 装配统走 `assembly_io.py::run_assembly`（默认 8 线程 + 30 秒饥饿告警）；密码哈希异步卸载。
  2. **解决 `to_thread` 取消陷阱**：停机或超时取消等待线程的协程时，通过 `await_drained()`（`asyncio.shield`）确保底层 OS 线程安全退出后再关闭数据库或删目录。
  3. **重 CPU/大内存起独立进程**：Data Agent Excel/CSV 导出在受控配额下起**独立可终止子进程 `exports_worker.py`**，既彻底绕开 Python GIL，又在退出时 100% 归还 OS 内存。
  4. **CI 自动化阻塞检测**：专门配置 `make test-blocking-io`（Blockbuster 套件）静态+动态抓出误写在事件循环里的同步阻塞 I/O。

### Q6：如何保证高并发下“用户断网/狂点重试/多实例宕机”都不会写坏 Checkpoint 或锁死会话？
- **答题骨架**：四招联手——① `RunManager` 对 6 类 `ThreadOperationKind` 实施**同线程数据库级活跃唯一约束**；② `Idempotency-Key`（按 `sha256(owner + thread + key)` 规范化）核对载荷指纹复用原 Run，且扩展准入冻结只在新建 Run 时执行一次；③ `create_or_reject()` 落库后**零 `await` 缝隙**立刻 `record.task = asyncio.create_task(worker)`，杜绝断连留下 `pending` 僵尸；④ 多实例开启 `run_ownership.heartbeat_enabled` 租约续期，宕机超期由存活节点标记 `orphan_recovered` 并推 `end` 帧释放前端。

### Q7：项目里同时用了 PostgreSQL 咨询锁、表行锁、乐观锁和 Redis Lua，什么时候该用哪一种？
- **答题骨架**：按**锁粒度、跨表范围和热点并发频率**精准分层，绝不“一锁打天下”：
  - **PG 咨询锁（Advisory Lock）**：管全局/跨表低频串行门禁——如宿主迁移锁 `0x0DEE_12F1_0BEE_3682`、AIWP 迁移锁 `714150001`、模型中心写串行锁 `714150002`、数据源领导路由锁 `714150003`、预算锁 `714150004`、语义编译入队锁 `714150017`、智能组织并发槽位锁 `(709172, 1)`、浏览器策略修订锁 `714160001`。
  - **PG `FOR UPDATE` / `SKIP LOCKED` 行锁**：管队列消费（`aiwp-business-writes`、`aiwp_kb_job`、组织 `CommandRow`、浏览器 `HandoffRow` 恢复）与精确行计数（`RunSnapshotRow` 24 工具上限、组织任务 Token 结算），严格按固定锁序防死锁。
  - **乐观锁 `revision` CAS**：管低冲突配置更新（模型连接、线程模型设置、线程绑定库、业务写确认、知识库编辑、浏览器登录态防晚到写复活）。
  - **Redis 原子 Lua 脚本**：管高频跨实例限流排队、全集群 429 冷却（基于 Redis 服务端 `TIME` 防节点时钟漂移）与业务外部调用熔断器。

### Q8：智能组织调度（`aiwp_org_run_commands`）和定时通知（`notification_deliveries`）为什么用 PostgreSQL Transactional Outbox 而不上 Kafka/RabbitMQ？
- **答题骨架**：① **事务强一致**：把“业务状态流转”和“待执行命令/通知”写在同一条 PG 事务里，天然消灭“DB 提交成功但发 MQ 失败或重发”的双写一致性难题；② **架构简洁契合私有化**：单企业私有化部署本来就需要 PG，省掉一整套 MQ 集群的部署、监控与故障演练成本；③ **吞吐完全匹配**：AI Agent 任务的瓶颈在秒级/分钟级 LLM 推理而非每秒十万级消息吞吐，PG `FOR UPDATE SKIP LOCKED` + 咨询锁绰绰有余。

---

## 三、企业级数据安全、权限与外部写入一致性（Q9 – Q12）

### Q9：AIWP 103 张业务表全部禁止物理外键，那怎么防止删掉父记录留下孤儿脏数据、怎么防并发死锁？
- **答题骨架**：用**“单元测试强锁禁 FK + 固定锁序短事务 + 事务外网络 I/O + 显式引用清理”**替代数据库物理外键。
- **展开细节**：
  - 所有 AIWP 业务仓储强制遵守自顶向下的统一加锁顺序（如 `source -> context -> scope`、`thread -> source -> run`），消除交叉加锁死锁；
  - 禁止在 SQL 事务内做任何网络 I/O（LLM、外部 HTTP、源库查询），把事务压缩在毫秒级；
  - 删连接/删账号时由业务代码或 `disable_account_policy_resources()` 显式级联吊销子资源与密文，避免不同迁移链之间隐式级联锁表。

### Q10：写外部业务系统超时卡在 `outcome_unknown`，完整链路怎么做到既不双写又最终能恢复业务？
- **核心答法**：抓住 4 个关键词——**`claim_dispatch()` 不可逆占位 → `outcome_unknown` 禁重试 → 部分唯一索引 `uq_aiwp_business_op_active_effect` 按语义指纹锁死重发 → `/reconcile` 只读对账或 `/resolve-unknown` 人工核销写 `resolution_status` 解锁（同时永留 `status="outcome_unknown"` 审计原貌）**。详见 [V3 专篇](./05-v3-business-center-and-knowledge-center.md)。

### Q11：员工离职被停用账号，你们怎么确保他手里所有东西立刻全部失效？
- **核心答法**：**1 次状态变更 + 6 条链路实时联动**：
  1. 改 `users.is_active=False` 并递增 `users.token_version` → 旧 Web JWT Cookie 下次请求立刻 `401 token_invalid`；
  2. PAT 校验每次实时查 `UserRow` 立即失效；
  3. 触发 `disable_account_policy_resources()` → 业务中心吊销其 OAuth 令牌、清空个人静态凭据、取消待确认/排队写操作；
  4. 浏览器治理递增 `revocation_epoch` 切断其企业隔离会话并使旧登录态不可复活；
  5. 模型出站 `CredentialTransport` 与知识中心 `store.model_access()` 每次物理发包前重读 `UserRow` 与 `token_version`；
  6. 登出或停用立即清空进程内存中的知识库 `RunEvidence` 缓存。

### Q12：企业安全审计最关注 SSRF、公式注入和恶意代码执行，你们在哪些地方做了纵深防御？
- **核心答法**：按攻击面一一对应报出真实组件：
  1. **防 SSRF & DNS Rebinding**：模型 `CredentialTransport`、业务 `BusinessTransport`、Oracle Thin `oracle_transport.py` 与浏览器 `BrowserEgressProxy` 统一封锁内网/云元数据 IP、禁用 3xx 自动重定向、**固定解析后的合法 IP 并保留 SNI**；模型连接改 `base_url` 立刻撤销旧密钥防钓鱼改址泄密。
  2. **防 Excel/CSV 公式注入与大整数截断**：共享包 `integerai-tabular` 统一中和 `=+-@` 等公式前缀（放行合法负数）并把超 15 位整数转文本单元格。
  3. **防不可信代码/文件攻击**：Custom Connector 走 Ed25519 验签 + AST 禁网扫描 + `--network=none --read-only` 零密钥 OCI 容器；Skill 走 `skillscan` 静态+LLM 扫描；知识库上传查 Office ZIP 解压炸弹（<=128 MiB）与 VBA 宏；文件访问全程 `O_NOFOLLOW` 防符号链接穿越。

---

## 四、数据库、RAG 与混合检索深挖（Q13 – Q16）

### Q13：宿主 29 表、AIWP 103 表和 LangGraph 表共用一个 PostgreSQL，双 Alembic 迁移链怎么避免互相打架？
- **核心答法**：四重隔离机制——① 分开两张版本表（`alembic_version` vs `aiwp_alembic_version`）；② 分开两把 PG 启动迁移锁（`0x0DEE_12F1_0BEE_3682` vs `714150001`）；③ 靠 `table_prefix: aiwp_` 双向过滤（宿主 `include_object` 排除 `aiwp_*`，AIWP `schema_filter.py` 只含 `aiwp_*`，双方均忽略 LangGraph 表），确保 `--autogenerate` 永不误删对方表；④ AIWP 按 15 个功能域维护 `schema_ready(engine, feature)` 门禁（TTL 5s/1s），某模块缺迁移只让该模块局部返回 503，不拖垮全站。

### Q14：语义引擎为什么用 PG `pgvector` 而不另起 Milvus？`<=3000` 切精确扫描是怎么想的？
- **核心答法**：① **权限事务强一致**：隐藏列变更时在同一 PG 事务触发 `drift_hook("hidden")` 递增 `policy_epoch` 并退休旧索引代数，彻底消除跨异构向量库同步延迟导致敏感列漏出的风险，同时少运维一套组件；② **解决 HNSW 后过滤召回退化**：`<=3000` 条授权资产直接 `unnest(visible_keys)` 精确余弦（毫秒级且 100% 召回），`>3000` 条且维数命中 `768/1024/1536` 才走局部 HNSW 索引再后过滤，条数不足自动兜底回退精确扫描；且仅改 Rerank 模型不触发向量重建。

### Q15：你们怎么低成本减少大模型写 SQL 时的“JOIN 扇出翻倍、日期格式不对、枚举码错配”？
- **核心答法**：**事前实证 + 事中规划 + 事后零 IO 体检**三连击——① 离线采样画像沉淀日期/枚举格式，双阶段 FK 实证（有索引点查 / `>=90%` 样本包含率）过滤假关联；② 在线 `join_planner` 用已验证优先 BFS 规划无扇出 JOIN 路径与角色消歧；③ `query_data_source` 执行完后由 `query_checks.py` 纯内存解析 SQL AST 对照授权投影，**不查库、不调 LLM** 揪出 5 类隐患并注入最多 2 条 `analysis_warnings` 让模型当场自纠。

### Q16：为什么 Data Agent 口径文档和知识库检索摘录都要放 `MODEL_PHYSICAL` 瞬态注入，不直接写进 `messages` 历史？
- **核心答法**：一举解决三大难题——① **合规定密与撤权即时生效**：正文不落 Checkpoint、`RunEvent` 和 `retrieval_trace` 表（并经 `restore_journal_tool_message()` 剥离），用户被撤权后历史记录零残留；② **防上下文雪球式膨胀**：历史轮次不需要反复携带十几 KB 过期检索原文，省掉大量重复输入 Token；③ **隔离重试影响**：`MODEL_PHYSICAL` 配合最内层 `#45 ContextCompactionGate` 精准计算每次物理发包前的真实窗口长度，不撑爆模型。

---

## 五、Java / Spring Boot 背景专属对比与迁移问答（Q17 – Q20）

### Q17：从 Java/Spring Boot 切到 Python/FastAPI/LangGraph，你踩过或重点规避了哪些思维误区？
- **高分回答（一口气说清 4 个精准失效点）**：
  1. **`ThreadLocal` → `ContextVar`**：asyncio 多请求共享同一 OS 线程，绝不能用 `threading.local()` 否则严重串用户，必须用 `contextvars.ContextVar`（`create_task` 自动复制快照）。
  2. **`ExecutorService` → `create_task` + `to_thread` + 子进程**：`create_task` 不开线程；同步阻塞库必须 `to_thread`（停机配 `await_drained`）；重 CPU/内存导出必须起独立子进程绕开 GIL。
  3. **`@Valid` DTO → `Pydantic` vs `TypedDict`**：`ThreadState` 等 `TypedDict` 运行期只是普通 `dict` 不做校验，真正运行期强校验靠 `Pydantic BaseModel`（AIWP 配置普遍设 `extra="forbid", frozen=True`）。
  4. **Filter/Interceptor → HTTP Middleware (LIFO) vs Agent Middleware（三向调度）**：Starlette HTTP Middleware 后注册在外层且对 SSE 只过一次；Agent Middleware 跑在后台图循环里且 `after_model`/`after_agent` 是**逆序执行**。

### Q18：Spring 有 `@Transactional` 声明式事务，你们在 Python SQLAlchemy 里怎么保证事务不滥用？
- **核心答法**：我们显式使用短生命周期 `async with session.begin():`（同步控制面连接用显式事务块），并立下三条比 `@Transactional` 更严格的工程红线：① **一切网络 I/O（LLM、外部业务 HTTP、源库 SQL、WeKnora）绝对禁止放在 SQL 事务内**；② 写操作遵循严格固定锁序防死锁；③ 如反馈自动发布等“次要动作失败不应回滚主成功”的场景，显式使用**嵌套 Savepoint** 局部回滚。

### Q19：对比 Java SPI / Spring Boot Starter，你们的 `deerflow-extension-api` 有什么独到之处？
- **核心答法**：它不是简单的“扫包自动装配”，而是**面向企业安全与 AI 运行时定制的强边界契约**：① 零第三方依赖（21 个纯标准库模块）；② 禁止自动扫 classpath，只认运维只读 `config.yaml -> plugins:` 防 RCE；③ 路由挂载强防遮蔽、禁带 lifespan；④ 独创 AI 专属的 `RunAdmissionPolicy`（在 Run 锁内冻结不可序列化策略包）和 `Placement` 5 锚点（把扩展中间件精确钉在逻辑决策层或物理请求层）。

### Q20：Python 有 GIL，你们单 Worker Gateway 怎么扛企业并发？
- **核心答法**：区分 **I/O 密集型** 和 **CPU 密集型**——① 企业 AI 平台 95% 时间都在等 LLM 流式响应、PG/Redis 和外部业务 HTTP（纯网络 I/O），单线程 `asyncio` 事件循环天然能轻松挂起成百上千条并发 SSE 连接，不受 GIL 瓶颈限制；② 同步库/文件卸载到 `run_file_io`/`run_assembly` 线程池；③ 真正吃 CPU 的 Excel 生成剥离到独立子进程 `exports_worker.py`，第三方连接器剥离到容器 `connector_worker`；④ 当单机到达瓶颈时，开启 7 项多实例门禁（PG + Redis StreamBridge + 租约心跳 + Redis 限流）即可水平扩展多台 Gateway 实例。

---

## 六、项目边界诚实度、架构反思与演进方向（Q21 – Q24）

### Q21：你们这套系统目前还有哪些已知局限或技术债？（压力反问加分必杀题！）
- **答题原则**：绝不吹“完美无缺”，主动说出 **3–4 个基于真实源码核实的清晰边界 + 对应缓解/演进方案**，瞬间拉满资深工程师可信度：
  1. **定位边界**：当前是**单企业私有化多用户部署**（`tenant_id` 默认 `"default"`），不是公有云多租户商业 SaaS 计费隔离平台。
  2. **配置与安全默认值注意**：① 业务中心 `transport.py` 默认直连 HTTPS 设了 `verify=False`，上线高敏系统必须显式配置 `tls_profile_id` 开启严格 CA 校验；② 示例配置 `config.example.yaml` 的 `run_events.backend` 默认是 `memory`，上生产必须切为 `db`（多实例门禁会自动兜底拦住）。
  3. **预算与通知边界**：① 智能组织 `aiwp_org_tasks.tokens_reserved` 虽有列名，但现行源码实现为“锁下前检已结算用量 + `call_id` 幂等后置实结”，极端并发下最后一轮存在轻微超额容忍空间；② 定时任务主动推送目前仅企业微信适配器实现了 `proactive_notifications`，其余 IM 渠道待按需扩展；③ Data Agent 暂不支持无线程共享挂载的远端 Sandbox 同步（代码显式 fail-closed 拒绝）。

### Q22：如果未来企业规模再扩大 10 倍，单进程 Gateway+Embedded Runtime 成为瓶颈，你会怎么演进拆分？
- **核心答法**：因为我们在 V1 就把 `StreamBridge`（Redis）、`Checkpointer`/`RunManager`（PG 租约）、`Extension API` 全部做了抽象解耦，演进路径非常平滑：
  1. **第一步（无痛水平扩容）**：直接开启 7 项多实例门禁，在 Nginx 后挂多台无状态 Gateway 实例（PG + Redis + 共享线程卷）。
  2. **第二步（按工作负载动静分离）**：把后台重型异步 Worker（语义编译/向量构建、知识库分块上传、智能组织调度器、业务写执行器）拆到独立的 Worker 进程组，与面向前端实时 SSE 交互的 Gateway 节点隔离资源，避免重编译抢占在线对话延迟。
  3. **第三步（跨区域/多租户隔离）**：将 `tenant_id` 全链路下沉为 Row-Level Security 或分库路由，并把 Sandbox / Browser 池彻底云原生化（K8s Provisioner + Shared OpenSandbox）。

### Q23：你们在文档里强调“体验优先（Experience-First）”，在安全和体验冲突时举 2 个真实权衡？
- **核心答法**：核心理念是**“守住低摩擦真安全底线（授权、加密、只读守卫、写确认、隐藏列、审计），坚决砍掉拖垮准确率和日常使用的安全剧场”**——
  1. **语义引擎默认单步原子发布 + Opt-out PII 排除**：不强制单维护者走繁琐双人审批（保留可选 `require_two_person_review` 开关）；不逼管理员对 2000 个字段逐一勾选采样白名单，而是默认采样 + 自动排除 `hidden_columns` 和疑似 PII。
  2. **草稿/反馈合并采用建设性冲突选择**：3-Way 合并或采纳纠偏遇同名/墓碑冲突时，给出清晰对比并允许选择覆盖/复活，而不是死胡同式硬拒绝；同时在 `auto` 模式下依然绝不豁免外部写确认和隐藏列保护。

### Q24：假如明天交给你一个新需求：“新增一项面向企业合规审计的只读查询能力”，你在 AIWP 后端怎么落地？
- **核心答法（完整展现工程规范意识）**：先遵守 **Extension-First（扩展优先）** 原则评估，绝不随手改 `deerflow/` 核心，按场景选型对标已有样板：
  1. **如果是纯 HTTP 只读报表接口**：仿照 `app/aiwp/conversation_metrics/`（极简）或 `data_sources/router.py`，写纯 `APIRouter`（不嵌套 `include_router`）并在 `app/aiwp/extension.py::install()` 挂载，加 `session` 校验、归属过滤与 `Cache-Control: no-store`。
  2. **如果是查外部系统**：零代码通过 V3 业务系统中心导入 OpenAPI / MCP / Custom Connector 发布并配 `ToolGrantRow`。
  3. **如果是查企业数据库**：复用 V2 数据源 + Data Agent + 语义引擎，自动享受 SQLGlot 与隐藏列保护。
  4. **如果是新增给 Agent 调用的只读工具**：参照 `app/aiwp/data_agent/tools.py` + `admission.py`，补齐 `RunAdmissionPolicy` 冻结策略 + `awrap_tool_call` 执行前复核；如需新表，走 `aiwp_` 前缀独立 Alembic 迁移且**严禁物理外键**，最后补单测并通过 `test_harness_boundary.py` 边界检查。
