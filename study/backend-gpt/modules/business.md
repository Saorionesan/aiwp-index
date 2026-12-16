# 业务连接中心的读写边界

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

管理员把“工单查询”发布给值班组，员工在聊天里调用它。先选中员工能用的版本，再找实际请求发给谁。项目提供协议与授权机制，工单系统的字段和地址需要集成方定义。

## 从配置到可执行版本

[`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) → [`extension.py · install`](../../../../backend/app/aiwp/business/extension.py#L12) 安装 BusinessService、路由和 BusinessAdmission。[`schemas.py · BusinessConfig`](../../../../backend/app/aiwp/business/schemas.py#L127) 的 enabled 默认 false。启用时才贡献业务中间件。[`service.py · start`](../../../../backend/app/aiwp/business/service.py#L121) 在满足条件时启动写入、同步和可选连接器安装任务。这里必须有 session_factory，平台数据库为 PostgreSQL，且未触发配置错误。多 Gateway 或多实例调度不能沿用进程内保护状态。使用 [`router.py · actor_id`](../../../../backend/app/aiwp/business/router.py#L102) 的 HTTP 请求还需已登录会话和匹配的 X-Expected-User-Id。下文路径前缀均为 `/api/aiwp/v1/business`。

```mermaid
flowchart TD
  S[系统] --> C[连接]
  C --> H[HTTP 定义及版本]
  C --> M[MCP 发现或连接器同步]
  H --> T[能力]
  M --> T
  T --> V[已发布版本]
  G[工具授权] --> T
  U[用户授权或受管凭据] --> C
  V --> R[读取执行记录]
  V --> O[写操作提议]
  O --> A[决定 派发 结果与审计]
```

箭头表示业务依赖。[`models.py`](../../../../backend/app/aiwp/business/models.py) 中 system_id、connection_id、capability_id、published_version 等用于关联。HTTP 定义的 operation、版本中描述协议的 operation 和待确认写入的 OperationRow 分属不同概念，图没有宣称数据库外键。

|入口|处理过程和第一处检查点|
|---|---|
|`POST /systems`、`POST /systems/{system_id}/connections`|系统保存所有者、租户和说明，连接保存配置版本、健康与凭据绑定。[`router.py · make_router`](../../../../backend/app/aiwp/business/router.py#L119) 连接 [`service.py · test_connection`](../../../../backend/app/aiwp/business/service.py#L397)，测试成功后仍需发布和授权|
|`POST /connections/{connection_id}/openapi-imports`、`POST /openapi-imports/{import_id}/apply`|[`sources.py · import_openapi`](../../../../backend/app/aiwp/business/sources.py#L138) 读取支持的描述，[`http_catalog.py`](../../../../backend/app/aiwp/business/http_catalog.py) 管 HTTP 定义，`POST /http-operations/{operation_id}/derive-tool` 派生工具。导入描述不会自动把所有路径开放给员工|
|`POST /connections/{connection_id}/mcp-discovery` 和 `…/tools/sync`|[`sources.py · discover`](../../../../backend/app/aiwp/business/sources.py#L270) 与 [`sync.py`](../../../../backend/app/aiwp/business/sync.py) 发现并同步。[`service.py · native_mcp_managed`](../../../../backend/app/aiwp/business/service.py#L195) 防止已由中心管理的工具沿普通 MCP 入口绕开业务检查|
|`POST /connector-packages/preview` 到 `…/{package_id}/review`、`…/install`|[`connectors.py · Connectors`](../../../../backend/app/aiwp/business/connectors.py#L54) 处理预览、登记、审阅、安装和版本。[`独立监督程序`](../../../../backend/app/aiwp/business/connector_worker/supervisor.py#L261) 可监听 Unix socket 或回环 WebSocket，[`执行入口`](../../../../backend/app/aiwp/business/connector_worker/entrypoint.py#L72) 处理单次命令。实际隔离运行需外部条件，不能仅凭包记录认定已可调用|
|`POST /capabilities/{capability_id}/publish`、`PUT …/grants`|[`router.py · publish`](../../../../backend/app/aiwp/business/router.py#L477)、[`repository.py · publish_locked`](../../../../backend/app/aiwp/business/repository.py#L1342) 和 [`repository.py · change_grant`](../../../../backend/app/aiwp/business/repository.py#L1394) 核对版本、发布条件和工具授权。批量入口见 [`management.py · batch_publish`](../../../../backend/app/aiwp/business/management.py#L386)。授权主体与系统维护人、连接凭据所有人分开看|

## 一次读

1. `GET /available-capabilities` 对应 [`router.py · available`](../../../../backend/app/aiwp/business/router.py#L509)。聊天从 [`runtime.py · _scope`](../../../../backend/app/aiwp/business/runtime.py#L95) 调 [`service.py · catalog_query`](../../../../backend/app/aiwp/business/service.py#L511)，按 actor、thread、有效版本及可选组织指派建立本次视图。[`search.py · snapshot`](../../../../backend/app/aiwp/business/search.py#L19) 区分 catalog 与 loaded。工具名字是 `aiwp_business_` 加能力 ID，搜索并不会赋予新权限。
2. [`runtime.py · _search`](../../../../backend/app/aiwp/business/runtime.py#L688) → [`search.py · search_and_load`](../../../../backend/app/aiwp/business/search.py#L60)，命中后写入 cap.tools、loaded_from，下一次 [`runtime.py · _prepare`](../../../../backend/app/aiwp/business/runtime.py#L327) 将 available 项按 input_schema 放入模型请求。刚加载工具的同一条助手消息又要调用会触发 tool_loaded_same_turn。需要授权时可出现 business_connection_required。
3. [`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) 查可见范围、来源消息、当前版本和 [`调用预算`](../../../../backend/app/aiwp/business/run_budget.py#L62)，再 await [`service.py · read`](../../../../backend/app/aiwp/business/service.py#L684)。先构造 invocation 并按 execution_id 查 existing_read。相同执行 ID 的不同请求触发 idempotency_conflict，不能拿另一条读取结果复用。
4. 派发前重新取 invocation 和连接并 [`解析凭据`](../../../../backend/app/aiwp/business/service.py#L386)。[`oauth.py`](../../../../backend/app/aiwp/business/oauth.py) 处理业务连接的用户授权，[`credentials.py`](../../../../backend/app/aiwp/business/credentials.py) 处理凭据规则。若配置了 resource_scope，[`credentials.py · validate_resource_scope`](../../../../backend/app/aiwp/business/credentials.py#L136) 还会校验指定输入字段是否落在当前用户的允许集合内，拒绝时为 403 source_permission_denied。通过保护与并发限制后，Custom 走 connectors.read，REST 和 MCP 走 [`sources.py · read`](../../../../backend/app/aiwp/business/sources.py#L315)，内部调用 transport.request 或 mcp_call。检查分页、投影、完整性和脱敏。外部网络等待与本地记录写入分开。
5. [`service.py · record_read`](../../../../backend/app/aiwp/business/service.py#L835) 保存 ExecutionRow。包装器将 preview.rows 的受限内容、execution_id、completeness、coverage、source_summary 放回 ToolMessage，artifact 指向 business_read。常规路径还调用 [`reports.py · publish`](../../../../backend/app/aiwp/business/reports.py#L420) 并返回含 artifacts 的 Command，组织命令分支可直接返回消息。结果预览不能冒充全量。

## 一次写与四个重复入口

- 同一 Run 请求重发，查 [`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914) 的幂等键。相同工具调用重放，查 [`run_budget.py`](../../../../backend/app/aiwp/business/run_budget.py) 和 [`runtime.py · _replay_proposal`](../../../../backend/app/aiwp/business/runtime.py#L497)。跨调用同一业务变更，查 [`write_dedup.py · effect_digest`](../../../../backend/app/aiwp/business/write_dedup.py#L35)、[`write_dedup.py · check_write_conflict`](../../../../backend/app/aiwp/business/write_dedup.py#L63) 和时间窗。重复确认则查 [`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 中 confirmed_revision 与 decision。四处处理的对象并不相同。
- 写路径由 [`service.py · propose_guarded`](../../../../backend/app/aiwp/business/service.py#L1036) 预备、按需观察目标并复查，再交 [`operations.py · create`](../../../../backend/app/aiwp/business/operations.py#L72) 保存冻结提议。[`write_guard.py · validate_production_write`](../../../../backend/app/aiwp/business/write_guard.py#L107) 约束单记录证据和参数。不要把需要的筛选条件交给模型自行省略。[`runtime.py · pause_for_confirmation`](../../../../backend/app/aiwp/business/runtime.py#L52) 对绑定会话发出定位信息并调用 interrupt。
- [`router.py · thread_decision`](../../../../backend/app/aiwp/business/router.py#L611) 校验 run_id、revision、线程及会话。[`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 在写事务中锁定和复核，普通同意进入 queued，取消进入 canceled，过期或配置变更另有分支。独立 `/operations/{operation_id}/confirm` 经 [`operations.py · decide`](../../../../backend/app/aiwp/business/operations.py#L388)，对已绑定 Run 或 integration_cutover 打开的请求会拒绝。组织审批另看 [`operations.py · decide_organization_approval`](../../../../backend/app/aiwp/business/operations.py#L470)，不要给所有写操作添加相同审批步骤。
- [`service.py · _work`](../../../../backend/app/aiwp/business/service.py#L227) → [`operations.py · claim`](../../../../backend/app/aiwp/business/operations.py#L567) → [`operations.py · execute`](../../../../backend/app/aiwp/business/operations.py#L719)。claim 取得租约进入 executing，派发前 [`operations.py · claim_dispatch`](../../../../backend/app/aiwp/business/operations.py#L630) 检查修订和 upstream_called。外部动作按协议分流，之后 [`operations.py · finish`](../../../../backend/app/aiwp/business/operations.py#L666) 只接受匹配的状态与修订。在响应分类路径，[`transport.py · http_write_outcome`](../../../../backend/app/aiwp/business/transport.py#L353) 对 412 给出 source_conflict，部分明确拒绝码给出 source_rejected，满足预期且非 202 的 2xx 才归入 succeeded，其他归入 outcome_unknown。另一些模式取回执或需要读回。`succeeded` 的证据强度要结合该版本合同判断。
- 失去响应可能是 pending_verification 或 outcome_unknown。先查 [`operations.py · reconcile`](../../../../backend/app/aiwp/business/operations.py#L960) 和 [`write_resolution.py · resolve_unknown`](../../../../backend/app/aiwp/business/write_resolution.py#L88) 的适用条件，无法确认时保留不确定性。[`operations.py · resume_next`](../../../../backend/app/aiwp/business/operations.py#L1147) 负责有条件地恢复原中断，[`operations.py · resume_result`](../../../../backend/app/aiwp/business/operations.py#L1044) 给模型读取结果。恢复消息和重新派发是两项动作。

断点演练见 [工单查询与转派](../walkthroughs/tickets.md)。优先读 [`test_aiwp_business_postgres.py · test_manage_publish_read_and_export_across_users`](../../../../backend/tests/test_aiwp_business_postgres.py#L569)、[`test_aiwp_business_postgres.py · test_langgraph_interrupt_frozen_confirmation_and_exact_resume`](../../../../backend/tests/test_aiwp_business_postgres.py#L1815)、[`test_aiwp_business_write_dedup_postgres.py`](../../../../backend/tests/test_aiwp_business_write_dedup_postgres.py) 与 [`test_aiwp_business_connection_refactor.py`](../../../../backend/tests/test_aiwp_business_connection_refactor.py)。

**要点**　把发布版本、当前授权、业务执行证据放在一起看。

**自测**　有 operation_id 能证明外部系统已经改了吗？它可能只标识 pending_confirmation 提议，还要核对派发、响应与读回。

本章接口可按处理器查阅 [business](../appendices/http.md#aiwp-business-router)。
