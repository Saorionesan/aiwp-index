# 实战案例二至四：业务工单只读查询、冻结写入与定时周报汇总

> [← 上一篇：普通流式聊天与断点教程](./01-chat-and-breakpoint-debugging.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [业务专章 04：业务系统中心](../modules/04-business-system-center.md) ｜ [下一篇：数据分析与业务/制度联合检索 →](./03-data-analysis-and-hybrid-policy.md)

本篇覆盖三个在当前仓库中**已完整实现源码与 PostgreSQL 测试**的 V3/V4 业务系统中心核心场景（全部采用统一虚构示例 ID，仅作静态阅读与本地模拟，不触碰外部业务系统）：
- 虚构员工：`u_demo_chen`（客服小陈）；虚构同事：`u_demo_wang`（小王）；虚构主管审批人：`u_demo_mgr`
- 虚构系统与连接：`sys_ticket_01` / `conn_ticket_prod`（生产 REST 工单系统，配置了个人 OAuth 与 `tls_profile_id="corp_ca"`）
- 虚构已发布能力：`cap_ticket_list`（只读，`ver_list_01`）与 `cap_ticket_assign`（单条写入，`ver_assign_02`，含 `precheck`、`If-Match`、`idempotency_header="X-Idempotency-Key"` 与 `lookup_path="/tickets/{operation_id}"`）
- 虚构会话：`t_demo_biz_01`

---

## 案例二：“帮我查一下我负责的未关闭工单。”（业务只读全链路）

### 前置条件与简化输入

- 启用 `business_center.enabled=true`（PostgreSQL `aiwp_0016+` + Redis `protection`）；管理员已发布 `cap_ticket_list` 并向 `u_demo_chen` 授予活跃 `ToolGrantRow`；小陈已完成 `conn_ticket_prod` 的个人 OAuth 授权（`AuthorizationRow.status="connected"`）。
- 用户消息（Run `r_demo_biz_01`）：`{"role": "user", "content": "帮我查一下我负责的未关闭工单。"}`

### 时序图

```mermaid
sequenceDiagram
    participant U as 小陈 (Web Session)
    participant GW as Gateway start_run + BusinessAdmission
    participant AG as Lead Agent + BusinessTools
    participant DB as PostgreSQL (business_*)
    participant RD as Redis Protection
    participant EXT as 外部工单系统 (REST)

    U->>GW: POST /threads/t_demo_biz_01/runs/stream
    GW->>DB: BusinessAdmission._scope() 查活跃 Grant + 已发布版本
    GW->>DB: committed() 写入 RunSnapshotRow(catalog={cap_ticket_list: ver_list_01, ...})
    Note over AG: 初始模型只看到 tool_search，看不到具体业务工具 Schema
    AG->>AG: 第1步: 模型调 tool_search(query="未关闭 工单 查询")
    AG->>DB: search_and_load() 锁 RunSnapshotRow FOR UPDATE<br/>命中 cap_ticket_list (<=5/次, <=24/Run) 记入 loaded
    AG-->>AG: 返回已加载说明 (下一轮才允许调用)
    AG->>AG: 第2步: 模型调 aiwp_business_cap_ticket_list(status="open")
    AG->>DB: run_budget.reserve() 检查单 Run 20 次上限 + invocation() 复核实时 Grant
    AG->>RD: ProtectionController.admit() (连接/用户/工具令牌桶 + 并发租约 + 熔断器)
    AG->>DB: prepare() 实时取/刷新个人 OAuth Bearer 令牌
    AG->>EXT: BusinessTransport(DNS 固定 + CA 校验) GET /tickets?status=open
    EXT-->>AG: 返回工单 JSON 列表 (最多分页 10 页 / 2000 行 / 1 MiB)
    AG->>DB: record_read() 写 ExecutionRow(exec_demo_01) + AuditRow("read_completed")
    AG->>AG: reports.publish() 渲染 HTML 到 outputs/ 并返回前 20 行预览 JSON
    AG-->>U: 流式输出工单摘要（含工单 #1042）与可点击 HTML 报表卡片
```

### 关键步骤与权限/参数核验表

| 阶段 | 代码位置 | 关键核对点 |
| --- | --- | --- |
| **1. 工具发现** | [`business/runtime.py:688-716`](../../../../backend/app/aiwp/business/runtime.py#L688-L716)、[`search.py:38-94`](../../../../backend/app/aiwp/business/search.py#L38-L94) | 模型不直接看到全部业务工具；`tool_search` 在 `RunSnapshotRow FOR UPDATE` 行锁下与冻结版本求交、按中英文读/写意图排序加载，单次最多 5 个、整 Run 最多 24 个；若未完成 OAuth 授权，不占槽位而是直接返回 `business_connection_required` 卡片。 |
| **2. 参数来源与身份** | [`business/service.py:637-725`](../../../../backend/app/aiwp/business/service.py#L637-L725) | `status="open"` 来自模型提取并经 JSON Schema 校验；**“我负责的”身份绝不由模型伪造**，而是由 Gateway 注入小陈本人的个人 OAuth Bearer Token，由工单系统按 OAuth 主体返回其本人负责的工单。 |
| **3. 安全出站与回传** | [`business/transport.py:64-235`](../../../../backend/app/aiwp/business/transport.py#L64-L235)、[`sources.py:315-400`](../../../../backend/app/aiwp/business/sources.py#L315-L400) | 禁 3xx 重定向、封云元数据 IP、剔除 `sensitive_fields` 并脱敏密钥回显；写 `aiwp_business_executions`（存 `snapshot_hash`），同时给前端输出带 `execution_id="exec_demo_01"` 的卡片和 HTML 报表。 |

**异常分支**：若查询途中 Redis 不可达且连接未标 `high_risk_fail_closed`，非生产只读请求降级到进程内限流（比例 `0.25`）；若工单系统连续 5xx 触发熔断器进入 `open`，直接返回 `connection_circuit_open` + `Retry-After` 响应头，避免雪崩。

---

## 案例三：“把刚才那张工单转给小王。”（冻结写入、确认/审批、防重与超时处置）

### 前置条件与多轮上下文

- 紧接案例二，同一线程 `t_demo_biz_01` 的历史状态中已有工单 `#1042`（含当前版本 ETag `"v3"`）。
- 小陈发送第二条消息（Run `r_demo_biz_02`，带真实浏览器 `access_token` Cookie）：`{"role": "user", "content": "把刚才那张工单 #1042 转给小王。"}`

### 端到端时序图

```mermaid
sequenceDiagram
    participant U as 小陈 (发起人)
    participant M as 主管 (可选审批人)
    participant AG as Run r_demo_biz_02<br/>(BusinessTools)
    participant OP as Operations + PostgreSQL
    participant WK as 后台 aiwp-business-writes Worker
    participant EXT as 外部工单系统

    U->>AG: 发送消息 -> tool_search 加载 cap_ticket_assign -> 模型调写工具
    AG->>EXT: [事务外] observe_write_targets() 写前预检 (15s有效, 确认精确命中 1 条)
    AG->>OP: Operations.create(): 校验生产证据 + 计算 effect_digest 防重<br/>+ 加密冻结 payload/source_contract -> 插入 op_demo_01(status=pending_confirmation)
    AG->>U: 发自定义帧 business_operation + LangGraph interrupt(locator) 挂起图
    U->>OP: POST /threads/t_demo_biz_01/operations/op_demo_01/confirm (校验 Cookie session_hash + revision)
    alt 能力配置了 approver_id (条件审批)
        OP-->>U: status=pending_approval
        M->>OP: POST /operations/op_demo_01/approval (decision=approve)
        OP-->>M: 二次 validate_current() 通过 -> status=queued
    else 无需额外审批
        OP-->>U: validate_current() 通过 -> status=queued
    end
    WK->>OP: claim() (SKIP LOCKED -> executing) -> 重跑预检 -> Redis 限流准入
    WK->>OP: [发包前一毫秒] claim_dispatch() 原子写入 upstream_called=None & dispatch_claimed_at
    WK->>EXT: POST /tickets/1042/assign (带 X-Idempotency-Key: op_demo_01, If-Match: "v3")
    alt 分支 A：2xx 同步成功 + 合法 receipt_id_path
        EXT-->>WK: 200 OK {"receipt_id": "rcpt_9981"}
        WK->>OP: finish(status=succeeded, receipt=...)
        WK->>AG: resume_thread_interrupt() (无 Web 会话, 剥离写工具!) 恢复原 Checkpoint
        AG-->>U: 回复“工单 #1042 已成功转派给小王，回执号 rcpt_9981”
    else 分支 B：外部 12s 超时 / 502 / 断连
        EXT--xWK: ReadTimeout
        WK->>OP: finish(status=outcome_unknown, upstream_called=True) 【绝不自动重试!】
        WK->>AG: 恢复对话返回 do_not_retry=True，提示“请求已发出但结果不明，请核对”
    end
```

### 关键数据快照（`aiwp_business_operations` 示意）

```json
{
  "id": "op_demo_01",
  "tenant_id": "default",
  "actor_id": "u_demo_chen",
  "capability_id": "cap_ticket_assign",
  "capability_version": "ver_assign_02",
  "thread_id": "t_demo_biz_01",
  "run_id": "r_demo_biz_02",
  "effect_digest": "sha256_of_conn_op_and_ticket_1042_assignee_wang",
  "status": "outcome_unknown",
  "reason_code": "source_outcome_unknown",
  "upstream_called": true,
  "resolution_status": null,
  "preview": {"ticket_id": "1042", "assignee": "u_demo_wang", "if_match": "\"v3\""}
}
```

### 三个必答核心问题（源码验证结论）

1. **用户拒绝 / 审批驳回怎么办？**
   - 小陈点取消（`POST .../cancel`）→ `status="canceled"`；主管驳回（`POST .../approval`, `decision="reject"`, `reason="需先补充客户截图"`）→ `status="rejected"`。后台 Worker 恢复对话时，会把已记录的驳回理由返回给模型，明确告知用户操作已终止，**零外部调用发生**。
2. **重复请求怎么拦住？**
   - 同一语义指纹 `effect_digest`（刻意排除 `If-Match` 和 `Idempotency-Key` 以防换头绕过）受 PostgreSQL 部分唯一索引 `uq_aiwp_business_op_active_effect` 保护：只要存在未核销的 `outcome_unknown`、在途写操作、或冷却窗（默认 300s）内刚成功的同语义操作，新提案直接被拒并返回 `409 duplicate_write_*` + 冲突卡片。
3. **外部超时时，系统能否自动确认写入结果？**
   - **发送阶段绝不盲目猜测或重发**，直接置 `status="outcome_unknown"` 并锁定同语义防重。
   - **如何确认**：① 若能力配置了经过验证的只读回查（`ProductionWriteEvidence.read_back=True` + `lookup_path`），管理员或操作人可调 `POST /operations/op_demo_01/reconcile`，系统用冻结 `source_contract` 和原用户凭据做只读查回；查到源端回执即把 `resolution_status` 置为 `"resolved_applied"` 并释放防重锁；② 若源系统无法自动回查，负责该系统的管理员核实源系统后调用 `POST /operations/op_demo_01/resolve-unknown` 做在线人工核销（`resolved_applied` 或 `resolved_not_applied`），原始 `outcome_unknown` 保留作永久审计证据。

---

## 案例四：“每周一汇总上周工单。”（业务日报定时调度）

### 完整链路说明（核对自 [`business/scheduling.py`](../../../../backend/app/aiwp/business/scheduling.py) 与 [`app/scheduler/service.py`](../../../../backend/app/scheduler/service.py)）

- **核心架构差异**：V2 Data Agent 绑定受交互 Session 限制，但业务中心的定时汇总走**受信任服务端固定只读报告图（无 LLM、无浏览器会话）**，彻底解决“无人值守不能冒充浏览器 Cookie，也不能持久化 `AgentRuns` 句柄”的安全难题。
- **配置与执行步骤**：
  1. **模板与订阅**：业务管理员在 `/api/aiwp/v1/business/report-templates` 创建基于只读能力 `cap_ticket_list` 的日报/周报模板（配 `window_start_field`/`window_end_field` 与授权角色/用户）；员工通过 `POST /api/aiwp/v1/business/report-tasks` 订阅，事务内**用同一 `task_id`（如 `rtask_demo_mon`）同步写入 `aiwp_business_report_tasks` 与宿主 `scheduled_tasks(task_kind="business_report")`**（宿主普通定时任务列表会过滤隐藏此类任务）。
  2. **到期排队与确定性抖动**：每周一 09:00 宿主 `ScheduledTaskService` 扫描到期并创建持久 `queued` occurrence（如 `occ_demo_20261214`）；调用 `occurrence_not_before` 计算确定性延迟（`0..180s` 抖动防整点洪峰，**不改变 `scheduled_for` 业务统计窗口，也不占用并发槽**）。
  3. **触发身份与执行**：`ScheduledTaskService` 领取租约置 `launching`，以内部受信任身份（`auth_source == AUTH_SOURCE_INTERNAL` + 任务属主 `user_id="u_demo_chen"`）进入 `launch_scheduled_thread_run()`；Gateway 识别 `task_kind="business_report"`，解析出 `BusinessReports.factory()` 构造的 **单节点确定性 `StateGraph`（`START -> business_report -> END`）**。
  4. **6 点实时复鉴权与投递**：在工厂创建、图入口、`invocation()`、OAuth 刷新前后、`record_read()`、`reports.publish()` 与 `deliver()` 六处实时复查账号、模板、任务与版本有效性；计算出固定窗口参数，查取工单、渲染脱敏 HTML 落盘到线程 `outputs/business-report-...html`，写 `aiwp_business_report_deliveries(id="occ_demo_20261214", result="succeeded", notice_unread=True)`；若启用了企业微信通道连接，宿主 `NotificationDeliveryWorker` 还会自动推送本地化摘要通知。
  5. **失败与模板变更处理**：若员工的个人 OAuth 令牌过期或管理员停用/换绑了模板，写 `ReportDeliveryRow(result="failed", reason_code="authorization_required")` 并标记本次 occurrence 失败（不默默跳过，支持员工重新授权后在界面点 `POST /report-tasks/{id}/trigger` 手动立即试跑，返回 `occurrence_id` 独立追踪）。

**本地离线验证参考**：`cd backend && PYTHONPATH=. uv run pytest tests/test_aiwp_business_contract.py tests/test_aiwp_business_write_guard.py -q`（PG 隔离环境可跑 `test_aiwp_business_postgres.py` 与 `test_aiwp_business_write_dedup_postgres.py`）。
