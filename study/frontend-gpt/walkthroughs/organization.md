# 发起组织任务，再处理一道人工决定

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

负责人从 /org/tasks 发起一次“复核采购材料”。假设已存在可调用的发布团队，当前用户可见该单元，实际任务 ID、版本和名称均为教学别名。

```mermaid
sequenceDiagram
 participant U as 负责人
 participant F as 发起对话框
 participant G as Gateway
 participant D as 任务工作台
 U->>F: 选择团队和目标
 F->>G: preflight
 G-->>F: eligible 和目标版本
 F->>G: 创建任务
 G-->>F: task_id
 D->>G: 取详情和事件增量
 G-->>D: 最新修订和待办
 U->>D: 作出阶段决定
 D->>G: 提交当前动作
 D->>G: 重新取详情
```

这里每轮 HTTP 都在观察或推动组织任务，消息流没有代替任务 API。

|观察点|要验证的快照|
|---|---|
|[`预检`](../../../../frontend/src/components/org/launch-task-dialog.tsx#L284)|task_mode=team、team_id=team-demo，服务端返回目标版本 v3。对话框已换团队时旧结果不能允许提交|
|[`创建`](../../../../frontend/src/components/org/launch-task-dialog.tsx#L395)|title、goal_prompt、expected_target_version_id、attachment_ids、client_request_id。[`org/api.ts · TaskCreateInput`](../../../../frontend/src/core/org/api.ts#L227) 定义正文，[`tasks.py · create`](../../../../backend/app/aiwp/organization/tasks.py#L19) 比较重放和版本|
|[`tasks-workspace.tsx · TasksWorkspace`](../../../../frontend/src/components/org/tasks-workspace.tsx#L36)|选择 org-task-1，查看 detail 或 kanban。示意详情 revision=8|
|[`org/hooks.ts · useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592)|第一次请求得到 task_revision=9 即可刷新旧详情。下一页从 after_seq 继续。若任务已不可见，清空旧时间线并重查列表|
|[`task-decision-card.tsx`](../../../../frontend/src/components/org/task-decision-card.tsx)|区分 clarification、阶段决定、最终验收和业务确认。以阶段为例，[`org/hooks.ts · useSubmitGateDecision`](../../../../frontend/src/core/org/hooks.ts#L861) → `POST /api/aiwp/v1/org/tasks/{task_id}/gates/{stage_key}/decision`|
|[`task-artifact-viewer.tsx`](../../../../frontend/src/components/org/task-artifact-viewer.tsx)|先拿允许的工件引用，点击文本预览再取内容。重做或撤权后需要按当前任务重新核对版本与可见性|

若只看到一条成员消息 success，不应据此把组织任务画成 completed。验收还需核对任务和 action。对照 [`polling-fence.dom.test.tsx`](../../../../frontend/tests/unit/core/org/polling-fence.dom.test.tsx)、[`task-detail-desk.dom.test.tsx`](../../../../frontend/tests/unit/components/org/task-detail-desk.dom.test.tsx)、[`kanban-and-drawer.dom.test.tsx`](../../../../frontend/tests/unit/components/org/kanban-and-drawer.dom.test.tsx) 与 [`business-confirm-card.dom.test.tsx`](../../../../frontend/tests/unit/components/org/business-confirm-card.dom.test.tsx)。
