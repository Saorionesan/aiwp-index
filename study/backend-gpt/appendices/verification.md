# 核对记录与阅读边界

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

本次核对日期为 2026-12-16，时区 Asia/Shanghai。仓库分支 `v4_newDataAgent`，提交 `b6af55950ad9eada6062ddf8ad3e2f821727283d`。主文档和所有分册位于 `docs/study/backend/`。Git 中原有 docs/README.md 修改、部署目录由 deployment 移至 deploy、PRD 文档迁移及修改和未跟踪的 pelican.html 均保留。部署链接以当前工作区 [`deploy 路径`](../../../deploy/docker-compose.yml) 为准，单独检出基线提交时该路径可能不同。

## 材料与取舍

本次以用户指定的任务提示、适用仓库规则、实际代码、依赖、锁文件、启动和部署配置、前端请求处理器与测试为依据。按本次明确要求独立写作，未借用其他模型的架构文档、旧稿或规划文档。没有读取私有运行配置来宣称某台机器已经启用功能。

提示词提及的旧稿 20 章不作为比较基线。第 1 至 6、8 至 19 章未读取，逐章保留、删除和迁移均无法确认。第 7 章和第 20 章只按提示词给出的主题从现代码重查，未推定历史结论。下表说明本次可核对的现状，不能当成两个提交的变更记录。

|提示中的线索|当前证据与结论|
|---|---|
|旧稿第 7 章中的聊天函数名|[`thread_runs.py · stream_run`](../../../../backend/app/gateway/routers/thread_runs.py#L982)、[`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914)、[`manager.py · create_or_reject`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1562)、[`worker.py · run_agent`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993)、[`agent.py · assemble_lead_agent`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L878)、[`services.py · sse_consumer`](../../../../backend/app/gateway/services.py#L2860) 均可定位。工厂先由 resolve_agent_factory 返回，真正调用发生在 Worker。存在幂等复用、策略闭包、元数据任务和原图解包等中间步骤|
|旧稿第 20 章所指的规划问题|无法确认具体清单。按本次提示逐项核查了 [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 中业务中心、知识中心、数据源、分析、语义、组织、浏览器、模型与指标。实现和启用条件见 [职责清单](coverage.md)。不据此断言历史规划已全部落地|
|包和服务数量|[`pyproject.toml`](../../../../backend/pyproject.toml) 的三个 workspace 成员包含 integerai-tabular。Runtime 在 Gateway 生命周期内，连接器监督程序与 Provisioner 可另行部署|
|前端看似请求 streamResumable|提交处设置，[`发送前移除`](../../../../frontend/src/core/api/stream-mode.ts#L49)。可重连是依赖原 run_id、游标、状态回读与响应流的组合行为|
|有接口就能使用|[`extension.py · install`](../../../../backend/app/aiwp/business/extension.py#L12) 和 [`service.py · start`](../../../../backend/app/aiwp/data_agent/service.py#L87) 显示路由注册、服务可用、策略执行、工具贡献可分别发生。[`service.py · feature`](../../../../backend/app/aiwp/knowledge_center/service.py#L143) 还单独返回 available、ready 和 scope_selection_enabled|
|已写入和可确认|[`transport.py · http_write_outcome`](../../../../backend/app/aiwp/business/transport.py#L353) 区分接受、明确拒绝和未知，[`operations.py · reconcile`](../../../../backend/app/aiwp/business/operations.py#L960) 另有读回条件。业务回执强度由合同决定|
|每周一自动汇总|[`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) 限制普通会话能力，[`scheduling.py · next_daily`](../../../../backend/app/aiwp/business/scheduling.py#L57) 创建固定日报。[案例](../walkthroughs/schedule.md) 分别追到可证位置|
|默认数据库与业务服务|[`示例数据库`](../../../../config.example.yaml#L2621) 与 [`service.py · _initialize`](../../../../backend/app/aiwp/data_sources/service.py#L81)、[`service.py · start`](../../../../backend/app/aiwp/knowledge_center/service.py#L62) 等的 PostgreSQL 要求有不同适用范围|

[`锁文件`](../../../../backend/uv.lock) 中主项目 integer-ai 2.0.0、deerflow-harness 2.1.0、deerflow-extension-api 0.3.1、integerai-tabular 0.1.0。核心框架为 FastAPI 0.136.1、LangChain 1.3.14、LangGraph 1.2.9、SQLAlchemy 2.0.49。核对了本地虚拟环境中的 LangChain Agent 工厂和 ToolNode 的公开调用与包装顺序，未把第三方源码拷入仓库。

## 静态复核方法

- 先从 [`workspace`](../../../../backend/pyproject.toml#L127)、目录、SQLAlchemy 模型和两套 migrations 找职责，再由 [`app.py · create_app`](../../../../backend/app/gateway/app.py#L991)、[`app.py · lifespan`](../../../../backend/app/gateway/app.py#L569)、[`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7)、[`registry.py · ExtensionRegistry`](../../../../backend/packages/harness/deerflow/extensions/registry.py#L76) 和 [`tools.py · get_available_tools`](../../../../backend/packages/harness/deerflow/tools/tools.py#L102) 反查挂载、服务与工具。示例和独立程序列在 [入口索引](entrypoints.md)。
- 本地 Python AST 展开 41 个内置路由模块、Gateway 应用探针及 AIWP 贡献文件。处理了路由前缀、常量、组织 role/team 工厂、模型图片的双方法、数据源两条生命周期和四条目录接口。共 57 个文件、540 个唯一方法和路径组合。其中 HTTP 539 个，WebSocket 1 个。未统计框架自动生成的文档入口和任意另装插件。
- [`Harness 持久层`](../../../../backend/packages/harness/deerflow/persistence) 与 [`AIWP`](../../../../backend/app/aiwp) 合计 132 个显式表模型，分别为 29 和 103 个。按静态 revision/down_revision 核查 44 个基础修订和 24 个 AIWP 修订。详见 [表与迁移索引](data.md)。未连接数据库核对运行库 DDL。
- [中间件表](hooks.md) 收录 52 个宿主及扩展类，按直接实现的方法列钩子。不同装配不会同时安装全部类。
- 用本机 Markdown 解析器核对链接、表格列数、显式锚点、源文件行号和示例 JSON。用已安装的 Mermaid 和无头浏览器在内存中渲染 SVG，禁用页面网络请求。没有启动前端网站。行号按本基线计算，后续源码改动时以链接文字和调用符号重新搜索。

## 实际运行的定向测试

从仓库根使用现有虚拟环境，未重新安装依赖。第一组 17 项通过，有一条 Starlette TestClient 使用 httpx 的弃用提示。含包导入边界、扩展 API、SSE 与幂等路由。第二组 28 项通过，涉及模型优先级、写请求结果分类、批量写合同拒绝、知识过滤与 SQL 隐藏列。命令如下。

```bash
cd backend && .venv/bin/python -B -m pytest -p no:cacheprovider -q \
 tests/test_harness_boundary.py tests/test_extension_api_surface.py \
 tests/test_gateway_services.py::test_format_sse_with_event_id \
 tests/test_gateway_services.py::test_format_sse_end_event_null \
 tests/test_gateway_services.py::test_sse_consumer_emits_gap_without_cancelling_run \
 tests/test_gateway_services.py::test_normalize_stream_modes_rejects_unsupported_modes \
 tests/test_thread_run_idempotency.py::test_same_idempotency_key_reuses_stream_run \
 tests/test_thread_run_idempotency.py::test_stream_reused_store_only_running_run_returns_409 \
 tests/test_thread_run_idempotency.py::test_sse_consumer_reused_terminal_missing_stream_yields_gap \
 tests/test_thread_run_idempotency.py::test_sse_consumer_observer_join_keeps_end_after_sticky_reuse_flag
```

```bash
cd backend && .venv/bin/python -B -m pytest -p no:cacheprovider -q \
 tests/test_aiwp_model_selection.py::test_selection_priority_and_fresh_thread_does_not_inherit_origin \
 tests/test_aiwp_business_connection_refactor.py::test_new_rest_write_classifies_dispatch_without_fabricating_receipt \
 tests/test_aiwp_business_connection_refactor.py::test_write_distinguishes_pre_dispatch_denial_from_lost_response \
 tests/test_aiwp_business_write_guard.py::test_production_write_rejects_batch_contract_even_with_inputs \
 tests/test_aiwp_knowledge_center_provider.py::test_search_schema_forbids_remote_filters \
 tests/test_aiwp_data_agent_sql.py::test_hidden_column_is_rejected_without_diagnostic_name \
 tests/test_aiwp_data_agent_sql.py::test_allowed_column_and_count_star
```

这些测试使用隔离输入、内存实现或替身。另用 Python 语法解析检查 Harness 源文件并直接调用包依赖边界测试，同一用例不重复计数。分册中的其余测试链接供跟读。没有运行整套后端或前端测试，没有启动项目服务、执行数据库迁移、请求生产接口、调用付费模型、发送消息或实际写工单。

## 新同事合上文档前的三问

1. **第一条承担本次新 Run 的后台任务在哪创建？** [`start_run 挂接 Worker`](../../../../backend/app/gateway/services.py#L2637)。元数据与取消等待在内部稍后创建，幂等复用不会再挂一个。
2. **模型看见工具却用不了，先在哪两处停？** 通用工具先看 [`tool_filter.py · apply_tool_authorization`](../../../../backend/packages/harness/deerflow/authz/tool_filter.py#L22) 和实际工具执行包装器。业务工具具体看 [`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) 与 [`service.py · invocation`](../../../../backend/app/aiwp/business/service.py#L637)，个人 MCP 看 [`user_tools.py · _guard`](../../../../backend/packages/harness/deerflow/mcp/user_tools.py#L20)。
3. **新业务查询仿照哪里？** 平台资源查询读 [`projects.py · list_project_threads`](../../../../backend/app/gateway/routers/projects.py#L194)，外部业务查询读 [`service.py · read`](../../../../backend/app/aiwp/business/service.py#L684) 和 [`sources.py · read`](../../../../backend/app/aiwp/business/sources.py#L315)，数据库分析读 [`tools.py · query_data_source`](../../../../backend/app/aiwp/data_agent/tools.py#L254)。[教程](../walkthroughs/change.md) 解释了怎样选择。
