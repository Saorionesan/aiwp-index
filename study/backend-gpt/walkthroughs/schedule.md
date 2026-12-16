# 每周一汇总上周工单，查到哪一步能成立

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

要求拆成每周一触发、以上周为窗口、读取授权工单、生成并投递四件事。代码支持通用 cron 和固定业务报表两条链。这里没有证据表明把两条链拼成任意每周工单报表就能执行成功。

## 路径一，核对触发

假设 scheduler.enabled、相应权限、仓储和调度进程都可用。以下是 `POST /api/scheduled-tasks` 的虚构请求，用于阅读 [`scheduled_tasks.py · ScheduledTaskCreateRequest`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L112)，未创建真实任务。

```json
{
  "title":"上周工单汇总",
  "prompt":"汇总上周工单并注明数据来源，缺少权限时说明原因。",
  "schedule_type":"cron",
  "schedule_spec":{"cron":"0 9 * * 1"},
  "timezone":"Asia/Shanghai",
  "context_mode":"fresh_thread_per_run"
}
```

```mermaid
sequenceDiagram
  participant T as 调度器
  participant R as 发生记录
  participant G as Gateway
  participant A as 普通 Agent
  T->>R: 到期写 queued
  T->>R: 认领 launching
  T->>G: owner 和 occurrence_id
  G->>A: 内部非交互 Run
  A-->>G: 运行结果
  G-->>R: 记录完成与通知条件
```

箭头只保证可跟到运行路径。普通内部调用不自动继承登录会话。以 2026 年 12 月 14 日周一 09:00 为示意，上周自然周取上海时间 12 月 7 日零点至 12 月 14 日零点，左闭右开。这是案例口径，cron 只定义触发时刻。

|观察点|检查结果|
|---|---|
|[`scheduled_tasks.py · preview_cron_schedule`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L196) 和 [`scheduled_task_validation.py · validate_scheduled_task_create`](../../../../backend/app/gateway/scheduled_task_validation.py#L173)|核对时区、下一次触发、owner=u-demo 和模型。用新线程时不会自动携带 th-demo 的上一轮内容|
|[`service.py · dispatch_task`](../../../../backend/app/scheduler/service.py#L479) → [`sql.py · claim_queued_run`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/sql.py#L561)|task-weekly 对应 occ-1，可能先 queued，拿到租约才 launching，关联的新线程记作 th-weekly|
|[`services.py · launch_scheduled_thread_run`](../../../../backend/app/gateway/services.py#L2660)|可信内部请求、non_interactive、稳定发生键，假设返回 run-7|
|[`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194)|非 session 且无可信组织意图时返回 None。这里不能假设有普通业务工具。即使 Run 产出文字，也要查 execution_id 和实际数据来源|
|[`service.py · handle_run_completion`](../../../../backend/app/scheduler/service.py#L965) → [`notification_delivery.py · _deliver`](../../../../backend/app/scheduler/notification_delivery.py#L240)|确认状态、目标连接、投递结果。线程冲突查重新排队，发送失败与读取失败分开处理|

## 路径二，核对已接通的固定报表

前提为已发布且允许绑定的读版本、有效模板、授权及可用凭据。`POST /api/aiwp/v1/business/report-tasks` 的 [`schemas.py · ReportTaskCreate`](../../../../backend/app/aiwp/business/schemas.py#L689) 使用 template_id、local_time、timezone、client_request_id。[`scheduling.py · next_daily`](../../../../backend/app/aiwp/business/scheduling.py#L57) 处理每日时间，未找到该请求接受 weekly cron 的证据。

```mermaid
sequenceDiagram
  participant S as 通用计划服务
  participant F as BusinessReports
  participant B as BusinessService
  participant W as 所有者工作区
  S->>F: business_report 发生记录
  F->>F: plan 与 report_inputs
  F->>B: read 指定能力版本
  B-->>F: execution_id 与结果
  F->>W: publish
  F->>F: deliver 写交付记录
```

该图描述专用执行图，省略普通调度认领。依次停在 [`scheduling.py · create_task`](../../../../backend/app/aiwp/business/scheduling.py#L640) 核对模板版本，[`scheduling.py · factory`](../../../../backend/app/aiwp/business/scheduling.py#L853) 核对派发 kind 和 occurrence，[`scheduling.py · report_inputs`](../../../../backend/app/aiwp/business/scheduling.py#L66) 核对时间参数，[`scheduling.py · deliver`](../../../../backend/app/aiwp/business/scheduling.py#L842) 核对结果引用。举例 daily-task 的 occ-2 生成 exec-daily，需有工作区文件与 delivery 两份证据。失败时查 [`scheduling.py · occurrence_view`](../../../../backend/app/aiwp/business/scheduling.py#L761) 及模板是否已被变更、停用或撤权。

验证用例为 [`test_scheduled_task_queue.py`](../../../../backend/tests/test_scheduled_task_queue.py)、[`test_scheduler_admission_metadata.py`](../../../../backend/tests/test_scheduler_admission_metadata.py)、[`test_aiwp_business_postgres.py · test_report_graph_publishes_one_occurrence_to_owner_workspace`](../../../../backend/tests/test_aiwp_business_postgres.py#L1266) 与 [`test_aiwp_business_postgres.py · test_report_template_changes_suspend_jobs_and_fence_late_scheduler_updates`](../../../../backend/tests/test_aiwp_business_postgres.py#L3362)。本案例没有部署调度器、访问工单系统或发出通知。
