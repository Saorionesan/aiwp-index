# 子任务时间线、批量条目和远端长任务

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

聊天里出现一个折叠的“执行中”，右上角同时有后台任务。先比较标识和来源，同名状态不一定描述同一件事。

## 普通子任务怎样进入消息组

1. [`chat-providers.tsx · ChatProviders`](../../../../frontend/src/components/workspace/chats/chat-providers.tsx#L8) 创建 [`tasks/context.tsx · SubtasksProvider`](../../../../frontend/src/core/tasks/context.tsx#L30)。[`流中分派`](../../../../frontend/src/core/threads/hooks.ts#L2430) 将自定义事件交 [`lifecycle.ts · taskEventToSubtaskUpdate`](../../../../frontend/src/core/tasks/lifecycle.ts#L19)。观察 task_id 和消息索引。
2. task_running 还会更新 latestMessage，并经 [`steps.ts · messageToStep`](../../../../frontend/src/core/tasks/steps.ts#L58) 追加步骤。标题提示和展开后的时间线用途不同。[`subtask-update.ts`](../../../../frontend/src/core/tasks/subtask-update.ts) 处理合并，[`subtask-result.ts`](../../../../frontend/src/core/tasks/subtask-result.ts) 解释最终结果。
3. 历史回放可能没有实时事件。[`subtask-render.ts · collectRenderedSubtasks`](../../../../frontend/src/core/tasks/subtask-render.ts#L47) 从消息中恢复数据，[`message-list.tsx`](../../../../frontend/src/components/workspace/messages/message-list.tsx) 在渲染后再同步到任务上下文。[`subtask-card.tsx`](../../../../frontend/src/components/workspace/messages/subtask-card.tsx) 使用合并后的视图。渲染时不要直接反写 Context，否则容易形成反复更新。
4. 展开旧子任务时还可经 [`tasks/api.ts · fetchSubtaskSteps`](../../../../frontend/src/core/tasks/api.ts#L24) 请求 `GET /api/threads/{threadId}/runs/{runId}/events`，按 subagent.step、task_id 和 after_seq 分页，交 eventsToSteps。默认每页 500，循环有 100 页的保护上限。
5. 卡片 task_id 可对应父工具调用编号，服务端用于内部调度的 execution_id 另行生成。查前端时先核对 tool_call_id 和消息所属 Run，避免拿一条跨轮同名记录当本轮结果。

## 两种线程级后台资源

|入口|请求与 UI 状态|失败分支|
|---|---|---|
|[`thread-background-tasks.tsx`](../../../../frontend/src/components/workspace/thread-background-tasks.tsx)|useMcpTasksEnabled 判定能力，[`background-tasks/hooks.ts · useBackgroundTasks`](../../../../frontend/src/core/background-tasks/hooks.ts#L22) 调 [`background-tasks/api.ts · fetchBackgroundTasks`](../../../../frontend/src/core/background-tasks/api.ts#L11)，`GET /api/threads/{id}/mcp-tasks`。展开再取详情|取消由 cancelBackgroundTask POST 给服务端，轮询报错不能等同于远端执行失败|
|[`thread-subagent-batches.tsx · ThreadSubagentBatches`](../../../../frontend/src/components/workspace/thread-subagent-batches.tsx#L41)|useSubagentBatchesCapability 返回 repositoryAvailable 和 workerRunning。[`subagent-batches/hooks.ts · useSubagentBatches`](../../../../frontend/src/core/subagent-batches/hooks.ts#L23) 读 `GET /api/threads/{id}/subagent-batches`，打开后读 items|有仓储不保证有工作进程。暂停、恢复、取消和单条重试都要从更新后的批次或条目确认|

[`subagent-batches/api.ts · subagentBatchResultsUrl`](../../../../frontend/src/core/subagent-batches/api.ts#L78) 给出 JSONL 导出入口。修改状态时还要检查 [`background-tasks/types.ts`](../../../../frontend/src/core/background-tasks/types.ts)、[`subagent-batches/types.ts`](../../../../frontend/src/core/subagent-batches/types.ts) 和 [`presentation.ts`](../../../../frontend/src/core/tasks/presentation.ts)。定向测试 [`lifecycle.test.ts`](../../../../frontend/tests/unit/core/tasks/lifecycle.test.ts)、[`subtask-render.test.ts`](../../../../frontend/tests/unit/core/tasks/subtask-render.test.ts)、[`api.test.ts`](../../../../frontend/tests/unit/core/subagent-batches/api.test.ts)、[`api.test.ts`](../../../../frontend/tests/unit/core/background-tasks/api.test.ts)。

**要点**　从状态的生产者选择数据源，避免把任务卡片全塞进一个全局轮询器。

**自测**　刷新后为什么还有步骤？部分步骤能由保存的消息恢复，去看 collectRenderedSubtasks 的输入。
