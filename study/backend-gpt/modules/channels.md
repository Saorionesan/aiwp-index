# 渠道消息如何复用聊天运行

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户在飞书问“报告在哪里”，网页能查到同一轮，飞书却没有卡片。把入口适配、线程映射、Run 和出站发送拆开看。

## 连接与启动

[`动态类注册表`](../../../../backend/app/channels/service.py#L28) 列出 buzz、dingtalk、discord、feishu、github、qq、slack、telegram、wechat、wecom。[`service.py · start_channel_service`](../../../../backend/app/channels/service.py#L634) 根据配置及连接状态启动，未配置时类路径存在也不会有可用客户端。`GET /api/channels/` 对应 [`channels.py · get_channels_status`](../../../../backend/app/gateway/routers/channels.py#L30)，用户连接另看 [`channel_connections.py · get_channel_connections`](../../../../backend/app/gateway/routers/channel_connections.py#L575)。[`model.py`](../../../../backend/packages/harness/deerflow/persistence/channel_connections/model.py) 区分连接、凭据、OAuth 状态和会话。动态配置更新与重启逻辑查 [`channel_connections.py · configure_channel_provider_runtime`](../../../../backend/app/gateway/routers/channel_connections.py#L682)、[`runtime_config_store.py`](../../../../backend/app/channels/runtime_config_store.py)。

## 一次入站消息

|位置|输入与状态变化|
|---|---|
|[`feishu.py`](../../../../backend/app/channels/feishu.py) → [`message_bus.py · InboundMessage`](../../../../backend/app/channels/message_bus.py#L39)|将上游消息适配为内部事件。[`message_bus.py · MessageBus`](../../../../backend/app/channels/message_bus.py#L174) 有队列和预留机制，拥塞与关闭可在进入模型前失败|
|[`manager.py · _handle_message`](../../../../backend/app/channels/manager.py#L2102)|第一处通用断点。确认 channel、会话和有效 owner。[`manager.py · _get_bound_identity_rejection`](../../../../backend/app/channels/manager.py#L2149) 拒绝无效绑定。命令另走 _handle_command|
|[`manager.py · _handle_chat`](../../../../backend/app/channels/manager.py#L2395) → [`manager.py · _get_or_create_thread`](../../../../backend/app/channels/manager.py#L2353)|从 [`store.py`](../../../../backend/app/channels/store.py) 找映射，缺失时创建线程。附件另看 [`sandbox_files.py`](../../../../backend/app/channels/sandbox_files.py)，运行约束看 [`run_policy.py`](../../../../backend/app/channels/run_policy.py)|
|[`manager.py · _handle_chat_on_thread`](../../../../backend/app/channels/manager.py#L2455)|通过 [`manager.py · _get_client`](../../../../backend/app/channels/manager.py#L1833) 的客户端调用 runs.create、wait 或 [`manager.py · _handle_streaming_chat`](../../../../backend/app/channels/manager.py#L2613) 中的 runs.stream。这里可能经 HTTP 回到同一 Gateway。先查创建结果，再查 Run 终态|
|[`message_bus.py · publish_outbound`](../../../../backend/app/channels/message_bus.py#L349) → [`feishu.py · send`](../../../../backend/app/channels/feishu.py#L297)|封装 OutboundMessage，进度和最终消息的时机不同。若已成功生成但消息端无结果，查出站队列、连接与适配器发送|

GitHub 走 [`github_webhooks.py · is_route_enabled`](../../../../backend/app/gateway/routers/github_webhooks.py#L86) 决定是否挂载 `POST /api/webhooks/github`。[`github_webhooks.py · receive_github_webhook`](../../../../backend/app/gateway/routers/github_webhooks.py#L174) 是独立入站和事件校验路径。其他渠道不要套用它的入口。更新消息重放逻辑时还要看 [`dedupe_store.py`](../../../../backend/app/channels/dedupe_store.py) 与线程串行策略。

核对 [`test_channels_router.py`](../../../../backend/tests/test_channels_router.py)、[`test_channel_stream_errors.py`](../../../../backend/tests/test_channel_stream_errors.py)、[`test_channel_service_restart_stop_fence.py`](../../../../backend/tests/test_channel_service_restart_stop_fence.py) 与 [`test_github_webhooks.py`](../../../../backend/tests/test_github_webhooks.py)。只记录脱敏 ID 与错误类型。

**要点**　用通道会话映射找到平台线程，再区分生成和发送。

**自测**　为什么用户发了消息却没有 run_id？身份拒绝、队列未接纳或本地命令分支都可能提前返回。

本章接口可按处理器查阅 [channel_connections](../appendices/http.md#gateway-routers-channel-connections) · [channels](../appendices/http.md#gateway-routers-channels) · [github_webhooks](../appendices/http.md#gateway-routers-github-webhooks)。
