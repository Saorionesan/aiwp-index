# 核对记录与证据范围

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

基线为 2026-12-16，Asia/Shanghai，分支 `v4_newDataAgent`，提交 `b6af55950ad9eada6062ddf8ad3e2f821727283d`。本次只新增 docs/study/frontend 下的 Markdown。既有 docs/README.md 改动、部署目录与需求文档迁移、后端学习目录、pelican.html 均未改写。

## 这份指南如何得出结论

按本次“自己读源码写”的要求，从源码和测试重新追踪。没有把旧稿、其他模型的文档、产品规划或演示文案作为事实来源，未做旧文档的逐章差异比较。语言、框架与第三方库的描述针对 [`package.json`](../../../../frontend/package.json) 和 [`pnpm-lock.yaml`](../../../../frontend/pnpm-lock.yaml) 锁定的这个项目。未读取私有凭据来推断实际部署开关。

|核查线|执行及边界|
|---|---|
|前端入口|TypeScript 语法树解析 src 内 1060 份 TS、TSX、JS 或 JSX 源文件，不含内容目录和声明文件。解析无语法诊断，这不等同于 tsc 类型检查。实际追踪 [`proxy.ts`](../../../../frontend/src/proxy.ts)、页面、布局和 Route Handler|
|路由反查|[`src/app`](../../../../frontend/src/app) 中 57 个 page、15 个 layout、16 个 route，以及 not-found，均可在 [路由表](routes.md) 找到。动态段、父布局、重定向、接口路由单列。未按可能的 URL 实例重复计算|
|功能归属|[覆盖清单](coverage.md) 按 39 项职责划分，映射到 7 篇核心机制与 23 篇业务分册。加上 8 个跟读案例、8 篇附录和主文档共 47 篇|
|Hook 入口|从 src/core 的 56 个顶层目录或代码文件定位 445 个按命名约定导出的 Hook 名称，同一文件重载合并。仅统计直接声明，非运行时调用次数|
|请求反查|解析客户端路径构造、常见请求封装与 FastAPI 路由，手工补入 SDK 和按参数选择的路径。509 项对照匹配到 481 个唯一的方法与路径组合。比较时规范化动态参数名，保留路径层级与方法。不把调用端和资源端的数量混为一谈|
|依赖实现|在本地安装的 @langchain/langgraph-sdk 1.6.0 的 dist/react/stream.lgp.js 与 dist/client.js 核对线程创建、onDisconnect、Run 元数据回调、getHistory 和 joinStream 的方法。第三方安装目录不作为可移植链接|
|文档自查|使用本地 Markdown 解析器检查文件、相对链接、锚点、表格列数和 JSON 示例，核对源码行号及带符号的链接。Mermaid 采用本地依赖和无头浏览器在内存中渲染 21 张 SVG，页面未加载外部网络资源|

## 源码能证明哪些容易误读的事

1. **同一应用存在多个页面外壳。** [`workspace/layout.tsx`](../../../../frontend/src/app/workspace/layout.tsx) 和 [`org/layout.tsx`](../../../../frontend/src/app/org/layout.tsx) 复用身份检查，但后代 Provider 和功能不同。数据源工作台位于 [`layout-shell.tsx`](../../../../frontend/src/app/workspace/data-sources/layout-shell.tsx)，两个页面自身返回空。[`models/page.tsx`](../../../../frontend/src/app/workspace/models/page.tsx) 则直接导出列表组件。
2. **流式请求经过二次转换。** [`发送`](../../../../frontend/src/core/threads/hooks.ts#L3132) 让 SDK 先决定 onDisconnect，[`stream-mode.ts · sanitizeRunStreamOptions`](../../../../frontend/src/core/api/stream-mode.ts#L41) 才去掉 streamResumable。不能仅根据 [`run_models.py · RunCreateRequest`](../../../../backend/app/gateway/run_models.py#L29) 的默认值推断页面断开行为。
3. **成功执行 SQL 和结果可交付有时间差。** [`query-projection.ts · needsPolling`](../../../../frontend/src/core/data-agent/query-projection.ts#L32) 明确继续追踪 succeeded 且 publication_state=pending 的记录。管理工作台与聊天中的观察器采用不同的动作和时间参数。
4. **组织时间线第一次响应也会推进详情。** [`org/hooks.ts · useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592) 比较事件页 task_revision 和缓存详情，见 [`polling-fence.dom.test.tsx`](../../../../frontend/tests/unit/core/org/polling-fence.dom.test.tsx)。
5. **有一处前后端 HTTP 方法差异。** [`系统图片上传`](../../../../frontend/src/core/business-center/api.ts#L501) 经 [`business-center/api.ts · sendMultipart`](../../../../frontend/src/core/business-center/api.ts#L293) 发 POST，[`router.py · system_image_upload`](../../../../backend/app/aiwp/business/router.py#L178) 声明 PUT。路径一致，方法未对齐，未在目标环境复现，未改动业务源码。此项单列在 [请求索引](requests.md)，不计入已匹配记录。没有声称已穷举所有动态请求的兼容性。
6. **普通周计划与专用业务报告的执行权不同。** [`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) 限定普通聊天业务能力，[`scheduling.py · create_task`](../../../../backend/app/aiwp/business/scheduling.py#L640) 使用每日触发计划。客户端可构造周一 cron，不足以证明任意工单系统能被该计划读取。

## 本次实际执行的测试

下列命令从仓库根执行，使用现有 pnpm 和本地依赖。按文件定向运行，共 42 个文件、506 个用例通过，0 个失败、0 个跳过。DOM 用例运行于 happy-dom。涉及业务请求的替身只验证前端合同和状态行为。

### 第一组　登录、输入、消息和续接

10 个文件、125 个用例通过。

```bash
cd frontend && python3 -B ../scripts/pnpm.py rstest run \
 tests/unit/core/api/stream-mode.test.ts tests/unit/core/api/api-client.test.ts \
 tests/unit/core/threads/run-context.test.ts tests/unit/core/threads/local-turn-order.dom.test.tsx \
 tests/unit/core/threads/active-run-rejoin.dom.test.tsx tests/unit/core/threads/optimistic-upload.dom.test.tsx \
 tests/unit/core/threads/incremental-stream-state.dom.test.tsx tests/unit/core/model-connections/conversation-settings.dom.test.tsx \
 tests/unit/core/auth/server.test.ts tests/unit/core/settings/preferences-sync.test.ts
```

### 第二组　业务、知识、数据分析、组织和浏览器

16 个文件、202 个用例通过。

```bash
cd frontend && python3 -B ../scripts/pnpm.py rstest run \
 tests/unit/core/business-center/approval-api.test.ts tests/unit/core/business-center/response-contract.test.ts \
 tests/unit/components/workspace/business-operation-card.dom.test.tsx tests/unit/core/knowledge/center.test.ts \
 tests/unit/core/knowledge/scope.test.ts tests/unit/core/data-sources/connection-flow.test.ts \
 tests/unit/core/data-sources/query-run.dom.test.tsx tests/unit/core/data-agent/prepare-run.test.ts \
 tests/unit/core/data-agent/observer.test.ts tests/unit/core/data-agent/v2-evidence-strip.test.ts \
 tests/unit/core/semantic/compile-intent.test.ts tests/unit/core/org/polling-fence.dom.test.tsx \
 tests/unit/core/scheduled-tasks/run-history.dom.test.tsx tests/unit/core/artifacts/loader.test.ts \
 tests/unit/components/workspace/browser-view/use-browser-stream.dom.test.tsx tests/unit/core/extensions/registry.test.ts
```

### 第三组　项目、消息顺序、交付、渠道和指标

16 个文件、179 个用例通过。

```bash
cd frontend && python3 -B ../scripts/pnpm.py rstest run \
 tests/unit/app/projects-page.dom.test.tsx tests/unit/components/workspace/projects/project-threads-section.dom.test.tsx \
 tests/unit/core/threads/home-handoff.test.ts tests/unit/core/threads/message-order.test.ts \
 tests/unit/core/sidecar/reference-state.test.ts tests/unit/core/skills/export.test.ts \
 tests/unit/core/tasks/subtask-render.test.ts tests/unit/core/streamdown/plugins.test.ts \
 tests/unit/core/channels/connect-poll.test.ts tests/unit/core/conversation-metrics/selectors.test.ts \
 tests/unit/core/scheduled-tasks/cron.test.ts tests/unit/core/workspace-files/fence.test.ts \
 tests/unit/core/mcp/ownership.dom.test.tsx tests/unit/core/browser-governance/contract-and-types.test.ts \
 tests/unit/components/org/launch-task-dialog.dom.test.tsx tests/unit/proxy.test.ts
```

另运行以下只读契约一致性检查，退出码为 0。

```bash
cd frontend && python3 -B ../scripts/pnpm.py metrics:check
```

**未验证范围**　没有启动应用、运行全量测试或 Playwright 产品 E2E，没有执行生产构建、全项目 lint、tsc、真实账号切换、模型调用、远端数据查询、写操作、实际文件上传、消息投递或数据库迁移。Mermaid 渲染只验证图表能生成，不能代表产品界面的浏览器验收。其他分册列出的未执行测试是阅读索引。源文件未来移动或行号变化时，以符号和调用者重新定位。

## 接手自测

- **谁真正开始一次流请求？** [`页面提交`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L431) 调 sendMessage，[`thread.submit`](../../../../frontend/src/core/threads/hooks.ts#L3132) 交 SDK，[`兼容层`](../../../../frontend/src/core/api/api-client.ts#L486) 转到 RunsClient。真正的后台执行任务由 [`Gateway`](../../../../backend/app/gateway/services.py#L2637) 创建。
- **看得见操作卡却不能确认，先查哪两处？** 客户端先查 [`business-cards.tsx · BusinessOperationCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L404) 的绑定与 allowed_actions，再查 [`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 的身份、会话、版本和当前有效状态。
- **新增只读数据展示应仿照哪处？** 普通项目查 [`projects/hooks.ts · useInfiniteProjectThreads`](../../../../frontend/src/core/projects/hooks.ts#L116) 与 [`project-threads-section.tsx`](../../../../frontend/src/components/workspace/projects/project-threads-section.tsx)。涉及企业业务授权时再看 [`business-center/hooks.ts · useBusinessSystems`](../../../../frontend/src/core/business-center/hooks.ts#L201) 和 [`business-center/api.ts · request`](../../../../frontend/src/core/business-center/api.ts#L151)，详见 [小需求练习](../walkthroughs/change.md)。
