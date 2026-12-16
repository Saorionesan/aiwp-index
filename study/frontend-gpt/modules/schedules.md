# 计划任务、运行历史和会话卡片

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户创建周报后翻到上一页，发现旧记录没有持续刷新。这条行为可从页面、表单、运行历史和可见性四处解释。

## 从表单到持久定义

1. [`计划页面`](../../../../frontend/src/app/workspace/scheduled-tasks/page.tsx#L118) 读取 useScheduledTasksFeature。!feature.running 时阻止创建。[`actions.ts · availableActions`](../../../../frontend/src/core/scheduled-tasks/actions.ts#L59) 按任务状态计算可用动作，复制也会新建。选中项和筛选列表需要区分。
2. [`task-form-dialog.tsx · initialFormState`](../../../../frontend/src/components/workspace/scheduled-tasks/task-form-dialog.tsx#L124) 处理新建、复制与编辑。validateForm 核对输入，createPayload 与 updatePayload 生成不同正文。时间控件见 [`scheduled-task-schedule-input.tsx`](../../../../frontend/src/components/workspace/scheduled-task-schedule-input.tsx) 与 [`cron.ts`](../../../../frontend/src/core/scheduled-tasks/cron.ts)。`POST /api/scheduled-tasks/preview-cron` 仅作预览。
3. [`scheduled-tasks/hooks.ts · useCreateScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L227) → [`scheduled-tasks/api.ts · createScheduledTask`](../../../../frontend/src/core/scheduled-tasks/api.ts#L110) → [`scheduled_tasks.py · create_scheduled_task`](../../../../backend/app/gateway/routers/scheduled_tasks.py#L218)。成功后失效相关缓存，观察 task.id、上下文模式和 next_run_at。调度关闭时即使表单已打开，后端仍可拒绝。
4. 暂停、恢复、立即运行、删除各自有 Hook。启动中或正在运行时修改可能冲突，续期和限制看 [`renew-limits-dialog.tsx`](../../../../frontend/src/components/workspace/scheduled-tasks/renew-limits-dialog.tsx)、[`scheduled-tasks/errors.ts`](../../../../frontend/src/core/scheduled-tasks/errors.ts)。不要把设置为暂停解释为底层 Run 已取消。

## 记录和通知

[`task-detail-drawer.tsx`](../../../../frontend/src/components/workspace/scheduled-tasks/task-detail-drawer.tsx) 和 [`task-detail.tsx`](../../../../frontend/src/components/workspace/scheduled-tasks/task-detail.tsx) 展开运行明细。[`run-history.ts · runPageQuery`](../../../../frontend/src/core/scheduled-tasks/run-history.ts#L32) 用 `["scheduled-tasks","runs",taskId,page]`，每页显示 50 条，请求 51 条，最后一条判断还有没有更早的记录。仅 page=0 开启自动刷新，活动时 3 秒，空闲时 15 秒，详见 [`polling.ts`](../../../../frontend/src/core/scheduled-tasks/polling.ts)。旧页不因最新状态变化而不断移动。

[`tool-result.ts`](../../../../frontend/src/core/scheduled-tasks/tool-result.ts) 负责聊天工具结果，[`scheduled-tasks/hooks.ts · useScheduleToolResultRefresh`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L154) 使列表重取。[`scheduled-task-card.tsx`](../../../../frontend/src/components/workspace/messages/scheduled-task-card.tsx) 展示定义，[`events.ts`](../../../../frontend/src/core/scheduled-tasks/events.ts) 和 [`scheduled-task-event-line.tsx`](../../../../frontend/src/components/workspace/messages/scheduled-task-event-line.tsx) 展示后续事件。单次运行成功、计划仍启用、渠道成功投递需要各自确认。固定业务模板另看 [`report-tasks-section.tsx`](../../../../frontend/src/components/workspace/business-center/report-tasks-section.tsx)。

调试记录 task_id、发生记录、thread_id 和 run_id，分别检查 [`actions.test.ts`](../../../../frontend/tests/unit/core/scheduled-tasks/actions.test.ts)、[`cron.test.ts`](../../../../frontend/tests/unit/core/scheduled-tasks/cron.test.ts)、[`run-history.dom.test.tsx`](../../../../frontend/tests/unit/core/scheduled-tasks/run-history.dom.test.tsx)、[`events-hook.dom.test.tsx`](../../../../frontend/tests/unit/core/scheduled-tasks/events-hook.dom.test.tsx)。跟读 [每周一汇总](../walkthroughs/schedule.md)。

**要点**　列表管理定义，抽屉查每次发生，聊天卡提供上下文。

**自测**　为什么 Network 中 limit=51 而表格只有 50 行？多取的一行用来判断是否还有下一页。
