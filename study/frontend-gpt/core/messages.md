# 从事件到用户看见的消息

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

屏幕上冒出两个相同问题，排查时先找它们是不是同一个消息 ID。流片段、历史页和乐观占位可以描述同一条消息。单纯按文本去重会吞掉用户真正重复提出的问题。

## 共有几份数据

```mermaid
flowchart TD
 A[历史页] --> H[历史与临时衔接消息]
 B[SDK 消息片段] --> R[合并短时间更新]
 C[本地乐观消息] --> O[识别已确认的输入]
 H --> M[mergeMessages]
 R --> M
 O --> M
 M --> T[恢复当前轮顺序]
 T --> G[稳定消息分组]
 G --> V[列表与虚拟窗口]
 V --> X[文本 推理 工具和业务卡片]
```

箭头代表从输入到展示的派生关系。历史也会在流结束、恢复或用户向上翻页后更新，因此不能把消息合并当成只执行一次的初始化。

### 历史页和检查点用途不同

[`threads/hooks.ts · useThreadHistory`](../../../../frontend/src/core/threads/hooks.ts#L3746) 用 useInfiniteQuery，键为 `["thread-messages",threadId]`，初始 pageParam 为 null。[`threads/hooks.ts · buildThreadMessagesPageUrl`](../../../../frontend/src/core/threads/hooks.ts#L691) 拼接 `GET /api/threads/{threadId}/messages/page`，后续可加 before_seq。[`thread_runs.py · list_thread_messages_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1599) 返回 data、has_more 与 next_before_seq。[`threads/hooks.ts · getThreadHistoryNextPageParam`](../../../../frontend/src/core/threads/hooks.ts#L673) 遇到声明还有数据却缺游标时停止，避免不断请求第一页。此查询的 staleTime 为 5 分钟，禁用窗口聚焦重取。

[`threads/hooks.ts · flattenThreadHistoryPages`](../../../../frontend/src/core/threads/hooks.ts#L708) 和 [`threads/hooks.ts · reconcileThreadHistoryRows`](../../../../frontend/src/core/threads/hooks.ts#L729) 处理已取页。SDK 的 fetchStateHistory.limit=1 在此版本由 react/stream.lgp.js 的 fetchHistory 交给 threads.getHistory，通过 `POST /api/threads/{threadId}/history` 读取最近的图状态，用于其状态恢复，并没有把会话显示历史限制为一条。摘要更新会改变当前图状态保留的消息集合，[`threads/hooks.ts · computeSummarizationTransientMessages`](../../../../frontend/src/core/threads/hooks.ts#L1178) 与 [`threads/hooks.ts · resolveThreadTransientHistoryBridge`](../../../../frontend/src/core/threads/hooks.ts#L1461) 用于历史尚未接上时的过渡。

### 同一条消息怎样确认

1. [`message-order.ts · messageIdentity`](../../../../frontend/src/core/threads/message-order.ts#L41) 识别消息，[`message-order.ts · trustedMessageSeq`](../../../../frontend/src/core/threads/message-order.ts#L71) 读取有效的 deerflow_seq。工具消息优先取 `tool:{tool_call_id}`。带 __user 后缀的人类消息会还原为原 ID，对应乐观占位，普通消息按 message.id 区分。没有可靠序号时仍需保留可见输入和原有顺序。
2. [`threads/hooks.ts · getVisibleOptimisticMessages`](../../../../frontend/src/core/threads/hooks.ts#L1534) 核对乐观消息是否已被服务端覆盖，[`message-order.ts · mergeMessages`](../../../../frontend/src/core/threads/message-order.ts#L211) 合并 effectiveHistory、renderMessages 和 visibleOptimisticMessages。相同身份可保留历史中的轮次、运行、耗时或技能信息。隐藏控制消息不能抢占同身份可见消息的位置。
3. [`threads/hooks.ts · restoreLocalTurnMessageOrder`](../../../../frontend/src/core/threads/hooks.ts#L875) 使用发送前基线、输入锚点与本轮运行范围恢复顺序。刷新后缺少该锚点时看 [`threads/hooks.ts · restoreReconnectedTurnMessageOrder`](../../../../frontend/src/core/threads/hooks.ts#L1033)。调试变量为 currentViewThreadId、localTurnAnchorRef、humanIdentity 和 currentTurnRunIds。
4. [`stream-state.ts · reduceThreadStateUpdates`](../../../../frontend/src/core/threads/stream-state.ts#L103) 只补 title、artifacts、tool_artifacts、todos 和 goal 等字段。todos=null 不修改，空数组明确清空。不要在这里把 updates.messages 再追加到 SDK 的消息数组。

### 分组、虚拟滚动和右栏

[`message-list.tsx · MessageList`](../../../../frontend/src/components/workspace/messages/message-list.tsx#L385) → [`derived-state.ts · deriveStableMessageGroups`](../../../../frontend/src/core/messages/derived-state.ts#L89) → [`utils.ts · getMessageGroups`](../../../../frontend/src/core/messages/utils.ts#L137)。当前轮从 human 边界可独立切开时尽量复用旧组。澄清结果与之前的工具可能要一起处理，所以不能每次都只重算最后一条。想查具体卡片，先看 group.type，再找 MessageList 内的渲染分支、[`message-group.tsx`](../../../../frontend/src/components/workspace/messages/message-group.tsx) 或 [`message-list-item.tsx`](../../../../frontend/src/components/workspace/messages/message-list-item.tsx)。[`human-input.ts · deriveHumanInputThreadState`](../../../../frontend/src/core/messages/human-input.ts#L421) 决定是否有待用户回答的请求。

[`virtual-message-list.tsx · VirtualMessageList`](../../../../frontend/src/components/workspace/messages/virtual-message-list.tsx#L69) 按分组数判断，VIRTUALIZATION_THRESHOLD 是 60。超过阈值后 DOM 中只存在一段窗口。向前插入历史时需保持可见锚点。查“滚不到某条”时，先确认数据和分组中是否有目标，再看测量、初始定位与滚动。[`chat-box.tsx · ChatBoxContent`](../../../../frontend/src/components/workspace/chats/chat-box.tsx#L132) 还要处理可见右栏改变导致的宽度和文本高度变化。

### 从工具步骤打开详情

[`step-phases.ts · groupStepsIntoPhases`](../../../../frontend/src/core/messages/step-phases.ts#L28) 与 [`step-phase-list.tsx`](../../../../frontend/src/components/workspace/messages/step-phase-list.tsx) 控制长执行过程的阶段分组。查看工具参数时 [`tool-detail-preview.ts · formatToolDetail`](../../../../frontend/src/core/messages/tool-detail-preview.ts#L21) 采用预览长度、节点数与深度限制，不能把裁剪后的展示当成原始响应。[`message-details/context.tsx · MessageDetailsProvider`](../../../../frontend/src/components/workspace/message-details/context.tsx#L32) 保存 selectedDetail、打开状态和触发控件引用，[`message-details-panel.tsx`](../../../../frontend/src/components/workspace/message-details/message-details-panel.tsx) 显示内容。关闭后可按条件把焦点还给入口。

[`面板选择`](../../../../frontend/src/components/workspace/chats/chat-box.tsx#L220) 在多个状态同时为真时，按旁聊、浏览器、成果、消息详情的优先级选择。activeRightPanel 与 renderedRightPanel 在过渡动画期间可能不同。调试时如果详情状态已打开但没有占据右栏，先看前面三个条件，再查动画和内容加载。

### Markdown 怎么变成可点击的出处

[`markdown-content.tsx · MarkdownContent`](../../../../frontend/src/components/workspace/messages/markdown-content.tsx#L209) 使用流式展示和无原始 HTML 的默认插件组合，[`preprocess.ts · preprocessStreamdownMarkdown`](../../../../frontend/src/core/streamdown/preprocess.ts#L384) 处理数学分隔符、嵌套与内部标签等输入。[`plugins.ts`](../../../../frontend/src/core/streamdown/plugins.ts)、[`mermaid.ts`](../../../../frontend/src/core/streamdown/mermaid.ts) 与 [`markdown-link.tsx · createMarkdownLinkComponent`](../../../../frontend/src/components/workspace/messages/markdown-link.tsx#L101) 分别处理插件、图表文本和链接。普通网页、成果路径、知识引用有各自的解析入口。验证链接时要看嵌套的 React children，而非只取第一个字符串。

**演练**　同一问句连续发送两次，设消息 ID 为 h1、h2。两个 h1 副本应合并，h2 仍存在。切到另一线程后前一轮的乐观消息应消失。读 [`message-order.test.ts`](../../../../frontend/tests/unit/core/threads/message-order.test.ts)、[`coalesce.test.ts`](../../../../frontend/tests/unit/core/threads/coalesce.test.ts)、[`derived-state.test.ts`](../../../../frontend/tests/unit/core/messages/derived-state.test.ts) 和 [`human-input.test.ts`](../../../../frontend/tests/unit/core/messages/human-input.test.ts)。
