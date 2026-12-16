# 旁聊和会话引用

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户选中主对话的一段回答，希望在右侧继续追问而保留原对话。首先记下 parentThreadId，再找侧栏自己的 threadId。旁聊产生独立运行，引用文本只用于建立上下文。

## 从选区进入旁聊

1. [`message-list.tsx · MessageList`](../../../../frontend/src/components/workspace/messages/message-list.tsx#L385) 中查看选区工具栏和当前消息。[`sidecar/context.tsx · SidecarProvider`](../../../../frontend/src/components/workspace/sidecar/context.tsx#L57) 提供打开、引用和选择状态，[`reference-state.ts · appendSidecarReference`](../../../../frontend/src/core/sidecar/reference-state.ts#L20) 判断已有引用与追加。[`chat-box.tsx`](../../../../frontend/src/components/workspace/chats/chat-box.tsx) 管实际右栏空间。
2. [`sidecar-panel.tsx · SidecarPanel`](../../../../frontend/src/components/workspace/sidecar/sidecar-panel.tsx#L124) 使用自己的 useThreadStream。恢复时查 [`sidecar/api.ts · findLatestSidecarThread`](../../../../frontend/src/core/sidecar/api.ts#L73) 的 threads.search 以及 [`thread.ts · buildSidecarThreadMetadata`](../../../../frontend/src/core/sidecar/thread.ts#L19) 的父子关系。新建走 [`sidecar/api.ts · createSidecarThread`](../../../../frontend/src/core/sidecar/api.ts#L26)，以 parentThreadId 复用 inFlightCreates 中尚未完成的 Promise，最终调用 `POST /api/threads`。
3. [`sidecar-panel.tsx · buildHiddenSidecarContextMessage`](../../../../frontend/src/components/workspace/sidecar/sidecar-panel.tsx#L98) 构造引用上下文，[`提交旁聊`](../../../../frontend/src/components/workspace/sidecar/sidecar-panel.tsx#L411) 发送到旁聊线程。比较传入的引用、目标 ID 与模型设置。新请求失败时核对临时输入和引用是否还能用于重试，不能动主聊天的运行状态。
4. [`thread.ts · shouldShowInPrimaryThreadLists`](../../../../frontend/src/core/sidecar/thread.ts#L58) 用标记区分旁聊和主要会话。主会话删除还需考虑 [`list-hooks.ts · findSidecarThreadIdsForParent`](../../../../frontend/src/core/threads/list-hooks.ts#L430)。重新打开看不到历史时，先比对映射、线程归属和该轮的主线程 ID。

## 与引用整段会话的区别

[`metadata.ts`](../../../../frontend/src/core/conversation-references/metadata.ts) 记录被引用的会话，[`threads/hooks.ts · buildRunContext`](../../../../frontend/src/core/threads/hooks.ts#L306) 传递本轮引用范围。服务端 [`conversation_reader.py`](../../../../backend/app/gateway/conversation_reader.py) 再检查是否能读取。所选文本、附件和授权读取另一个线程有不同的数据形状。展示内容引用不授予新的资源权限。

定向测试 [`reference-state.test.ts`](../../../../frontend/tests/unit/core/sidecar/reference-state.test.ts)、[`api.test.ts`](../../../../frontend/tests/unit/core/sidecar/api.test.ts)、[`restoration.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/sidecar/restoration.dom.test.tsx)、[`sidecar-submit-failure.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/sidecar-submit-failure.dom.test.tsx)。

**要点**　主消息可被引用，但旁聊仍有自己的一次提交、运行和历史。

**自测**　为什么查主线程的 runs 没有旁聊回复？用旁聊自己的 ID 重新查。
