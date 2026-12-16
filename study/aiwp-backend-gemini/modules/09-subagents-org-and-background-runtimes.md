# 业务模块 09：多智能体、V4 智能组织与后台执行体系

> [← 上一章：文件、沙箱与 Browser Use V4](./08-files-workspace-sandbox-and-browser.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：可观测性、运维与排障指南 →](./10-observability-ops-and-troubleshooting.md)

**真实用户动作开场**：场景 A（V4 智能组织）——运营总监发起一项“月度经营复盘”组织团队任务，先由“数据分析岗”查数并产出报表，进入人工阶段门禁审批通过后再交由“业务行动岗”提请一笔工单变更（由总监本人确认并经审批人批准），整单验收后把优秀排障步骤提炼为不可变“组织 Skill”固化给团队复用；场景 B（定时与 IM）——员工在飞书发送指令并订阅每周一早上 9 点定时汇总，系统自动在后台排队、非交互执行并通过企业微信主动推送结果摘要。

---

## 1. 职责与边界

本模块涵盖 AIWP 中**超越单次同步浏览器对话**的全部多 Agent 协作与后台执行机制——初学者务必区分它们的**状态归属与恢复语义**：

| 机制 | 源码位置 | 触发来源 | 长期状态归属 | 进程崩溃能否恢复 |
| --- | --- | --- | --- | --- |
| **普通子 Agent (`task`)** | [`deerflow/subagents/`](../../../../backend/packages/harness/deerflow/subagents/) | `collaborative` 模式主 Agent 调 `task` 工具 | 进程内注册表 + 父 `ThreadState.delegations` | **不保证**跨重启自动续跑 |
| **持久批处理 (`batch_task`)** | [`deerflow/subagents/batch_service.py`](../../../../backend/packages/harness/deerflow/subagents/batch_service.py) + [`app/subagent_batches/`](../../../../backend/app/subagent_batches/) | 显式调 `batch_task` 批量提交 | SQL 表 `subagent_batches` / `subagent_batch_items` + JSONL 制品 | **支持**（租约恢复） |
| **V4 智能组织（P1 & P2）** | [`app/aiwp/organization/`](../../../../backend/app/aiwp/organization/) | `/api/aiwp/v1/org/tasks` 发起岗位或团队任务 | 16 张 PG 表（`aiwp_0012`/`0013`/`0015`）+ 持久 Outbox `aiwp_org_run_commands` | **支持**（租约 + 孤儿恢复 + D2 查询防重对账） |
| **Agent Teams 插件** | [`backend/extensions/sources/deerflow-extension-agent-teams/`](../../../../backend/extensions/sources/deerflow-extension-agent-teams/) | 全栈插件 UI 或 `@成员` / `send_member` | 插件本地 `storage_path` 文件存储 | 依赖插件自身存储与 `AgentRuns` |
| **定时任务 (`ScheduledTask`)** | [`app/scheduler/`](../../../../backend/app/scheduler/) | Cron / 一次性定时 / 手动 `/trigger` / 业务日报 | SQL 表 `scheduled_tasks` / `scheduled_task_runs` / `scheduled_task_events` / `notification_deliveries` | **支持**（`queued` 持久队列 + 租约 + 多实例 PG 咨询锁） |
| **MCP 后台长任务** | [`app/mcp_tasks/`](../../../../backend/app/mcp_tasks/) + [`deerflow/mcp/tasks/`](../../../../backend/packages/harness/deerflow/mcp/tasks/) | Agent 提交返回远程句柄的耗时 MCP 工具 | SQL 表 `mcp_tasks`（`ThreadState.background_tasks` 仅放 20 条投影） | **支持**（脱离 Agent 循环独立轮询与租约恢复） |
| **IM 消息渠道 & GitHub** | [`app/channels/`](../../../../backend/app/channels/) + [`app/gateway/github/`](../../../../backend/app/gateway/github/) | 10 类外部平台消息或 GitHub Webhook | `channel_connections` 等 4 表 + `webhook_deliveries` + 本地会话映射 JSON | 通过 Gateway 普通 Run 路径执行；GitHub 忙碌时内存缓冲合并 |
| **能力中心 MCP OAuth** | [`app/aiwp/mcp_oauth/`](../../../../backend/app/aiwp/mcp_oauth/) + [`routers/mcp_oauth.py`](../../../../backend/app/gateway/routers/mcp_oauth.py) | 员工在能力中心发起远程 MCP 浏览器授权 | PG 表 `aiwp_mcp_oauth_states` / `aiwp_mcp_oauth_tokens`（`aiwp_0010`） | 持久令牌 + 单飞刷新租约 |

---

## 2. 代码地图与首处断点

| 子域 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **Subagents & Batches** | [`deerflow/tools/builtins/task_tool.py`](../../../../backend/packages/harness/deerflow/tools/builtins/task_tool.py)、[`deerflow/subagents/{executor,registry,capacity,acceptance_checks,batch_service}.py`](../../../../backend/packages/harness/deerflow/subagents/)、[`routers/{subagents,subagent_batches}.py`](../../../../backend/app/gateway/routers/) | `SubagentExecutor`、`SubagentExecutionCapacity`、`SubagentBatchService`、`check_acceptance_criteria()` |
| **V4 智能组织（P1 & P2）** | [`app/aiwp/organization/`](../../../../backend/app/aiwp/organization/)：`extension.py`, `models.py`, `catalog.py`, `capabilities.py`, `tasks.py`, `orchestrator.py`, `scheduler.py`, `host.py`, `runtime.py`, `authority.py`, `business.py`, `data_routing.py`, `artifacts.py`, `recovery.py`, `learning.py`, `learning_worker.py`, `skills.py`, `analytics.py`, `router_{units,catalog,tasks,learning,insights}.py` | `OrganizationService`、`OrganizationGatewayHost`、`OrgRunAdmission`、`OrgCollaboration`、Outbox `CommandRow` 调度器、经验提炼 Worker、54 个路由 |
| **定时任务与通知** | [`app/scheduler/{service,notification_delivery,notification_text}.py`](../../../../backend/app/scheduler/)、[`routers/scheduled_tasks.py`](../../../../backend/app/gateway/routers/scheduled_tasks.py) | `ScheduledTaskService`、`NotificationDeliveryWorker`、`launch_scheduled_thread_run` |
| **MCP / MCP 长任务 / MCP OAuth** | [`deerflow/mcp/{cache,session_pool,oauth,tools}.py`](../../../../backend/packages/harness/deerflow/mcp/)、[`app/mcp_tasks/service.py`](../../../../backend/app/mcp_tasks/service.py)、[`app/aiwp/mcp_oauth/{protocol,service,store}.py`](../../../../backend/app/aiwp/mcp_oauth/)、[`routers/{mcp,personal_mcp,mcp_tasks,mcp_oauth}.py`](../../../../backend/app/gateway/routers/) | `MCPSessionPool`、`McpTaskService`、`McpInteractiveOAuthService` |
| **IM 渠道与 GitHub** | [`app/channels/{message_bus,manager,service,base,feishu,slack,telegram,discord,dingtalk,wecom,wechat,qq,buzz,github}.py`](../../../../backend/app/channels/)、[`routers/{channels,channel_connections,github_webhooks}.py`](../../../../backend/app/gateway/routers/) | `MessageBus`、`ChannelManager`、`ChannelService`、`ChannelRunPolicy` |

> **第一处值得打断点的位置**：普通委派打在 [`deerflow/subagents/executor.py::SubagentExecutor.execute_async`](../../../../backend/packages/harness/deerflow/subagents/executor.py)；智能组织打在 [`app/aiwp/organization/orchestrator.py::advance`](../../../../backend/app/aiwp/organization/orchestrator.py#L157) 与 [`host.py::OrganizationGatewayHost.dispatch`](../../../../backend/app/aiwp/organization/host.py#L167)；定时任务打在 [`app/scheduler/service.py`](../../../../backend/app/scheduler/service.py)。  
> **原因**：这些点正好是“后台编排引擎”把持久状态转换成真正 Gateway Run 准入的分界线。

---

## 3. 配置与执行

### 3.1 普通子 Agent 的双 ID 隔离与权限继承

- **刻意拆分的两个 ID**（[`backend/AGENTS.md:17`](../../../../backend/AGENTS.md#L17)）：模型生成的 `tool_call_id` 仅作 `ToolMessage`、`task_*` SSE 进度卡片和 `ExtensionData.scope_id` 的关联键（因为不同父 Run 中模型可能生成重复 ID）；后台注册表、取消、轮询与超时清理一律使用服务端生成的全局唯一 `execution_id`（`SubagentResult.task_id`）。
- **独立上下文 ≠ 独立磁盘目录**：子 Agent 在持久隔离事件循环中运行独立消息状态，但通常继承父线程文件目录；父 Run 的用户身份、知识范围、Skill 策略与 `RunPolicyBundle.for_subagent()` 严格向下约束，子 Agent 无法靠参数扩大权限。

### 3.2 V4 智能组织（P1 + P2）核心运转机制

- **配置与门禁**：仅当 `config.yaml -> plugins[app.aiwp.extension:install].config` 显式包含 `organization:` 块且 `enabled: true` 时激活；强依赖 **PostgreSQL `aiwp_0015+`**（P2 业务写入额外要求 `aiwp_0016+` 及 V3 `writes_enabled`）。
- **三大协作拓扑（不可变版本冻结）**：
  - `RoleSpec`（岗位）与 `TeamSpec`（团队）编辑在草稿上，`POST /publish` 校验拓扑上限、共享标准模型（严禁个人套餐/CLI 模型）与人工门禁槽位后生成不可变 `RoleVersionRow` / `TeamVersionRow`；发起任务时锁定目标版本号与冻结 `BIGINT` Token 预算（默认 1,000 万，受 `max_total_tokens` 2,000 万封顶）。
  - 支持单岗、`stage_pipeline`（顺序阶段 + 可选 `human_approval` 门禁）、`manager_workers`（主管委派）和 `peer_handoff`（对等转交，防 `A->B->A->B->A` 乒乓死循环）。
- **持久 Outbox 命令调度（不直接裸调 Run）**：
  - 所有驱动动作（`start`、`rework`、`clarify`、`resume_children`、`resume_business`、`recover_results`）均先作为 `CommandRow` 写入 `aiwp_org_run_commands`（由 `pg_try_advisory_xact_lock(709172, 1)` 原子卡控全局/发起人/单任务并发槽位 `holds_slot`）。
  - `OrganizationGatewayHost.dispatch()` 用合成 `auth_source="organization"` 请求创建受 `managed_thread_guard` 保护的 `org-<32hex>` 线程（普通浏览器访问返回 404），通过 `OrgRunAdmission` 注入 `RuntimeAgentProfile` 并设置 `host_token_budget_allowed=False`（改由组织自身 `_RoleModelAdmission` 在每次物理模型调用前锁行校验已结算累计用量 + 调用后按 `call_id` 精确结算，详见 [旧稿差异 §3 澄清](../appendices/02-diff-with-legacy-doc.md#3-证据冲突与特别澄清)）。
- **P2 两大闭环**：
  1. **联动 V3 业务写入**（`p2_business_write_enabled`）：岗位调 V3 写工具时将 `{task_id, assignment_id, command_id, ...}` 记入 `OperationRow.dispatch["organization"]`（PG 表达式索引 `ix_org_business_task`），挂起并生成组织确认待办；本人确认后可选走业务中心审批人审批（原子写入 `business_approval_decided` 事件）；V3 通用续跑循环跳过组织来源，改由组织调度器生成 `CommandRow(kind="resume_business")` 精准恢复。
  2. **经验提炼与不可变组织 Skill**（`p2_learning_enabled`）：后台 `learning_worker.py` 在事务外调用共享标准模型从脱敏事件/成果中提炼改进建议，若是 `org_skill` 则经 `deerflow.skills.review.analyzer` 扫描验签（零 blocker）；审阅批准后在一个原子事务中发布 `SkillVersionRow` 及采纳它的新 `RoleVersionRow`/`TeamVersionRow`，运行时只读投影到 `/mnt/user-data/uploads/org-skills/{version_id}/{slug}/SKILL.md`。

### 3.3 定时任务、MCP 长任务、IM 渠道与 MCP OAuth 关键工程约束

- **定时任务（[`app/scheduler/service.py`](../../../../backend/app/scheduler/service.py)）**：`uq_scheduled_task_run_active` 确保单任务仅一个活跃 occurrence（`queued`/`launching`/`running`）；忙碌**绝不跳过而是持久排队**，重复触发合并，同线程 FIFO 串行；`scheduler.multi_instance=true` 使用 PG 咨询锁保护全局 `max_concurrent_runs`；`NotificationDeliveryWorker` 仅向支持 `proactive_notifications` 的渠道推送（**当前源码中仅企业微信 `wecom.py` 实现主动推送**）。
- **MCP 长任务（[`app/mcp_tasks/service.py`](../../../../backend/app/mcp_tasks/service.py)）**：把轮询彻底移出 LLM 循环，Agent 仅保留提交入口，后台服务按租约轮询远程状态并触发通知 Run。
- **IM 渠道（10 适配器）**：通过 `MessageBus` + `ChannelManager` 经 `langgraph-sdk` 调用 Gateway HTTP（带 `X-DeerFlow-Internal-Auth` + CSRF 头）；流式出站严格执行**助手类型白名单**（只发 `ai`/`AIMessageChunk`/`assistant`，杜绝把隐藏 `<memory>` / `<durable_context_data>` 泄露到群聊，Buzz 渠道另有二次防泄露拦截）；用户绑定通过 `/connect <code>`（Telegram `/start <code>`）实现单一活跃归属权转移；GitHub Webhook 仅在配置 `GITHUB_WEBHOOK_SECRET` 时挂载且默认开启忙碌期消息缓冲。
- **能力中心 MCP OAuth（[`app/aiwp/mcp_oauth/`](../../../../backend/app/aiwp/mcp_oauth/)）**：严格遵守 **`extensions_config_write_lock` → `extensions_config_file_lock` → 短 DB 行锁** 的全局加锁顺序，全部网络发现/令牌交换/刷新/吊销都在锁外执行，防止多 Worker 死锁或并发删配置后令牌复活。

---

## 4. 接口与数据

- **智能组织（54 接口，Prefix `/api/aiwp/v1/org`，强制 `session + X-Expected-User-Id`）**：
  - 单元与成员（7）：`/units*`
  - 目录与授权主体（19）：`/roles/import-from-agent`、`/tasks/preflight`、`GET /grant-subjects`（搜索<=25，批量回显<=50）、`/{roles|teams}*`（CRUD/publish/disable/versions/grants）
  - 任务与交互（14）：`/meta`、`/tasks`（CRUD/attachments/detail/events/artifacts/download）、`/assignments/{id}/{clarify,rework}`、`/gates/{stage_key}/decision`、`/comments`、`/accept`、`/cancel`、`/operations/{oid}/confirm`
  - 经验提炼与 Skill（10）：`/skills*`、`/learning-proposals*`（`extract`/`sources`/`PATCH`/`approve`/`reject`）
  - 运维指标与记分卡（4）：`/metrics/runtime`（admin）、`/scorecards/{overview,teams/{id},roles/{id}}`
- **宿主后台路由**：`/api/subagents/*`、`/api/threads/{tid}/subagent-batches/*`、`/api/scheduled-tasks/*`（含 `POST /preview-cron`）、`/api/threads/{tid}/mcp-tasks/*`、`/api/channels/*`、`/api/webhooks/github`、`/api/mcp/oauth/*`。
- **数据表**：宿主表（`managed_subagents`、`subagent_batches*`、`scheduled_tasks*`、`notification_deliveries`、`mcp_tasks`、`channel_*`、`webhook_deliveries`）+ AIWP 组织 16 表（`aiwp_0012`/`0013`/`0015`）+ MCP OAuth 2 表（`aiwp_0010`），详见 [附录五](../appendices/05-data-and-state-index.md)。

---

## 5. 逐步跟读（智能组织任务编排与澄清成功路径 + 返工下游失效分支）

### 5.1 核心成功路径：发起团队任务 → Outbox 领取 → 岗位执行与澄清 → 验收交付

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | 发起人提交 | `POST /api/aiwp/v1/org/tasks` → [`tasks.py::create`](../../../../backend/app/aiwp/organization/tasks.py#L19) | 锁账号、校验幂等键、锁内 `preflight()` 冻结 `team_version_id` 与 `BIGINT` 预算、认领暂存附件，写 `TaskRow` 并调 `orchestrator.advance()` 创建首批 `AssignmentRow` + `CommandRow(kind="start")` | HTTP 同步 PG 事务 |
| 2 | 后台组织调度器 | [`scheduler.py::run`](../../../../backend/app/aiwp/organization/scheduler.py#L148) → `orchestrator.claim()` | 抢占并发咨询锁 `709172, 1`，原子领取 `CommandRow`（`holds_slot=True`, `status="admitting"`）；事务外投递只读输入附件与组织 Skill 包 | 后台轮询 + 磁盘 I/O |
| 3 | `OrganizationGatewayHost` | [`host.py::dispatch`](../../../../backend/app/aiwp/organization/host.py#L167) → `start_run()` | 实时复查 `authority.load_launch()`，创建 `org-<32hex>` 隔离线程，走 `OrgRunAdmission` 冻结 `RuntimeAgentProfile`（关长期记忆/外部追踪/宿主预算），派发普通 Run | 协程（内部准入） |
| 4 | 岗位请求澄清 | 模型调 `org_request_human_input` → `host.observe()` → `orchestrator.finish()` | Assignment 进入 `waiting_clarification`，自动创建 `ActionRow(kind="clarification")`；发起人调 `POST .../clarify` 校验表单字段后入队 `CommandRow(kind="clarify")` 恢复原线程 | 中断 + 人工表单 + 续跑 |
| 5 | 产出正式成果与验收 | 模型调 `present_files` / `aiwp_business_render_report` → `artifacts.finish_outputs()` | 在共享 `flock` 保护下按内容哈希归档 `/mnt/user-data/outputs/*` 写入 `ArtifactRow`；全阶段完成后开启 `final_acceptance` 待办，发起人验收闭环 | 磁盘归档 + DB 事务 |

### 5.2 源码可证异常 / 返工分支：阶段门禁打回返工（`decision="rework"`）

- 门禁审阅人调用 `POST /tasks/{tid}/gates/{stage_key}/decision` 传入 `decision="rework"`：
  1. [`lineage.py::AssignmentLineage`](../../../../backend/app/aiwp/organization/lineage.py#L9-L75) 计算该节点在流水线或动态拓扑中的全部下游依赖。
  2. 在同一任务锁事务内将下游 Assignment 标为 `stale`、其产出 `ArtifactRow.review_status` 标为 `superseded`、撤销尚未派发到上游的 P2 业务写操作（`upstream_called is False`）、作废旧门禁待办，并在**同一 `thread_id`** 下创建 `attempt_no + 1` 的新 Assignment 与 `CommandRow(kind="rework")` 保留上下文纠偏重跑。

---

## 6. 与 Agent 的关系

- 无论是普通 `task`、持久批处理、定时任务、IM 渠道还是 V4 智能组织，**底层全部复用同一套 Gateway `start_run()` → `RunManager` → `run_agent()` → `assemble_lead_agent()` 引擎**，绝不另起第二套 LLM 执行循环！
- 唯一刻意不使用自由 LLM 图的是 **V3/V4 定时业务日报（`task_kind="business_report"`）**，它走单节点确定性只读 `StateGraph`，保证固定日报 100% 可复现、零模型幻觉。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_subagent_executor.py`](../../../../backend/tests/test_subagent_executor.py)、[`test_scheduled_task_service.py`](../../../../backend/tests/test_scheduled_task_service.py)、[`test_aiwp_org_gateway_acceptance.py`](../../../../backend/tests/test_aiwp_org_gateway_acceptance.py)（双 Gateway + Nginx + PG）、[`test_aiwp_org_p2_business_write.py`](../../../../backend/tests/test_aiwp_org_p2_business_write.py)、[`test_aiwp_org_p2_learning_and_skills.py`](../../../../backend/tests/test_aiwp_org_p2_learning_and_skills.py)、[`test_mcp_interactive_oauth.py`](../../../../backend/tests/test_mcp_interactive_oauth.py)。
- **应观察变量**：`CommandRow.{kind,status,holds_slot,run_id,settled_tokens}`、`AssignmentRow.{status,attempt_no,thread_id}`、`ScheduledTaskRunRow.{status,lease_until}`、`McpTaskRow.status`。
- **改动同步项**：改动智能组织运行契约或预算须核对 `aiwp_0015` BIGINT 校验；改动 IM 渠道出站须确保 `_accumulate_stream_text` 的助手白名单不被放宽；改动 MCP 配置写入口须严守“配置锁在 DB 锁前”。
- **一句话总结**：所有后台任务与多 Agent 编排都把“长期状态与调度策略”留在各自专用 PostgreSQL 状态机中，把“单次智能推理执行”统一委托给 Gateway Runtime，从而同时获得可靠恢复与一致的安全隔离。
- **源码自测小问题**：如果一个已发布的组织岗位在执行途中发生 Gateway 进程崩溃（`stop_reason == "orphan_recovered"`），且崩溃前它已经成功跑完了一条 Data Agent SQL 查询，恢复机制会重新把那条 SQL 再查一遍吗？请查证代码。  
  - **参考答案**：**不会重查源库 SQL**。[`app/aiwp/organization/recovery.py`](../../../../backend/app/aiwp/organization/recovery.py) 与 [`data_routing.py`](../../../../backend/app/aiwp/organization/data_routing.py) 会核对已有 `QueryContextRow` 与 Checkpoint；若查询已完成且检查点有效，组织调度器会入队 **`CommandRow(kind="recover_results")`**，向线程注入已核验的 `query_data_source` `ToolMessage` 回执，并开启 `recovery_results_only=True` 将恢复 Run 限制为只做文件读写整理，绝不重复向外部源库派发 SQL。
