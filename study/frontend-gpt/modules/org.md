# 智能组织、任务看板和人工决定

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

负责人发起一项流程，随后在两个标签页里同时打开详情。一个页面显示成员已完成，另一个仍有待办。先判断任务、指派和时间线是否来自相同修订。

## 从配置到发起

[`org/layout.tsx · OrgLayout`](../../../../frontend/src/app/org/layout.tsx#L17) 在独立页面外壳下使用 OrgCacheBoundary、OrgWorkspaceProvider 和 [`org-shell.tsx`](../../../../frontend/src/components/org/org-shell.tsx)。[`org/page.tsx`](../../../../frontend/src/app/org/page.tsx) 重定向到 /org/tasks。组织单元管理入口位于 [`org-units/page.tsx`](../../../../frontend/src/app/workspace/admin/org-units/page.tsx)，岗位、团队和洞察分别是 /org/roles、/org/teams 和 /org/insights。先看 [`contract.ts`](../../../../frontend/src/core/org/contract.ts) 中 ORG_API_ROOT、状态和角色定义。平台的 system_role 与组织中的岗位 ID 不可互换。

- [`roles-view.tsx`](../../../../frontend/src/components/org/roles-view.tsx) 管岗位，[`import-agent-role-dialog.tsx`](../../../../frontend/src/components/org/import-agent-role-dialog.tsx) 处理从 Agent 导入。模型、知识库、数据库范围及业务工具各有选择器。[`teams-view.tsx`](../../../../frontend/src/components/org/teams-view.tsx) 把岗位放入团队和流程。草稿状态和当前可执行发布版本分开显示。
- [`org-grant-subject-picker.tsx`](../../../../frontend/src/components/org/org-grant-subject-picker.tsx) 与 [`grant-subjects.ts`](../../../../frontend/src/core/org/grant-subjects.ts) 选择用户、单元、角色等，提交稳定 ID。授权范围仍由服务端决定。[`org/api.ts · orgFetchRaw`](../../../../frontend/src/core/org/api.ts#L105) 验证 viewerId，设置 X-Expected-User-Id 和 no-store，再交领域 Schema 解析响应。
- [`发起预检`](../../../../frontend/src/components/org/launch-task-dialog.tsx#L284) 获取 meta、已发布团队或角色，调用 [`org/hooks.ts · useTaskPreflight`](../../../../frontend/src/core/org/hooks.ts#L561)。标题为空、预检还没对齐当前选择或 eligible 为假时不会继续。[`提交点`](../../../../frontend/src/components/org/launch-task-dialog.tsx#L395) → [`org/hooks.ts · useCreateOrgTask`](../../../../frontend/src/core/org/hooks.ts#L814) → [`org/api.ts · orgApi`](../../../../frontend/src/core/org/api.ts#L325) 的 `POST /api/aiwp/v1/org/tasks`。对照后端 [`tasks.py · create`](../../../../backend/app/aiwp/organization/tasks.py#L19) 检查目标版本和幂等键。

## 界面怎样跟踪后台任务

1. [`tasks-workspace.tsx · TasksWorkspace`](../../../../frontend/src/components/org/tasks-workspace.tsx#L36) 在显式 initialTaskId 存在时优先使用它。否则从当前单元内优先选 needs_my_action 项，再找候选。看板与详情分别控制列表轮询和当前任务，[`task-kanban-drawer.tsx`](../../../../frontend/src/components/org/task-kanban-drawer.tsx) 也可能成为详情的持有者。
2. [`org/hooks.ts · useOrgTask`](../../../../frontend/src/core/org/hooks.ts#L548) 获取详情，[`org/hooks.ts · useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592) 使用 `GET /tasks/{task_id}/events?after_seq=…` 拉取增量。这里的根前缀是 /api/aiwp/v1/org。观察 lastSeqRef、lastRevisionRef、inFlightRef、page.task_revision 和缓存详情 revision。
3. 第一份事件响应也会与缓存详情比较。如果事件版本更高、轮询观察到新版本或已有游标后出现新事件，就触发 refreshTask。任务不可见的分支清空时间线并复核任务，不能继续用旧数据绘制。切任务或用户后请求清理会 abort，持续轮询还受页面可见性与活跃状态影响。
4. [`task-detail-desk.tsx`](../../../../frontend/src/components/org/task-detail-desk.tsx)、[`task-decision-card.tsx`](../../../../frontend/src/components/org/task-decision-card.tsx) 和 [`task-clarification-reply.tsx`](../../../../frontend/src/components/org/task-clarification-reply.tsx) 分别汇总详情、处理人工动作与澄清。[`org/hooks.ts · useConfirmBusinessOperation`](../../../../frontend/src/core/org/hooks.ts#L1001) 走组织任务内的 operations 路径，和普通聊天的线程确认有不同绑定。[`rework-dialog.tsx`](../../../../frontend/src/components/org/rework-dialog.tsx) 的返工目标是具体指派，不能把整个任务简单重发一遍。

## 工件、复盘和学习

[`task-artifact-viewer.tsx`](../../../../frontend/src/components/org/task-artifact-viewer.tsx) 按所选工件调用 [`受限文本预览`](../../../../frontend/src/core/org/api.ts#L757)，详情中的 metadata 不代表文件已下载。[`insights-view.tsx`](../../../../frontend/src/components/org/insights-view.tsx) 读取评分与运行指标。[`extract-proposal-dialog.tsx`](../../../../frontend/src/components/org/extract-proposal-dialog.tsx)、[`learning-proposals-panel.tsx`](../../../../frontend/src/components/org/learning-proposals-panel.tsx) 和 [`org-skills-panel.tsx`](../../../../frontend/src/components/org/org-skills-panel.tsx) 跟踪从学习提案到技能版本的操作。查核当前提案及审核动作，不能由任务已完成直接推断技能已发布。

测试 [`polling-fence.dom.test.tsx`](../../../../frontend/tests/unit/core/org/polling-fence.dom.test.tsx)、[`launch-task-dialog.dom.test.tsx`](../../../../frontend/tests/unit/components/org/launch-task-dialog.dom.test.tsx)、[`business-confirm-card.dom.test.tsx`](../../../../frontend/tests/unit/components/org/business-confirm-card.dom.test.tsx)、[`teams-wizard.dom.test.tsx`](../../../../frontend/tests/unit/components/org/teams-wizard.dom.test.tsx) 和 [`learning-proposals.dom.test.tsx`](../../../../frontend/tests/unit/components/org/learning-proposals.dom.test.tsx)。逐步演练见 [组织任务](../walkthroughs/organization.md)。

**要点**　任务详情是真正的业务投影，事件流帮助判断何时需要更新它。

**自测**　首次 events 请求没有旧游标，能发现详情过期吗？能，代码还直接比较已缓存的详情版本。
