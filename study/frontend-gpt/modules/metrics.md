# 用量、上下文占用与用户反馈

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

一条用户提问得到了两次模型结果。界面里看到的数字可能是整段会话、单次对话轮、一次尝试或当前上下文。先确认分母和统计范围再解释差异。

## 按标识逐层查

1. [`conversation-metrics/context.tsx · ConversationMetricsProvider`](../../../../frontend/src/core/conversation-metrics/context.tsx#L33) 接受当前会话的参数。[`conversation-metrics/hooks.ts · useConversationMetrics`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L52) 先读取 [`conversation-metrics/api.ts · fetchMetricsCapability`](../../../../frontend/src/core/conversation-metrics/api.ts#L299) 的 /api/features 信息，再对符合条件的线程发查询。
2. [`conversation-metrics/api.ts · readMetrics`](../../../../frontend/src/core/conversation-metrics/api.ts#L329) 按 kind 选择路径。线程用 `GET /api/aiwp/v1/threads/{thread_id}/metrics`，批量对话轮用 /turn-metrics，单轮与尝试进入 /turns/{turn_id}/metrics 和 /metric-attempts。响应中的模型分组、覆盖和上下文证据要结合 [`router.py`](../../../../backend/app/aiwp/conversation_metrics/router.py) 看。权限拒绝、不可用与零消耗不能显示成同一含义。
3. [`selectors.ts · keepNewestSnapshot`](../../../../frontend/src/core/conversation-metrics/selectors.ts#L66)、[`selectors.ts · placeTurnMetrics`](../../../../frontend/src/core/conversation-metrics/selectors.ts#L107) 处理快照先后和轮次归属。[`conversation-metrics/hooks.ts · useMetricsPages`](../../../../frontend/src/core/conversation-metrics/hooks.ts#L266) 处理更多页，查看 snapshot_key 和游标。切换用户时看 [`conversation-metrics/context.tsx · MetricsCacheBoundary`](../../../../frontend/src/core/conversation-metrics/context.tsx#L82)。
4. [`conversation-metrics-bar.tsx`](../../../../frontend/src/components/workspace/conversation-metrics/conversation-metrics-bar.tsx)、[`turn-usage-indicator.tsx`](../../../../frontend/src/components/workspace/conversation-metrics/turn-usage-indicator.tsx)、[`context-usage-popover.tsx`](../../../../frontend/src/components/workspace/conversation-metrics/context-usage-popover.tsx) 呈现不同层次。还可沿 [`threads/api.ts · fetchThreadTokenUsage`](../../../../frontend/src/core/threads/api.ts#L65) 追早期用量数据。不要把历史累计 token 对应到当前单次模型上下文的容量。

## 反馈写到哪里

[`评分入口`](../../../../frontend/src/components/workspace/messages/message-list-item.tsx#L117) → [`feedback.ts · upsertFeedback`](../../../../frontend/src/core/api/feedback.ts#L11)，`PUT /api/threads/{thread_id}/runs/{run_id}/feedback` 发送 rating 和 comment。成功返回 feedback_id、rating、comment。取消评分使用 DELETE。[`feedback.py · upsert_feedback`](../../../../backend/app/gateway/routers/feedback.py#L64) 校验评分为 1 或 -1 及 Run 归属。这里的评分与 [分析口径的纠错提案](semantic.md) 使用不同资源。

若 UI 反复刷新，检查 shouldPollMetrics、当前活动运行和文档可见性。读 [`api.test.ts`](../../../../frontend/tests/unit/core/conversation-metrics/api.test.ts)、[`hooks.dom.test.tsx`](../../../../frontend/tests/unit/core/conversation-metrics/hooks.dom.test.tsx)、[`selectors.test.ts`](../../../../frontend/tests/unit/core/conversation-metrics/selectors.test.ts)、[`usage.test.ts`](../../../../frontend/tests/unit/core/messages/usage.test.ts)。

**要点**　先确认是线程、对话轮还是运行，再用相应标识查看指标。

**自测**　有一条消息就一定有一个独立 turn_id 吗？不能按消息条数推算，应通过 messageTurnId 和轮次归属解析。
