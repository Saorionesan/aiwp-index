# 每周一汇总上周工单

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

希望每周一 09:00 自动执行。前提为 u-demo 有创建权限、调度器可用、模型允许后台执行。本例区分能否保存周计划、触发后能否使用源数据、是否真的投递到渠道，不创建真实定时任务。

```mermaid
sequenceDiagram
 participant F as 表单
 participant P as 计划页面
 participant G as Gateway
 participant S as 调度器
 participant H as 历史抽屉
 F->>G: 预览触发时间
 F->>P: 校验后的计划定义
 P->>G: POST scheduled-tasks
 G-->>P: 任务 ID 和下次执行
 S->>G: 到期后按 owner 创建运行
 H->>G: 读取本次发生记录
 G-->>H: 运行状态和对话引用
```

页面关闭后，真正负责触发的是服务端。抽屉仅观察发生记录，不驱动调度。

## 简化请求

```json
{
  "title":"上周工单汇总",
  "prompt":"汇总上周的工单，注明来源和数据缺口。",
  "schedule_type":"cron",
  "schedule_spec":{"cron":"0 9 * * 1"},
  "timezone":"Asia/Shanghai",
  "context_mode":"fresh_thread_per_run"
}
```

|步骤|前端与服务端证据|
|---|---|
|1|[`cron.ts · serializeCron`](../../../../frontend/src/core/scheduled-tasks/cron.ts#L211) 以 weekly、mon、09:00 生成五段表达式，[`scheduled-tasks/api.ts · previewCronSchedule`](../../../../frontend/src/core/scheduled-tasks/api.ts#L222) 校验预期时区与时间。Cron 决定触发时间，上周自然周的查询口径仍要明确|
|2|[`task-form-dialog.tsx · createPayload`](../../../../frontend/src/components/workspace/scheduled-tasks/task-form-dialog.tsx#L258) → [`scheduled-tasks/hooks.ts · useCreateScheduledTask`](../../../../frontend/src/core/scheduled-tasks/hooks.ts#L227)，成功后读取任务 task-weekly。若出现 scheduler_not_running，保留配置并核对服务端开关|
|3|[`调度入口`](../../../../backend/app/scheduler/service.py#L479) 查活动记录，出现 occ-1 时可能先 queued，再 launching、running。[`services.py · launch_scheduled_thread_run`](../../../../backend/app/gateway/services.py#L2660) 设置真实 owner、内部来源和非交互条件，假设对应 run-7|
|4|[`run-history.ts · useScheduledTaskRunHistory`](../../../../frontend/src/core/scheduled-tasks/run-history.ts#L65) 切到最新页观察，记录任务 ID 和发生 ID。用户点开运行关联会话，还要核对该 Run 的输入和结果|
|5|如果提示词要求普通聊天业务工具，[`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) 对没有 session 或可信组织意图的普通内部调用会返回 None。核对本次实际使用的资源，不能据此承诺已查到企业工单|
|6|投递另看 [`通知执行`](../../../../backend/app/scheduler/notification_delivery.py#L240) 和当前渠道连接。客户端通知、运行结束与 IM 送达各有不同证据|

## 能直接追到业务读取的相邻实现

[`report-tasks-section.tsx`](../../../../frontend/src/components/workspace/business-center/report-tasks-section.tsx) 和 [`business-center/hooks.ts · useCreateReportTask`](../../../../frontend/src/core/business-center/hooks.ts#L1444) 走报告资源，[`scheduling.py · create_task`](../../../../backend/app/aiwp/business/scheduling.py#L640) 使用 local_time、timezone 和固定模板生成每日计划。[`scheduling.py · factory`](../../../../backend/app/aiwp/business/scheduling.py#L853) 以专门的业务图执行读取和交付。这里能证明存在按模板的日报路径。当前未确认有一个可把任意每周 cron 直接绑定到该专用图的同等表单。

验证 [`cron.test.ts`](../../../../frontend/tests/unit/core/scheduled-tasks/cron.test.ts)、[`run-history.dom.test.tsx`](../../../../frontend/tests/unit/core/scheduled-tasks/run-history.dom.test.tsx)、[`report-tasks-section.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/business-center/report-tasks-section.dom.test.tsx) 与 [`scheduled-tasks-dst.spec.ts`](../../../../frontend/tests/e2e/scheduled-tasks-dst.spec.ts)。时区、排队与外部来源应分别核对。
