# 渠道连接、授权轮询与来源标识

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

员工从设置中点开授权页，返回应用发现连接按钮仍可点击。先确定浏览器只是成功跳转，还是服务端已经建立频道连接。

1. [`channels-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/channels-settings-page.tsx) 读取 [`channels/hooks.ts · useChannelProviders`](../../../../frontend/src/core/channels/hooks.ts#L18) 和 [`channels/hooks.ts · useChannelConnections`](../../../../frontend/src/core/channels/hooks.ts#L31)。[`channels/api.ts · listChannelProviders`](../../../../frontend/src/core/channels/api.ts#L20)、listChannelConnections 分别请求 `GET /api/channels/providers` 和 `GET /api/channels/connections`。前者描述可接入能力，后者描述现有绑定。
2. 从 [`channels/hooks.ts · useConnectChannelProvider`](../../../../frontend/src/core/channels/hooks.ts#L39) 进入 [`channels/api.ts · connectChannelProvider`](../../../../frontend/src/core/channels/api.ts#L43)。`POST /api/channels/{provider}/connect` 返回连接指引。[`open-connect-url.ts`](../../../../frontend/src/core/channels/open-connect-url.ts) 处理打开外部地址的路径，[`connect-poll.ts · startConnectionPoll`](../../../../frontend/src/core/channels/connect-poll.ts#L32) 的间隔常量为 2 秒。先观察授权是否过期，随后核对连接及提供者查询是否刷新。
3. 微信二维码另走 [`channels/api.ts · startWechatQRLogin`](../../../../frontend/src/core/channels/api.ts#L111)、pollWechatQRLogin 与 cancelWechatQRLogin。轮询是 POST，验证码按需要随请求发送。关闭对话框后应检查中止信号和旧回调，不要在日志记录验证码。
4. [`provider-state.ts`](../../../../frontend/src/core/channels/provider-state.ts) 组合可用状态。断开当前用户连接和配置整个提供者的入口不同，要看目标 connectionId 还是 provider。管理侧见 [`workspace-admin-channels-footer.tsx`](../../../../frontend/src/components/workspace/workspace-admin-channels-footer.tsx)。出现配置失败时与 [`channel_connections.py · connect_channel_provider`](../../../../backend/app/gateway/routers/channel_connections.py#L647)、[`channel_connections.py · disconnect_channel_connection`](../../../../backend/app/gateway/routers/channel_connections.py#L585) 对照。

## 渠道消息进入会话后

[`thread-channel-source.tsx`](../../../../frontend/src/components/workspace/thread-channel-source.tsx) 标记来源。真实 IM 消息由 [`ChannelManager`](../../../../backend/app/channels/manager.py#L2455) 发起运行，浏览器打开相应会话时读取历史和运行状态。想看到新的渠道消息应先核实绑定主体、目标会话和活动同步，浏览器连接页的轮询并不消费每一条 IM 消息。

测试 [`connect-poll.test.ts`](../../../../frontend/tests/unit/core/channels/connect-poll.test.ts)、[`open-connect-url.test.ts`](../../../../frontend/tests/unit/core/channels/open-connect-url.test.ts)、[`provider-state.test.ts`](../../../../frontend/tests/unit/core/channels/provider-state.test.ts)、[`wechat-qr-login.dom.test.tsx`](../../../../frontend/tests/unit/core/channels/wechat-qr-login.dom.test.tsx)。接入新渠道需同时看 API 类型、连接动作、可见状态和服务端适配器。

**要点**　授权窗口、平台连接、聊天来源分别提供不同层的证据。

**自测**　授权页打开成功意味着已经绑定吗？需等连接状态重新读取并确认。
