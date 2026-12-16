# REST、SDK、WebSocket 和错误处理

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

业务卡片与聊天气泡可以共享一个页面，实际请求却经过不同封装。使用 Network 面板分别筛选 Fetch、EventStream 和 WS，再根据下面的入口跟踪。

|动作|浏览器侧第一站|返回值由谁消费|
|---|---|---|
|查项目、知识库、数据源|各领域 api 模块 → [`fetcher.ts · fetch`](../../../../frontend/src/core/api/fetcher.ts#L64) 或该域的专用包装|领域解析器、Query 与组件|
|创建聊天、续接和取消|[`api-client.ts · getAPIClient`](../../../../frontend/src/core/api/api-client.ts#L634) → SDK Client 与 RunsClient|[`threads/hooks.ts · useThreadStream`](../../../../frontend/src/core/threads/hooks.ts#L1947) 和事件回调|
|刷新受保护页面|[`server.ts · getServerSideUser`](../../../../frontend/src/core/auth/server.ts#L22) 在 Next 服务端请求 Gateway|AuthenticatedContent 读取结果标签|
|实时操作网页|[`use-browser-stream.ts`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts)|帧、控制事件、输入通道和关闭处理|
|下载大文件|[`export-download.ts`](../../../../frontend/src/core/data-agent/export-download.ts)、[`artifacts/api.ts`](../../../../frontend/src/core/artifacts/api.ts) 等各自选择抓取或 URL|浏览器下载、文件预览或临时对象地址|

## 读一次普通请求

1. [`config/index.ts · getBackendBaseURL`](../../../../frontend/src/core/config/index.ts#L16) 提供基址，URL 还要由资源层组装。前端的类型声明只约束写代码时，网络响应仍可能是权限错误、空正文或不兼容 JSON。读函数时先看 response.ok、status，再看 JSON 如何进入 Schema。
2. [`fetcher.ts · fetch`](../../../../frontend/src/core/api/fetcher.ts#L64) 先检查静态模式。需要真实网络时，写方法由 [`fetcher.ts · isStateChangingMethod`](../../../../frontend/src/core/api/fetcher.ts#L19) 判断，[`fetcher.ts · readCsrfCookie`](../../../../frontend/src/core/api/fetcher.ts#L37) 读取浏览器可见的防跨站请求伪造校验值，缺少相应头时才补。最终调用 globalThis.fetch 并包含凭据。不要把这个值和服务端会话身份混为一谈。
3. 浏览器收到 401 时保留当前 pathname 和 search 构建登录返回路径，随后抛 UnauthorizedError。403 用 clone 读取副本，只有明确的账户停用或强制改密进入生命周期跳转。普通业务拒绝仍交给调用方解析。看 [`lifecycle.ts`](../../../../frontend/src/core/auth/lifecycle.ts) 和 [`api/errors.ts`](../../../../frontend/src/core/api/errors.ts)。
4. 业务域可能额外绑定 X-Expected-User-Id、Idempotency-Key、修订号或 AbortSignal。逐项看调用处。[`business-center/api.ts`](../../../../frontend/src/core/business-center/api.ts)、[`org/api.ts`](../../../../frontend/src/core/org/api.ts)、[`center-api.ts`](../../../../frontend/src/core/knowledge/center-api.ts) 并非一套完全相同的参数合同。服务端仍然要独立确定主体与权限。

## 聊天为什么要单独包 SDK

[`api-client.ts · createCompatibleClient`](../../../../frontend/src/core/api/api-client.ts#L454) 按实际基址创建客户端，注入 [`api-client.ts · injectCsrfHeader`](../../../../frontend/src/core/api/api-client.ts#L31)。真实与 mock 客户端以不同键缓存在模块 Map。静态模式还有 [`api-client.ts · createStaticClient`](../../../../frontend/src/core/api/api-client.ts#L595)，不能用演示成功证明 Gateway 已连接。

新建流使用独立 RunsClient，把 callerOptions.maxRetries 置零。创建请求响应丢失时，服务端可能已接受，自动重发有重复执行风险。恢复所需 GET 另交给 StreamRecoveryClient。[`初始流包装`](../../../../frontend/src/core/api/api-client.ts#L486) 先处理 SDK 参数，再保存 onRunCreated 返回的 run_id。[`续接包装`](../../../../frontend/src/core/api/api-client.ts#L542) 根据原记录补入状态。具体 gap 行为见 [运行流](stream.md)。

## 如何选择修复位置

- 只在刷新页面时失败，查服务端 URL、转发到 /auth/me 的会话、运行环境与 [`gateway-config.ts`](../../../../frontend/src/core/auth/gateway-config.ts)。
- 只有提交或修改失败，查方法、会话和期望身份、CSRF 及版本冲突。不要把所有 403 都转成重新登录。
- 首次成功、切号后闪出上个用户的信息，查 [缓存边界](state.md)。请求被取消和旧结果不再允许写入是两道独立检查。
- SDK 在创建后报错，先用 run_id 反查 [`thread_runs.py · get_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1246)。流中已经发出响应头，后续错误不能只从初始状态码判断。

测试从 [`fetcher.dom.test.ts`](../../../../frontend/tests/unit/core/api/fetcher.dom.test.ts)、[`stream-mode.test.ts`](../../../../frontend/tests/unit/core/api/stream-mode.test.ts) 与 [`api-client.test.ts`](../../../../frontend/tests/unit/core/api/api-client.test.ts) 开始。[请求索引](../appendices/requests.md) 将封装声明与真正的网络调用区分开。
