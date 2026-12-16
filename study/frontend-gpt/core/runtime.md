# 前端进程、构建产物与请求入口

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户打开 2026 端口能登录，直接访问 3000 却发现某些接口行为不同。先画出浏览器、反向代理、Next.js 进程和 Gateway 的边界，再检查请求到底打到哪里。

## 启动方式如何选择

|入口|实际调用|要观察的结果|
|---|---|---|
|仓库根 `make dev`|[`dev 目标`](../../../../Makefile#L148) → [`check.py`](../../../../scripts/check.py) 和 [`serve.sh`](../../../../scripts/serve.sh)|Nginx 2026、Next.js 3000、Gateway 8001。浏览器从 2026 进入|
|frontend 中 `pnpm dev`|[`package.json`](../../../../frontend/package.json) → [`dev.mjs`](../../../../frontend/scripts/dev.mjs)|开发脚本默认 webpack，DEER_FLOW_DEV_BUNDLER 可选 turbo 或 webpack。它本身不负责启动 Gateway|
|frontend 中 `pnpm build`|包脚本执行 next build，配置见 [`next.config.js`](../../../../frontend/next.config.js)|确认构建环境变量与最终使用模式。仅调试单个组件无需先发布镜像|
|生产镜像|[`Dockerfile`](../../../../frontend/Dockerfile) 复制 standalone、静态资源和 public，运行 node server.js|核对 HOSTNAME 和 PORT。[`smoke-standalone.mjs`](../../../../frontend/scripts/smoke-standalone.mjs) 是镜像验证入口|
|根目录生产脚本|[`serve.sh`](../../../../scripts/serve.sh) 处理 prod 及是否沿用已有构建|旧构建可能保留之前打入客户端的公共变量，不能仅凭当前 shell 推断浏览器值|

本仓库 [`package.json`](../../../../frontend/package.json) 固定 pnpm@10.26.2。[`pnpm-lock.yaml`](../../../../frontend/pnpm-lock.yaml) 对应 Next 16.3.8、React 19.2.4、TypeScript 5.9.3、TanStack Query 5.90.20、LangGraph SDK 1.6.0 和 Tailwind CSS 4.1.18。版本号用于复核此提交。[`tsconfig.json`](../../../../frontend/tsconfig.json) 的 `@/*` 对应 src/*，解析器使用 Bundler，开启 strict 与 noUncheckedIndexedAccess，同时显式关闭 noImplicitAny。编译通过仍不能保证 HTTP 数据满足类型。

## 三条请求路径

```mermaid
flowchart TD
  B[浏览器] --> N[Nginx 2026]
  N -->|页面和前端资源| F[Next.js 3000]
  N -->|普通 API| G[Gateway 8001]
  N -->|重写 LangGraph 前缀| G
  F -->|服务端身份读取| G
  B -.直接访问 3000.-> F
  F -.符合条件的 rewrites.-> G
  F -.本地 Route Handler.-> H[内存代理或演示响应等]
```

虚线表示绕开统一入口或命中 Next 本地路径的条件分支。通过 Nginx 的 `/api/memory` 直接进入 Gateway。直接请求 Next 时才需要进一步核对本地 [`memory/route.ts`](../../../../frontend/src/app/api/memory/route.ts)、[`[...path]/route.ts`](../../../../frontend/src/app/api/memory/%5B...path%5D/route.ts) 和 rewrites。不能把一个 Route Handler 文件的存在等同于生产流量一定经过它。

|请求来源|基址和默认选择|故障定位|
|---|---|---|
|浏览器业务 REST|[`config/index.ts · getBackendBaseURL`](../../../../frontend/src/core/config/index.ts#L16) 优先 NEXT_PUBLIC_BACKEND_BASE_URL，默认空串加相对路径|浏览器 Network 看实际 Origin、是否附带登录态|
|浏览器聊天 SDK|[`config/index.ts · getLangGraphBaseURL`](../../../../frontend/src/core/config/index.ts#L26) 优先显式地址，随后 mock 或当前 origin 加 /api/langgraph|[`Nginx 重写`](../../../../docker/nginx/nginx.local.conf#L95) 后是 Gateway 的 /api，不能叠加两次前缀|
|Next 服务端鉴权|[`gateway-config.ts · getGatewayConfig`](../../../../frontend/src/core/auth/gateway-config.ts#L12) 使用 DEER_FLOW_INTERNAL_GATEWAY_BASE_URL，默认回环 8001|浏览器能访问的地址，容器内服务端未必可达|
|Next 直连开发|[`rewrites`](../../../../frontend/next.config.js#L35) 按两个 NEXT_PUBLIC 基址是否存在分别注册规则|显式设置公共地址会改变对应的重写分支|

[`env.js`](../../../../frontend/src/env.js) 用 createEnv 和 Zod 校验公开项与服务端项。`NEXT_PUBLIC_*` 用于浏览器可以读取的配置。服务端连接信息与凭据不应传成页面 props。[`dev-origins.js`](../../../../frontend/src/dev-origins.js) 负责开发访问来源，和 Gateway 登录、业务授权是不同检查。

## 两个容易误判的开关

[`brand.ts · PUBLIC_CONTENT_ENABLED`](../../../../frontend/src/core/brand.ts#L9) 当前为 false。根页选择 redirect，文档、博客、展示页还要看各自布局。[`demo-fixtures.ts · demoFixturesEnabled`](../../../../frontend/src/core/demo-fixtures.ts#L1) 依据开发环境、显式演示配置或静态模式放行夹具。[`proxy.ts`](../../../../frontend/src/proxy.ts) 的 matcher 只覆盖指定 mock、demo 与图片路径。登录跳转要找 [服务端页面外壳](shell.md)。演示路径见 [公共页面与夹具](../modules/public.md)。

**排查练习**　普通 REST 正常，只有聊天 404。先看 Network 的完整 SDK URL，再比对 getLangGraphBaseURL、网关重写和实际 HTTP 方法。`GET /api/threads/{id}/runs` 能成功并不能验证 `POST …/runs/stream`。可读 [`dev-origins.test.ts`](../../../../frontend/tests/unit/dev-origins.test.ts)、[`gateway-config.test.ts`](../../../../frontend/tests/unit/core/auth/gateway-config.test.ts)、[`proxy.test.ts`](../../../../frontend/tests/unit/proxy.test.ts)。
