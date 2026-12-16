# Live 浏览器、输入与人工交接

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

员工打开右栏看到了画面，点击却没有反应。先分清画面流是否连通、当前是否拥有操作权、是否存在等待人处理的交接。

## 从工具能力到帧

1. [`features/api.ts`](../../../../frontend/src/core/features/api.ts) 和 [`features/hooks.ts · useBrowserControlFeature`](../../../../frontend/src/core/features/hooks.ts#L38) 读取浏览器功能和协议能力。普通聊天还使用 useBrowserControlEnabled 决定是否提供入口。[`browser-view/context.tsx`](../../../../frontend/src/components/workspace/browser-view/context.tsx) 保留面板状态，[`browser-view-panel.tsx`](../../../../frontend/src/components/workspace/browser-view/browser-view-panel.tsx) 负责展示与输入。
2. [`browser-view/api.ts · browserStreamURL`](../../../../frontend/src/components/workspace/browser-view/api.ts#L91) 构造 `/api/threads/{thread_id}/browser/stream` 的 WS 地址。[`use-browser-stream.ts · useBrowserStream`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts#L131) 持有 socket、帧、当前标签、队列、控制信息和对话框。后端 [`browser.py · browser_stream`](../../../../backend/app/gateway/routers/browser.py#L252) 独立检查来源与会话。HTTP 聊天成功并不能证明 Upgrade 成功。
3. 停在 [`收帧入口`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts#L559)，检查消息类型和本代连接，[`frame-buffer.ts`](../../../../frontend/src/components/workspace/browser-view/frame-buffer.ts) 处理展示帧。键盘、中文输入和拖动分别看 [`keyboard.ts`](../../../../frontend/src/components/workspace/browser-view/keyboard.ts)、[`ime-input-bridge.tsx`](../../../../frontend/src/components/workspace/browser-view/ime-input-bridge.tsx)、[`pointer-gesture.ts`](../../../../frontend/src/components/workspace/browser-view/pointer-gesture.ts)。不能把输入法组合阶段的每个按键当最终文本。
4. 页面切换线程、用户或禁用时要释放旧连接和帧。[`关闭处理`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts#L811) 区分终止原因和可重连错误。重连基数 800 毫秒、上限 10 秒、最多 6 次。冲突、授权撤回、会话关闭、禁用和配额耗尽有终止映射。另有 [`browser-view/api.ts · navigateBrowser`](../../../../frontend/src/components/workspace/browser-view/api.ts#L39) 的 REST 导航路径，操作超时不能自行当成未发生并重复导航。

## 控制权为什么会转移

[`聊天事件处理`](../../../../frontend/src/core/threads/hooks.ts#L2357) 先验结构及显示线程，按 tool_call_id 或 handoff_id 去重。[`browser-handoff.tsx`](../../../../frontend/src/components/workspace/messages/browser-handoff.tsx) 展示入口。Live 侧观察 pendingHandoff、控制状态和回执。[`handoffs.py · awrap_tool_call`](../../../../backend/app/aiwp/browser_governance/handoffs.py#L218) 在指定场景可中断图等待员工处理。还权时要核对当前页面与状态，不能把“交回控制”渲染成外部动作成功。

## 用户与管理员入口

[`browser-auth-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/browser-auth-settings-page.tsx) 使用 [`browser-governance/hooks.ts · useBrowserAuthStates`](../../../../frontend/src/core/browser-governance/hooks.ts#L93) 获取个人登录态。`/workspace/admin/browser-use` 的 [`browser-admin-page.tsx`](../../../../frontend/src/components/workspace/admin/browser-use/browser-admin-page.tsx) 通过 useBrowserAdminMeta、useBrowserAdminPolicies、useBrowserAdminSessions 和 useBrowserAuditLogs 读策略、会话与审计。[`browser-governance/cache-boundary.tsx`](../../../../frontend/src/core/browser-governance/cache-boundary.tsx) 隔离身份。管理提交后要区分已应用和等待协调，详查 [`router.py · create`](../../../../backend/app/aiwp/browser_governance/router.py#L113)。

改动验证 [`browser-control-feature.test.ts`](../../../../frontend/tests/unit/core/features/browser-control-feature.test.ts)、[`use-browser-stream.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/browser-view/use-browser-stream.dom.test.tsx)、[`ime-input-bridge.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/browser-view/ime-input-bridge.dom.test.tsx)、[`api-and-keys.test.ts`](../../../../frontend/tests/unit/core/browser-governance/api-and-keys.test.ts)。

**要点**　SSE 描述交接，WS 持续交换操作与画面，HTTP 管资源。

**自测**　为什么已经有一帧画面却不能直接操作？先检查当前控制权、队列、弹窗及连接是否已更换。
