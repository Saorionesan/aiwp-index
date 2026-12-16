# 测试、契约和构建检查索引

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

故障复现时先选最低一层能表达该行为的测试，再考虑真实浏览器。以下链接既包含本次已跑的文件，也包含未来排查的入口。执行清单在 [核对记录](verification.md)。

## 测试怎样分层

[`rstest.config.ts`](../../../../frontend/rstest.config.ts) 将普通 .test.ts 和 .test.tsx 交给 Node 项目，带 .dom.test. 的文件用 happy-dom。两者共享 @ 别名和组件编译设置。带 DOM 的单测可以覆盖挂载、Event、定时器和回调，但不能直接证明真实浏览器的渲染、输入法、文件保存或网络代理行为。

|改哪里|先读的断言|还需要的环境证据|
|---|---|---|
|启动和会话|[`server.test.ts`](../../../../frontend/tests/unit/core/auth/server.test.ts)、[`workspace-entry.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace-startup/workspace-entry.dom.test.tsx)|[`auth-setup-recovery.spec.ts`](../../../../frontend/tests/e2e-auth/auth-setup-recovery.spec.ts) 中的真实页面跳转与 Cookie|
|输入和发送|[`optimistic-upload.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/optimistic-upload.dom.test.tsx)、[`send-message-on-sent.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/send-message-on-sent.dom.test.tsx)、[`run-context.test.ts`](../../../../frontend/tests/unit/core/threads/run-context.test.ts)|[`chat-thread-init-ordering.spec.ts`](../../../../frontend/tests/e2e/chat-thread-init-ordering.spec.ts) 的首次建线程与 UI 顺序|
|重连和消息|[`api-client.test.ts`](../../../../frontend/tests/unit/core/api/api-client.test.ts)、[`stream-mode.test.ts`](../../../../frontend/tests/unit/core/api/stream-mode.test.ts)、[`active-run-rejoin.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/active-run-rejoin.dom.test.tsx)、[`local-turn-order.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/local-turn-order.dom.test.tsx)|[`multi-run-order.spec.ts`](../../../../frontend/tests/e2e-real-backend/multi-run-order.spec.ts) 的回放环境和实际长连接日志|
|模型与设置|[`conversation-settings.dom.test.tsx`](../../../../frontend/tests/unit/core/model-connections/conversation-settings.dom.test.tsx)、[`preferences-sync.test.ts`](../../../../frontend/tests/unit/core/settings/preferences-sync.test.ts)|[`model-management.spec.ts`](../../../../frontend/tests/e2e/model-management.spec.ts)，另核对供应商真实响应|
|项目和文件|[`projects-page.dom.test.tsx`](../../../../frontend/tests/unit/app/projects-page.dom.test.tsx)、[`loader.test.ts`](../../../../frontend/tests/unit/core/artifacts/loader.test.ts)、[`fence.test.ts`](../../../../frontend/tests/unit/core/workspace-files/fence.test.ts)|[`artifact-html-isolation.spec.ts`](../../../../frontend/tests/e2e/artifact-html-isolation.spec.ts) 与 [`project-documents.spec.ts`](../../../../frontend/tests/e2e/project-documents.spec.ts)|
|业务中心|[`response-contract.test.ts`](../../../../frontend/tests/unit/core/business-center/response-contract.test.ts)、[`business-operation-card.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/business-operation-card.dom.test.tsx)|[`business-systems.spec.ts`](../../../../frontend/tests/e2e/business-systems.spec.ts)。实际源端读写和回执仍需隔离环境|
|知识范围|[`center.test.ts`](../../../../frontend/tests/unit/core/knowledge/center.test.ts)、[`scope.test.ts`](../../../../frontend/tests/unit/core/knowledge/scope.test.ts)|[`knowledge-center.spec.ts`](../../../../frontend/tests/e2e-auth/knowledge-center.spec.ts)、[`knowledge-citations.spec.ts`](../../../../frontend/tests/e2e/knowledge-citations.spec.ts)|
|分析和语义|[`prepare-run.test.ts`](../../../../frontend/tests/unit/core/data-agent/prepare-run.test.ts)、[`observer.test.ts`](../../../../frontend/tests/unit/core/data-agent/observer.test.ts)、[`v2-evidence-strip.test.ts`](../../../../frontend/tests/unit/core/data-agent/v2-evidence-strip.test.ts)、[`compile-intent.test.ts`](../../../../frontend/tests/unit/core/semantic/compile-intent.test.ts)|[`data-analysis.spec.ts`](../../../../frontend/tests/e2e-real-backend/data-analysis.spec.ts) 等还需有效用户和独立数据库|
|组织多轮状态|[`polling-fence.dom.test.tsx`](../../../../frontend/tests/unit/core/org/polling-fence.dom.test.tsx)、[`launch-task-dialog.dom.test.tsx`](../../../../frontend/tests/unit/components/org/launch-task-dialog.dom.test.tsx)|[`org-workspace.spec.ts`](../../../../frontend/tests/e2e-real-backend/org-workspace.spec.ts) 的独立宿主和会话|
|浏览器 Live|[`use-browser-stream.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/browser-view/use-browser-stream.dom.test.tsx)、[`ime-input-bridge.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/browser-view/ime-input-bridge.dom.test.tsx)|[`browser-use-v2.spec.ts`](../../../../frontend/tests/e2e/browser-use-v2.spec.ts)，另需确认真实 WS、键盘和焦点|
|计划和渠道|[`run-history.dom.test.tsx`](../../../../frontend/tests/unit/core/scheduled-tasks/run-history.dom.test.tsx)、[`connect-poll.test.ts`](../../../../frontend/tests/unit/core/channels/connect-poll.test.ts)|[`scheduled-run-history.spec.ts`](../../../../frontend/tests/e2e/scheduled-run-history.spec.ts) 和 [`channels.spec.ts`](../../../../frontend/tests/e2e/channels.spec.ts)|

## Playwright 文件名不能代替环境判断

- [`playwright.config.ts`](../../../../frontend/playwright.config.ts) 对应 tests/e2e，[`chat.spec.ts`](../../../../frontend/tests/e2e/chat.spec.ts) 使用 mockLangGraphAPI。浏览器能看到流式效果不一定经过 Python 模型。
- [`playwright.auth.config.ts`](../../../../frontend/playwright.auth.config.ts) 使用 tests/e2e-auth。[`playwright.real-backend.config.ts`](../../../../frontend/playwright.real-backend.config.ts) 使用独立的 replay Gateway。回放验证和在线业务系统验收要分别描述。
- [`playwright.data-agent.config.ts`](../../../../frontend/playwright.data-agent.config.ts) 声明独立 PostgreSQL、隔离入口和会话前提。[`playwright.organization.config.ts`](../../../../frontend/playwright.organization.config.ts) 有单独的组织测试 Gateway。[`playwright.record.config.ts`](../../../../frontend/playwright.record.config.ts) 则涉及录制。执行前应了解环境，避免触碰现有部署、证据目录和用户数据。本次未执行这些套件。

## 跨端契约与生成物

|改动|需同查的文件|
|---|---|
|员工状态与错误|[`user_management_contract.json`](../../../../contracts/user_management_contract.json)、[`users/types.ts`](../../../../frontend/src/core/admin/users/types.ts)、[`users/errors.ts`](../../../../frontend/src/core/admin/users/errors.ts)|
|运行事件和子任务|[`run_event_stream_contract.json`](../../../../contracts/run_event_stream_contract.json)、[`subagent_status_contract.json`](../../../../contracts/subagent_status_contract.json)、[`lifecycle.ts`](../../../../frontend/src/core/tasks/lifecycle.ts)|
|数据源和分析|[`data_source_contract.json`](../../../../contracts/data_source_contract.json)、[`data_agent_d2_contract.json`](../../../../contracts/data_agent_d2_contract.json)、[`data_agent_d3_contract.json`](../../../../contracts/data_agent_d3_contract.json)、[`data_agent_business_context_contract.json`](../../../../contracts/data_agent_business_context_contract.json)|
|V2 与语义|[`data_agent_v2_phase1_contract.json`](../../../../contracts/data_agent_v2_phase1_contract.json)、[`data_agent_v2_phase3_contract.json`](../../../../contracts/data_agent_v2_phase3_contract.json)、[`semantic_engine_contract.json`](../../../../contracts/semantic_engine_contract.json)|
|组织与浏览器|[`organization_contract.json`](../../../../contracts/organization_contract.json)、[`browser_use_contract.json`](../../../../contracts/browser_use_contract.json)|
|会话指标|[`schema.v1.json`](../../../../contracts/conversation_metrics/schema.v1.json) → [`sync-conversation-metrics.mjs`](../../../../frontend/scripts/sync-conversation-metrics.mjs) → [`conversation-metrics/types.ts`](../../../../frontend/src/core/conversation-metrics/types.ts)。pnpm metrics:check 只检查，metrics:sync 会改写生成类型|
|演示能力目录|[`builtin.json`](../../../../backend/packages/harness/deerflow/capabilities/builtin.json) → [`sync-capability-catalog.mjs`](../../../../frontend/scripts/sync-capability-catalog.mjs) → [`builtin.demo.json`](../../../../frontend/src/core/capabilities/builtin.demo.json)。修改源后使用 catalog:sync，不手改派生数据|

[`package.json`](../../../../frontend/package.json) 定义 pnpm check、typecheck、build 和 perf:check。check 会先 ESLint 再 tsc --noEmit，不能用单个 rstest 文件代替完整类型检查。性能基线见 [`performance-budgets.json`](../../../../frontend/performance-budgets.json)。[`smoke-standalone.mjs`](../../../../frontend/scripts/smoke-standalone.mjs) 检查部署形态，无法从开发热更新推断生产包完整。
