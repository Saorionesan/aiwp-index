# V4：智能组织多智能体编排（P1/P2）与 Browser Use 企业治理

> [← 上一篇：V3 业务系统中心与 WeKnora 知识库](./05-v3-business-center-and-knowledge-center.md) ｜ [返回面试总纲](./00-overview-and-pitch.md) ｜ [下一篇：跨模块 24 题深度追问与架构权衡 →](./07-cross-cutting-qa-and-tradeoffs.md)
>
> 配套源码字典：[modules/09 多智能体与智能组织](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/09-subagents-org-and-background-runtimes.md) · [modules/08 文件、沙箱与 Browser V4](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/08-files-workspace-sandbox-and-browser.md)

---

## 一、一句话定位与解决的核心痛点

**一句话定位**：V4 让 AIWP 跨越单人单轮对话边界，攻克企业级 AI 落地的最后两座大山：
1. **Part A — 智能组织（`app/aiwp/organization/`，P1 & P2，16 张 PG 表，54 个接口）**：把单个智能体升级为**带部门架构、不可变版本化岗位/团队、跨小时持久化 Outbox 多拓扑协作、人工门禁打回返工、联动 V2/V3 查数与写审批、还能从完成任务里提炼“组织 Skill”持续进化**的企业数字团队。
2. **Part B — Browser Use V4 治理 + Shared OpenSandbox（`browser_automation/` + `app/aiwp/browser_governance/` + `shared-opensandbox`，8 张 PG 表 + 1 序列，17 个 `browser_*` 工具）**：攻克企业里**没有 API 的老旧 OA、BI、内网网页系统**，在“零明文调试端口 + 企业隔离浏览器 + 域名出口策略瞬时熔断 + 遇登录/提交自动转交人工接管”的护栏下替员工干活。

**解决的 6 个企业实战痛点**：
1. **普通 Subagent 撑不起复杂跨岗位流程**：内存委派进程一重启就丢，没有版本冻结、没有阶段人工审批门禁、打回返工时不知道把哪些下游成果一起作废。
2. **多实例下多智能体并发超限与崩溃重复查库**：两台 Gateway 同时推进团队任务容易打爆全局并发；如果岗位崩溃前刚查完一条生产 SQL，崩溃恢复不能傻傻重查源库。
3. **团队做完的好经验留不下来**：上次费劲排查出来的业务 SOP 留在聊天记录里，下次同事还得从头教 AI。
4. **给 AI 开浏览器太危险**：原生 Playwright/Chromium 暴露 `--remote-debugging-port` 极易被跨站或同机探测；AI 如果连着公司内网乱访问未授权域名、甚至替员工在 OA 上直接点了“最终付款提交”，后果不堪设想！
5. **浏览器自动化卡在 SSO 登录与验证码**：企业内网系统普遍有复杂 MFA/验证码，纯自动化根本过不去，必须支持“AI 停下叫人接手登录 → 保存加密登录态 → 归还控制权自动续跑”。
6. **多 Worker 环境下浏览器会话与策略怎么同步**：A 节点起着浏览器，管理员在 B 节点突然封禁了某个外网域名，必须毫秒/秒级切断 A 节点已打开的浏览器隧道！

---

## 二、白板级技术架构图（智能组织 Outbox 编排 + Browser V4 治理双图）

### 图 1：V4 智能组织（P1/P2）持久化 Transactional Outbox 编排架构

```mermaid
flowchart LR
    User["发起人 / 审批人"] -->|"POST /api/aiwp/v1/org/tasks<br/>(幂等键 + preflight 冻结版本与预算)"| TaskDB[("PG 组织任务主表<br/>TaskRow + AssignmentRow<br/>+ Outbox: aiwp_org_run_commands")]

    TaskDB -->|"PG 咨询锁 (709172, 1)<br/>原子卡控全局/用户/任务并发槽"| Sched["后台调度器 scheduler.py<br/>领取 CommandRow (holds_slot=True)"]
    Sched -->|"1. 事务外投递只读附件与组织 Skill"| Host["OrganizationGatewayHost<br/>创建受保护隔离线程 org-<32hex><br/>(普通浏览器访 404)"]
    Host -->|"2. 复用统一 Gateway start_run()<br/>OrgRunAdmission 注入 RuntimeAgentProfile"| RT["V1 Embedded Runtime & Lead Agent<br/>(关长期记忆/外部追踪/宿主预算)"]

    RT -.->|"P2 查数: 组织路由防重"| V2["V2 Data Agent<br/>(aiwp_data_query_routes)"]
    RT -.->|"P2 写操作: 组织内确认+审批"| V3["V3 业务系统中心<br/>(OperationRow -> resume_business)"]
    RT -->|"产出成果 / 请求澄清 / 阶段完成"| Orch["orchestrator.finish()<br/>按拓扑推进下阶段 或 建人工门禁/返工(Lineage)"]
    Orch --> TaskDB
    TaskDB -.任务验收后.-> Learn["P2 Learning Worker<br/>共享标准模型提炼 -> skillscan 验签<br/>-> 审批发布不可变组织 Skill"]
```

### 图 2：Browser Use V4 双运行时与 PG+Redis 企业治理架构

```mermaid
flowchart LR
    Agent["Agent 17 个 browser_* 工具"] --> Mgr["NativeBrowserManager"]
    UserLive["浏览器 Live v2 WS<br/>/api/threads/{tid}/browser/stream"] --> Live["LiveBrowserConnection<br/>(独占观众锁 + control_epoch)"]
    Live --> Mgr

    Mgr -->|"Local 模式: 零 TCP 端口"| Pipe["双匿名 os.pipe (fd 3/4) Chromium<br/>+ 回环 SOCKS5 BrowserEgressProxy<br/>(禁 QUIC/WebRTC, 250ms 断流)"]
    Mgr -->|"Managed 模式 (V4 生产)"| Signed["SignedBrowserChannel<br/>10s HMAC action 签名<br/>(剥离 Token/Cookie)"]
    Signed --> OpenSB["Shared OpenSandbox 容器<br/>native_worker.py + DownloadSpool"]

    Mgr -.挂载 3 大扩展钩子.-> Gov["AIWP browser_governance (8表+1序列)<br/>1. DomainPolicy (Redis PubSub + 1s PG轮询)<br/>2. OA草稿拦截 / BI三方权限交集<br/>3. BrowserHandoff 人工接管中断与自动续跑"]
```

---

## 三、全量功能项详解（Part A 智能组织 8 项 + Part B Browser V4 治理 6 项）

### Part A：智能组织（V4 P1 & P2，16 张 PG 表，54 个 HTTP 接口）

> 启用前提：`config.yaml -> plugins[app.aiwp.extension:install].config` 显式包含 `organization:` 块且 `enabled: true`，强制依赖 **PostgreSQL `aiwp_0015+`**（开启 P2 业务写需 `aiwp_0016+` 及 V3 `writes_enabled`）。

#### 功能 1：单企业多部门组织树与统一授权主体搜索
- **初学者通俗理解**：给平台补齐“组织架构”（研发部、财务部、运营部及其成员关系），并让岗位、团队乃至其他业务模块能够按部门或个人精确授权。
- **实现细节**：`aiwp_org_units`、`aiwp_org_unit_members`、`aiwp_org_grants`，提供 7 个 `/units/*` 接口与统一主体搜索 `GET /api/aiwp/v1/org/grant-subjects`（单次搜索 ≤ 25 条，批量回显 ≤ 50 条）。

#### 功能 2：不可变版本化岗位（Role）与团队（Team）目录
- **解决什么痛点**：如果一个运行了 2 小时的团队任务正在执行第 2 阶段，管理员此时改了第 3 阶段岗位的提示词或工具列表，任务会直接错乱且无法审计！
- **不可变版本设计**：
  - `RoleSpec`（岗位：支持从现有 Custom Agent 一键导入 `/roles/import-from-agent`）与 `TeamSpec`（团队）修改只在草稿上进行；
  - `POST /publish` 时强校验拓扑上限、**强制使用企业共享标准模型（严禁绑定个人订阅套餐或 CLI 模型！）** 与人工门禁槽位，生成**不可变快照 `RoleVersionRow` / `TeamVersionRow`**；
  - 发起任务前 `preflight()` 在锁内冻结目标版本号与 Token 预算，后续草稿再怎么改，在途任务永远按冻结版本稳定跑完。

#### 功能 3：三种企业多智能体协作拓扑（加单岗执行）
- 除了单个岗位直跑，支持 3 种典型企业协作编排拓扑：
  1. **`stage_pipeline`（流水线阶段模式）**：按顺序分阶段流转（如“数据分析岗 → 报告撰写岗 → 业务行动岗”），阶段间可插入 **`human_approval` 人工门禁**，审阅通过才放行下一阶段。
  2. **`manager_workers`（主管派单模式）**：由主管岗位拆解任务并动态委派给下属执行岗位，汇总各子岗位成果。
  3. **`peer_handoff`（对等移交模式）**：同级专家岗位之间按需移交任务，后端内置**防乒乓死循环守卫**（阻断 `A -> B -> A -> B -> A` 无限互踢）。

#### 功能 4：持久化 Transactional Outbox 调度、隔离线程与崩溃防重查 SQL
- **核心分布式可靠性引擎（[`orchestrator.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/orchestrator.py)、[`scheduler.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/scheduler.py)、[`host.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/host.py)）**：
  1. **严禁直接裸调后台 Run**：一切驱动动作（`start`、`rework`、`clarify`、`resume_children`、`resume_business`、`recover_results`）必须先作为一条持久化命令 **`CommandRow`** 与状态变更写在同一 PG 事务的 `aiwp_org_run_commands`（Outbox 表）中！
  2. **多实例并发槽位原子卡控**：调度器通过 **`pg_try_advisory_xact_lock(709172, 1)`** 原子卡控全局 / 发起人 / 单任务三级并发配额，领取后置 `holds_slot=True, status="admitting"`；在**事务外**向磁盘投递只读输入附件和组织 Skill 包。
  3. **隔离受控线程与复用统一 Runtime**：`OrganizationGatewayHost.dispatch()` 用合成 `auth_source="organization"` 内部请求创建 `org-<32hex>` 隔离线程（受 `managed_thread_guard` 保护，普通浏览器接口访问直接返回 **404**），经 `OrgRunAdmission` 注入 `RuntimeAgentProfile`（同时关闭长期记忆、外部追踪与宿主普通 Token 预算），**100% 复用 V1 Gateway `start_run()` → `RunManager` → `run_agent()` 主链**！
  4. **崩溃后防重查 SQL（面试超级亮点！）**：如果岗位执行途中 Gateway 崩溃触发 `orphan_recovered`，恢复逻辑（[`recovery.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/recovery.py)）会先检查已存在的 `QueryContextRow` 与 Checkpoint——如果崩溃前 SQL 已经查完落盘，调度器不重跑原查询，而是入队 **`CommandRow(kind="recover_results")`**，直接把已核验的 `query_data_source` `ToolMessage` 回执注入线程，并置 `recovery_results_only=True` 将恢复 Run 限制为只做文件整理，**绝不重复冲击生产源库！**

#### 功能 5：人工澄清、成果归档与 `AssignmentLineage` 返工级联作废
- **澄清交互**：岗位遇到信息缺失时调用 `org_request_human_input` → Assignment 进入 `waiting_clarification` 并生成 `ActionRow(kind="clarification")` → 发起人调用 `POST .../clarify` 提交表单后入队 `CommandRow(kind="clarify")` 恢复原线程。
- **成果归档**：岗位调 `present_files` 或 `aiwp_business_render_report` 后，`artifacts.finish_outputs()` 在共享 `flock` 锁保护下按内容哈希归档 `/mnt/user-data/outputs/*` 写入 `ArtifactRow`；全阶段完成后开启 `final_acceptance` 终审验收闭环。
- **阶段门禁打回返工（`decision="rework"`）**：[`lineage.py::AssignmentLineage`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/lineage.py#L9-L75) 自动计算被打回节点的全部下游依赖，在**同一任务锁事务**内完成四件原子操作：① 将所有下游 Assignment 置为 `stale`；② 将下游产出的 `ArtifactRow.review_status` 置为 `superseded`；③ 撤销尚未发往上游的 P2 业务写操作（`upstream_called is False`）；④ 作废旧门禁待办，并在**同一 `thread_id`** 下以 `attempt_no + 1` 创建新 Assignment 与 `CommandRow(kind="rework")` 保留上下文纠偏重跑！

#### 功能 6：BIGINT Token 预算控制（含源码实测诚实澄清）
- 迁移 `aiwp_0015` 将组织 Token 预算扩展为 `BIGINT`（默认 1,000 万，受 `max_total_tokens` 2,000 万封顶）。组织 Run 会通过 `RunPolicy(host_token_budget_allowed=False)` 关闭宿主普通 Token 预算避免双重拦截。
- **面试必须诚实讲清的源码实情**：虽然表里有 `tokens_reserved` 列且旧文档注释提过预扣，但核对当前源码 [`orchestrator.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/orchestrator.py) 与 [`runtime.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/runtime.py)，**实际机制是“模型调用前在任务行锁下核查已结算累计用量（超限抛 `_OrgBudgetExceeded` 阻断）+ 调用后按 `call_id` 幂等结算厂商真实返回用量”**，并未做调用前估算预扣。主动点出这种“真实源码实现 vs 表结构演进细节”会极大增加面试官信任感！

#### 功能 7：P2 企业级闭环（联动 V3 业务写审批 + 经验提炼不可变组织 Skill）
- **P2-1 联动 V3 业务写入（`p2_business_write_enabled`）**：岗位调用 V3 写工具时，将 `{task_id, assignment_id, command_id}` 写入 `OperationRow.dispatch["organization"]`（建有 PG 表达式索引 `ix_org_business_task`），挂起并生成组织确认待办；本人经 `POST /tasks/{tid}/operations/{oid}/confirm` 确认（+ 可选业务中心审批人批准）后，V3 通用恢复循环刻意跳过组织来源记录，改由组织调度器生成 `CommandRow(kind="resume_business")` 精准接力恢复！
- **P2-2 经验提炼与不可变组织 Skill（`p2_learning_enabled`）**：任务验收后，后台 [`learning_worker.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/learning_worker.py) 在事务外用共享标准模型从脱敏事件/成果中提炼改进建议（`aiwp_org_learning_proposals`）；若提案类型为 `org_skill`，先过 `deerflow.skills.review.analyzer` 安全扫描确保零 blocker；审阅人点批准后在**同一原子事务**中发布不可变 `SkillVersionRow` 及采纳它的新 `RoleVersionRow`/`TeamVersionRow`，运行时只读投影到 `/mnt/user-data/uploads/org-skills/{version_id}/{slug}/SKILL.md` 供全团队复用！同时提供 `/metrics/runtime` 与 `/scorecards/*` 团队/岗位绩效记分卡。

#### 功能 8：面试必考横向对比 — 为什么 AIWP 有 4 种多智能体方案？各自怎么选？

| 方案 | 所在模块 | 核心形态 | 持久化与崩溃恢复 | 典型适用场景 |
| --- | --- | --- | --- | --- |
| **1. 普通 Subagent（`task`）** | V1 `deerflow/subagents/` | 单次对话内主 Agent 临时派活（进程内注册表） | 仅记在父 `ThreadState.delegations`，**不跨重启续跑** | 临时并行调研 3 个网页、写一段独立脚本（分钟级） |
| **2. 持久批处理（`batch_task`）** | V1 `app/subagent_batches/` | 同质化批量任务拆成 N 条子项并行跑 | SQL `subagent_batches*` + 租约恢复 + JSONL 成果 | 批量审 100 份合同、批量提取 200 条记录 |
| **3. Agent Teams 独立插件** | 独立扩展 `deerflow-extension-agent-teams` | 多个完整 Custom Agent 围绕共享看板 `@成员` 自由对话（`send_member`/`read_team_context`） | 插件本地 `storage_path` 文件存储 | 轻量开放式圆桌讨论、研发头脑风暴（无严格审批流） |
| **4. V4 智能组织（`organization`）** | V4 `app/aiwp/organization/` | 不可变版本岗位/团队 + 3 拓扑 + 人工门禁/返工 + Outbox + 联动 V2/V3 + 经验沉淀 | **16 张 PG 表 + Outbox 租约 + 防重查 SQL 恢复** | 跨岗位、强合规、需审批/预算控制/可审计的企业核心流程 |

---

### Part B：Browser Use V4 自动化与企业治理 + Shared OpenSandbox（8 表 + 1 序列）

#### 功能 9：双模式原生 CDP 运行时（零明文调试端口 + OpenSandbox 签名通道）
- **初学者通俗理解**：让 AI 看网页、点按钮、填表单，靠的是 17 个 `browser_*` 工具（`navigate`/`click`/`type`/`snapshot`/`screenshot`/`scroll`/`download`/`handoff` 等）和浏览器底层的 CDP（Chrome DevTools Protocol）。
- **彻底解决传统 Playwright/CDP 安全漏洞的两套模式**（[`deerflow/community/browser_automation/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/community/browser_automation/)）：
  1. **Local 模式（匿名双管道，无 TCP 端口）**：`chromium_pipe.py` 起垫片进程把一对匿名 `os.pipe` 复制到 `fd 3/4` 后 `execv` Chromium（`--remote-debugging-pipe`），**宿主机上彻底不监听任何调试端口**！所有网页出站流量强制走每会话专属回环 SOCKS5 `BrowserEgressProxy`（禁 QUIC/WebRTC 绕过、封锁云元数据与 PG/Redis/Gateway/OpenSandbox 基础设施，策略失效 **250ms 内强制断流**）。
  2. **Managed 模式（V4 生产 Shared OpenSandbox 签名转发通道）**：每会话派生 32 字节 HMAC 密钥写入 `0o600` `.browser-proof`，所有 CDP 指令经 `SignedBrowserChannel` 包装成含 `method`/`target`/`req_id`/`intent_digest` 的 **10 秒 TTL 签名 `dispatch` 帧**；远端容器 `BrowserForwarder` 严查方法白名单、`actor != "paused"` 与上传目录，**彻底剥离 `X-Execd-Access-Token` 和 Cookie**！

#### 功能 10：全局域名出口策略 + Redis Pub/Sub 与 1s PG 轮询双保险
- **分层权限治理（`aiwp_browser_domain_policies`）**：
  - 平台管理员设全站网络上限 `network_envelope`（域名/CIDR/端口白名单）与 `access_mode`（`oa_draft`/`bi_readonly`/`interactive`/`read_only`）；
  - 业务管理员仅能管理本人负责系统，且只允许在其子集内微调 `action_rules`/`notes`/`enabled`。
- **修改策略如何秒级切断全集群旧会话？**
  - 在部署咨询锁 `714160001` 下递增全局 `DomainPolicyRow.version`，把所有旧修订活动会话置为 `CLOSING`；
  - 向 Redis Pub/Sub `aiwp:browser:policy:ver` 瞬时广播；
  - **即使 Redis 暂时挂了也不怕**：各节点 `BrowserGovernanceService._reconcile()` 每 **1 秒主动轮询 PostgreSQL** 兜底读取最新修订并调用 `revoke_policy_before(revision)` 在 250ms 内切断旧会话出口代理！

#### 功能 11：企业站点适配器（OA 草稿防误提交 + BI 只读三方权限交集）
- **OA 草稿模式（`access_mode="oa_draft"`）**：允许 AI 帮员工登录企业 OA 填好报销/审批草稿，但 [`site_access.py::allow_oa_action`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/site_access.py#L342) 强校验操作在运维已核验动作表内且 **`submit=False`、主站同源、精确 DOM `id` 与 `site_version` 匹配**。一旦 AI 试图点最终“提交”按钮，立刻抛 **`oa_submit_requires_live`** 自动转交人工接管由员工本人亲手点提交！
- **BI 只读导出模式（`access_mode="bi_readonly"`）**：[`bi_scope.py::authorize_bi_scope`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/bi_scope.py#L18) 取 **平台上限 `network_envelope` ∩ 业务规则 `action_rules` ∩ 源端隔离世界 `read_identity()` 返回的 `SourceBIEvidence`** 三方权限交集！导出前后双重核验，并过 `integerai_tabular.csv_cell` 中和公式注入后才原子落盘 `outputs/`。同时命中企业站点会自动销毁公网 Profile 切入 `enterprise_isolated` 隔离环境，用 `Fetch.enable` 拦截一切跨域和非 GET 请求。

#### 功能 12：个人加密登录态与 `browser_handoff` 人工接管无缝续跑
- **完整接管闭环**（[`handoffs.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/handoffs.py)）：
  1. AI 访问企业内网遇到登录页/验证码/OA 最终提交 → 返回 `needs_human` → 挂在 `Placement.TOOL_RAW` 的 `BrowserHandoffMiddleware` 落库 `aiwp_browser_handoffs(status="waiting")`（受 `uq_browser_handoff_pending` 单会话单挂起约束）、暂停会话、推送 `browser_handoff` 卡片并调用 LangGraph **`interrupt(locator)`** 挂起图。
  2. 员工打开前端 Live v2 WebSocket（`WS /api/threads/{tid}/browser/stream`，强验 Cookie + WS-CSRF Origin + Redis 独占观众锁），点击 `take_control` 递增 `control_epoch` 亲自完成 SSO/MFA 登录。
  3. 员工点击 `return_control` → 后端验证页面并用 `BoundSecretCipher` 加密保存个人登录态 `aiwp_browser_auth_states`（绑定 `revocation_epoch` + `state_version` CAS 防止晚到写回复活已被撤销的旧登录态！）→ `HandoffRow` 置 `queued`、控制权归还 `agent`。
  4. 后台 `_resume_next()`（1s 轮询 `SKIP LOCKED`）领取 `queued` 交接并调 `resume_thread_interrupt(kind="browser_handoff")` 恢复原图——**且不重跑原导航工具**，引导模型直接观察已登录的当前页面继续往下干！

#### 功能 13：原生下载双阶段硬链接账本与多 Worker 连续性中继
- **下载账本（[`download_ledger.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/download_ledger.py)）**：`STAGING -> STAGED -> PUBLISHING -> ACKNOWLEDGED` 四态硬链接发布（单会话上限 128 个），即使回执丢失也按 `(st_dev, st_ino, st_size, sha256)` 精确幂等对账，绝不重复发布或丢文件。
- **多 Worker 连续性与跨 Worker 导航中继**：
  - 使用 PG `BIGINT` 序列 **`aiwp_browser_ref_seq`** 全局单调分配 DOM 元素引用 ID 防跨节点冲突；Redis 存 CAS 路由、Live 独占锁与 512 KB 签名 DOM Ref 缓存。
  - 前端调 `POST .../browser/navigate` 携带 30s `X-Browser-Control-Proof`，若请求落到未持有 Live WebSocket 的 Worker B，由 `LiveRestRouter` 经本机 **`0o600` Unix Domain Socket** 直接中继给持有连接的 Worker A，**证明令牌永不进 Redis**！

#### 功能 14：独立扩展 `deerflow-extension-shared-opensandbox` 容器池运维
- 位于 [`examples/deerflow-extension-shared-opensandbox/`](../../../autonomous-ai-work-platform/examples/deerflow-extension-shared-opensandbox/)（V4 CI 镜像构建可选装），注册 `BrowserRuntimeResolver` 接管生产级容器化浏览器，并联合 `SandboxRecoveryHook` 维护 `aiwp_sandbox_controllers` / `aiwp_sandbox_operations` PG 控制账本，提供 5 个管理员运维接口（`/api/extensions/shared-opensandbox`）：`GET /status`、`POST /drain`（优雅排空）、`POST /resume`、`POST /rebuild`、`POST /recover-rejected-create`（回收创建被拒的脏容器）。

---

## 四、核心架构设计与技术权衡（Why not X?）

| 架构问题 | AIWP 方案 | 备选方案及放弃原因 |
| --- | --- | --- |
| **智能组织为什么用 PostgreSQL Transactional Outbox，而不是直接发 Kafka/RabbitMQ 或内存队列？** | 状态变更与 `CommandRow` 写在同一 PG 事务 + `pg_try_advisory_xact_lock` 抢槽位 | ① 私有化部署少运维一套 MQ 中间件；② 彻底消除“DB 提交了但 MQ 没发出去”的双写不一致难题；③ 并发槽位与租约全部依托 PG 强一致事务，天然抗多实例竞态。 |
| **为什么 `org-<32hex>` 组织线程禁止普通浏览器 `/api/threads/*` 直接访问？** | `managed_thread_guard` 对普通路由返回 404，仅允许经 `/api/aiwp/v1/org/*` 交互 | 防止绕过智能组织的预算控制、版本冻结、门禁审批和返工血缘链，直接往后台岗位线程里乱插用户消息破坏编排状态机。 |
| **为什么阶段门禁打回返工要在同一 `thread_id` 下重跑并级联作废下游？** | 同线程保留上轮思考与反馈上下文，用 `AssignmentLineage` 原子把下游标 `stale`/成果标 `superseded`/撤销未派发写操作 | 开新线程重跑会丢失“上次错在哪”的纠偏语境；如果不级联作废下游和未派发写操作，旧阶段产物会和返工后的新产物混在一起污染最终交付。 |
| **为什么 Browser V4 Local 模式坚持用匿名双 `os.pipe` 而不用常见的 `--remote-debugging-port=9222`？** | `fd 3/4` 匿名管道通信，宿主机零监听端口 | 本地开放 TCP 调试端口极易被同宿主机其他进程或 DNS Rebinding 网页探测接管整个浏览器；匿名管道仅父子进程可见，彻底消灭端口攻击面。 |
| **为什么浏览器域名策略变更要做“Redis Pub/Sub + 1 秒 PG 轮询”双机制？** | 正常靠 Redis 毫秒级广播，同时每 1 秒轮询 PG 兜底 | Redis Pub/Sub 是“发后即忘（At-most-once）”，节点闪断或重连瞬间会丢广播；加 1 秒 PG 轮询后即使 Redis 完全不可用，策略吊销依然在 1.25 秒内全集群强一致生效。 |

---

## 五、关键数据表 / 接口 / 源码速记卡

- **智能组织 16 张 PG 表（`aiwp_0012/0013/0015`）**：`aiwp_org_units`/`unit_members`/`grants`；`roles`/`role_versions`/`teams`/`team_versions`；`tasks`/`task_assignments`/`task_artifacts`/`task_events`/`run_commands`（Outbox）/`task_actions`；`skills`/`skill_versions`/`learning_proposals`。
- **Browser 治理 8 张 PG 表 + 1 序列（`aiwp_0014`）**：`aiwp_browser_ref_seq`、`aiwp_sandbox_controllers`/`operations`、`aiwp_browser_sessions`、`aiwp_browser_domain_policies`、`aiwp_browser_auth_states`/`session_auth_bindings`、`aiwp_browser_handoffs`、`aiwp_browser_audit_logs`。
- **核心路由**：`/api/aiwp/v1/org/*`（54 接口）、`WS /api/threads/{tid}/browser/stream` + `POST .../browser/navigate`、`/api/aiwp/v1/browser/*`（4 接口）、`/api/aiwp/v1/admin/browser/*`（9 接口）、`/api/extensions/shared-opensandbox/*`（5 接口）。
- **核心源码锚点**：
  - 智能组织：[`organization/orchestrator.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/orchestrator.py)、[`scheduler.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/scheduler.py)、[`host.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/host.py)、[`lineage.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/lineage.py)、[`recovery.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/recovery.py)、[`learning_worker.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/learning_worker.py)
  - 浏览器与治理：[`browser_automation/chromium_pipe.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/community/browser_automation/chromium_pipe.py)、[`browser_governance/site_access.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/site_access.py)、[`bi_scope.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/bi_scope.py)、[`handoffs.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/handoffs.py)、[`download_ledger.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/browser_governance/download_ledger.py)

---

## 六、面试官高频连环追问（3 轮递进实战 Q&A）

### Q1：多智能体（Multi-Agent）框架市面上很多，你们 V4 智能组织在架构上是怎么做到企业级高可靠、可恢复、不失控的？
- **第 1 轮（主回答）**：把“编排状态机”和“单次 LLM 推理”彻底解耦。① 岗位和团队发布后冻结为不可变版本，发起任务时锁版本和 `BIGINT` Token 预算；② 编排状态和驱动命令全部持久化到 PG Transactional Outbox（`aiwp_org_run_commands`），通过咨询锁 `(709172, 1)` 控并发、支持 `stage_pipeline`/`manager_workers`/`peer_handoff`（带防乒乓死循环）；③ 真正执行时由 `OrganizationGatewayHost` 100% 复用 V1 Gateway Runtime 跑受控隔离线程 `org-<32hex>`。
- **第 2 轮（深挖：如果流水线第 2 阶段已经跑完了，第 3 阶段甚至已经提了一笔业务写操作待确认，这时门禁审阅人把第 1 阶段打回返工，你们怎么清理残局？）**：[`AssignmentLineage`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/lineage.py) 算出全部下游血缘，在**同一任务锁事务**内原子将下游 Assignment 置 `stale`、下游成果置 `superseded`、撤销尚未发往上游的 P2 业务写操作（`upstream_called is False`）、作废旧门禁，并在原 `thread_id` 下递增 `attempt_no` 入队 `CommandRow(kind="rework")` 保留纠偏记忆重跑。
- **第 3 轮（极限追问：如果某个数据分析岗执行到一半宿主机挂了，恢复时怎么防止把耗时 30 秒的生产 SQL 再查一遍？）**：[`recovery.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/organization/recovery.py) 核对 `QueryContextRow` 和 Checkpoint，若 SQL 已执行成功并有可信结果，直接入队 `CommandRow(kind="recover_results")`，把已核验的 `ToolMessage` 回执注入线程并置 `recovery_results_only=True` 限制恢复 Run 仅整理文件，零重复查询源库！

### Q2：你们同时有 Subagent、`batch_task`、`agent-teams` 和智能组织，面试官如果问“这不就是重复造轮子吗？”，怎么回答？
- **主回答**：完全不是重复造轮子，而是**针对四种不同的生命周期与治理强度做的正交分层**——且它们底层全部复用同一套 Gateway Runtime 执行引擎：① 临时单会话内分拆子活（不要求跨重启续跑）用 `task`；② 同质化百条批量跑用 SQL 持久化的 `batch_task`；③ 轻量自由圆桌讨论用独立可选插件 `agent-teams`；④ 跨部门、长耗时、需要不可变版本/人工门禁/返工血缘/V3 写审批/经验提炼的企业核心流程才上 V4 智能组织。

### Q3：AI 操作企业内网 OA 和 BI 浏览器时，你们如何保证它“只填草稿不乱点提交”“只导授权范围的数据”“遇到登录自动交给人”？
- **第 1 轮（主回答）**：靠“运行时隔离 + 策略治理 + Handoff 保护性中断”三件套。① Local 走零 TCP 端口的匿名双管道 + 回环 SOCKS5 代理，Managed 走 OpenSandbox 10 秒 HMAC 签名通道；② 命中企业站点立即销毁公网 Profile 切入 `enterprise_isolated` 并用 `Fetch.enable` 拦截非 GET 与跨域请求；③ OA 模式在 `allow_oa_action()` 强锁 `submit=False` + 精确 DOM id + 站点版本，企图提交直接抛 `oa_submit_requires_live` 转交人工；BI 模式取平台网络上限、业务规则与源端隔离世界身份的三方交集。
- **第 2 轮（深挖：人工接管完成登录后，怎么保证登录态安全保存且恢复时不会重跑原导航命令？）**：用户在前端 Live v2 WebSocket 点击 `take_control` 递增 `control_epoch` 完成登录并 `return_control` 后，后端用 `BoundSecretCipher` 加密存 `AuthStateRow`（配 `revocation_epoch` + `state_version` CAS 防并发复活已撤销态），`HandoffRow` 置 `queued` 由后台 `_resume_next()` 调 `resume_thread_interrupt()` 精准唤醒图——`BrowserHandoffMiddleware` 消费中断且刻意不重跑原导航工具，让模型直接基于已登录页面往下执行。
- **第 3 轮（极限追问：管理员临时封禁了一个外网域名，多 Worker 部署下 Redis 恰好闪断了，旧浏览器会话会不会继续泄露流量？）**：不会！修改 `DomainPolicyRow` 在 PG 锁下递增全局 `version` 并标旧会话 `CLOSING`，除了发 Redis Pub/Sub 广播外，每个 Worker 的 `_reconcile()` 每 1 秒主动轮询 PG 读取已提交修订，调用 `revoke_policy_before(revision)` 在 250ms 内强断旧会话出口代理隧道，确保故障模式下依然秒级收敛。
