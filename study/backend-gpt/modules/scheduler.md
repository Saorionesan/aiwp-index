# 从计划定义到一次投递

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户设了每周一的任务，看到“已启用”，却没有收到结果。分别查询任务定义、这周的发生记录、实际 Run 和通知投递。

## 建立计划

`POST /api/scheduled-tasks` → [`scheduled_tasks.py · create_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L218) → [`scheduled_task_validation.py · validate_scheduled_task_create`](../../../../backend/app/gateway/scheduled_task_validation.py#L173)。核对用户、assistant、时区、cron 或间隔或一次执行、结束条件与上下文。fresh_thread_per_run 每次新建，reuse_thread 需要 thread_id 和访问权。带目标的计划要求新线程。调度器未运行时有效请求也会得到 409 scheduler_not_running。通过后生成 task- 开头的 ID，交 [`sql.py · create`](../../../../backend/packages/harness/deerflow/persistence/scheduled_tasks/sql.py#L141) 保存。

[`app.py · lifespan`](../../../../backend/app/gateway/app.py#L569) 按仓储和 scheduler.enabled 决定是否启动轮询。scheduler.tool_enabled 单独决定聊天工具，[`scheduled_tasks.py · schedule_task`](../../../../backend/packages/harness/deerflow/tools/scheduled_tasks.py#L35) 需要本轮 capability。[`scheduled_tasks.py · stop_scheduled_task`](../../../../backend/packages/harness/deerflow/tools/scheduled_tasks.py#L166) 只能在允许的上下文操作运行自己的计划。单次达成目标不能自行终止整份重复计划。

## 一次触发的真实顺序

1. 轮询 [`service.py · run_once`](../../../../backend/app/scheduler/service.py#L406) 或手动 [`scheduled_tasks.py · trigger_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L386) 进入 [`service.py · dispatch_task`](../../../../backend/app/scheduler/service.py#L479)，检查已有活动记录，必要时创建 scheduled_task_runs 的 queued 行。看 [`活动唯一索引`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/model.py)，配置变更或并发触发要读已有行的状态。
2. [`service.py · _drain_queue`](../../../../backend/app/scheduler/service.py#L928) → [`service.py · _launch_queued_occurrence`](../../../../backend/app/scheduler/service.py#L613) → [`sql.py · claim_queued_run`](../../../../backend/packages/harness/deerflow/persistence/scheduled_task_runs/sql.py#L561)，受全局与用户并发、同线程顺序和租约约束。只有拿到 launching 后才可以发起。忙线程重新排队，等待受 queue_timeout_seconds 约束。暂停、删除可取消仍在排队的记录，已经 launching 或 running 时可能返回 task_running。
3. [`services.py · launch_scheduled_thread_run`](../../../../backend/app/gateway/services.py#L2660) 使用可信内部上下文保留 owner、schedule 来源与 non_interactive。消息 ID 和 `scheduled-task:{scheduled_task_run_id}` 幂等键对同一发生记录稳定，重试要先查旧 Run。普通计划进入 [`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914)，特定 kind 则查扩展服务工厂。
4. [`service.py · _record_launched_run`](../../../../backend/app/scheduler/service.py#L854) 绑定 run_id。[`service.py · handle_run_completion`](../../../../backend/app/scheduler/service.py#L965) 与 [`service.py · _reconcile_active_state`](../../../../backend/app/scheduler/service.py#L1046) 分别处理完成和恢复。[`model.py · ScheduledTaskRunStatus`](../../../../backend/packages/harness/deerflow/persistence/scheduled_tasks/model.py#L56) 区分 queued、launching、running、success、unmet、failed、skipped、interrupted。历史枚举里的 skipped 不能解释为忙时默认跳过。
5. [`service.py · _on_finalization`](../../../../backend/app/scheduler/service.py#L286) 处理会话事件和符合条件的通知。[`notification_delivery.py · _deliver`](../../../../backend/app/scheduler/notification_delivery.py#L240) 发送前查 owner 与连接，投递状态另存 [`通知仓储`](../../../../backend/packages/harness/deerflow/persistence/notification_deliveries)。`GET /api/scheduled-tasks/{task_id}/runs` 读发生记录，不能单凭它证明外部收到。

## 固定业务报表的分歧点

[`scheduling.py · create_task`](../../../../backend/app/aiwp/business/scheduling.py#L640) 通过 next_daily 把 local_time 与 timezone 转成计划，绑定模板。`business_report` 对应 [`scheduling.py · factory`](../../../../backend/app/aiwp/business/scheduling.py#L853) 构造的专用图，按 occurrence_id 计算稳定执行标识，重新验证资源，直接调用 BusinessService.read、publish 和 deliver。[`scheduling.py · occurrence_view`](../../../../backend/app/aiwp/business/scheduling.py#L761) 还要看 delivery 结果，宿主成功但无交付记录仍可显示失败。

普通后台来源在 [`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) 不具备 session 或可信组织指派时拿不到普通聊天业务能力。不能直接用一段 cron 提示词替代业务报表工厂。具体边界见 [周一汇总](../walkthroughs/schedule.md)。

回归入口为 [`test_scheduled_task_router.py`](../../../../backend/tests/test_scheduled_task_router.py)、[`test_scheduled_task_queue.py`](../../../../backend/tests/test_scheduled_task_queue.py)、[`test_scheduled_task_dispatch_race.py`](../../../../backend/tests/test_scheduled_task_dispatch_race.py)、[`test_scheduler_completion_consistency.py`](../../../../backend/tests/test_scheduler_completion_consistency.py)、[`test_notification_delivery_worker.py`](../../../../backend/tests/test_notification_delivery_worker.py)。

**要点**　任务 ID 管长期定义，发生 ID 管某一轮，run_id 管实际执行。

**自测**　任务 enabled 就会自动向任何 IM 发送吗？要有目标连接、投递条件和成功的发送记录。

本章接口可按处理器查阅 [scheduled_tasks](../appendices/http.md#gateway-routers-scheduled-tasks)。
