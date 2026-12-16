# 连续两轮读工单与转派

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

本案例给平台接一份虚构的工单合同。仓库中可追的是通用能力发布、搜索、读、确认、执行和对账。`T-17`、状态 open、负责人字段和员工小王均为示意，未核实企业有哪张工单表或哪个接口。只在本地适配器替身中模拟。

## 第一轮，查我负责的未关闭工单

前提是用户 u-demo 在 th-demo 有交互会话，管理员已为其发布并授权读能力，连接能够把“我”对应到源系统身份。示意输入为 `{"owner":"me","status":"open"}`，字段必须由发布版本的 input_schema 定义。平台的 user_id 未必是工单系统的 owner。业务管理和会话决定请求都要核对 [`router.py · actor_id`](../../../../backend/app/aiwp/business/router.py#L102) 所需的登录会话与 X-Expected-User-Id，下文只列关键业务字段。

```mermaid
sequenceDiagram
  participant U as 员工
  participant A as 主 Agent
  participant C as BusinessTools
  participant S as BusinessService
  participant X as 工单替身
  U->>A: 查我的未关闭工单
  A->>C: tool_search
  C->>S: 检查目录和授权
  C-->>A: 可加载能力
  A->>C: 下一轮工具调用
  C->>S: read
  S->>X: 解析连接后发起读取
  X-->>S: 结果与分页信息
  S-->>C: 执行记录和预览
  C-->>A: ToolMessage 与成果引用
  A-->>U: 摘要及完整性说明
```

箭头中的工具选择由模型提出。目录、权限、版本和结果边界由代码执行，图略去失败回执。

|步骤|跟入哪里|记录的快照|
|---|---|---|
|1|[`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) → [`runtime.py · _scope`](../../../../backend/app/aiwp/business/runtime.py#L95)|actor_id=u-demo，thread_id=th-demo，run_id=run-2，versions 中包含获权读版本|
|2|[`runtime.py · _search`](../../../../backend/app/aiwp/business/runtime.py#L688) → [`search.py · search_and_load`](../../../../backend/app/aiwp/business/search.py#L60)|可尝试“查询 工单”，看 loaded_from 与 cap.tools，不保证自然语言一定命中|
|3|[`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) → [`service.py · invocation`](../../../../backend/app/aiwp/business/service.py#L637)|下一条助手消息调用动态工具，当前 effect=read。缺个人授权时看 authorization_required|
|4|[`service.py · read`](../../../../backend/app/aiwp/business/service.py#L684) → [`sources.py · read`](../../../../backend/app/aiwp/business/sources.py#L315)|通过配置把逻辑条件转换为协议参数，模拟返回 T-17，注意没有转成另一位员工的访问范围|
|5|[`service.py · record_read`](../../../../backend/app/aiwp/business/service.py#L835) → [`reports.py · publish`](../../../../backend/app/aiwp/business/reports.py#L420)|execution_id=exec-17，preview.rows 中有 T-17，核对 completeness、coverage 和展示文件|

若目录中可见但操作被撤权，停在 [`repository.py · allowed`](../../../../backend/app/aiwp/business/repository.py#L754) 和重新构造 invocation 的地方。测试对照 [`test_aiwp_business_postgres.py · test_agent_searches_and_calls_capability_beyond_first_page`](../../../../backend/tests/test_aiwp_business_postgres.py#L745)、[`test_aiwp_business_postgres.py · test_search_bounds_pagination_revocation_and_resume`](../../../../backend/tests/test_aiwp_business_postgres.py#L806)。普通读查 ExecutionRow，可不创建用于写确认的 OperationRow。

## 第二轮，把刚才那张工单转给小王

前提还包括发布可写的单记录合同，已获授权，能确定 T-17 和小王在源系统的稳定标识。历史消息由同一线程的图状态提供。如果上轮有三张工单，或者有两个同名小王，应先询问用户，不能声称代码一定能消歧。平台账号目录未必等于源系统人员目录。

```mermaid
sequenceDiagram
  participant A as Agent
  participant O as Operations
  participant U as 员工
  participant W as 写入 Worker
  participant X as 工单替身
  A->>O: 生成冻结提议
  O-->>A: operation_id
  A-->>U: 中断并显示确认卡
  U->>O: 线程决定及修订号
  alt 取消或校验未过
    O-->>U: 取消或拒绝
  else 有效同意
    W->>O: claim 和派发前复核
    W->>X: 执行一次变更
    X-->>W: 响应或缺失
    W->>O: 保存回执或待核验
    O-->>A: 条件满足后恢复中断
  end
```

箭头概括会话绑定路径，背景轮询和对账可以晚于 UI 返回。组织任务另有决定和审批分支。

|步骤|状态与证据|
|---|---|
|1|run-3 中 [`service.py · propose_guarded`](../../../../backend/app/aiwp/business/service.py#L1036) 验证目标和授权，[`operations.py · create`](../../../../backend/app/aiwp/business/operations.py#L72) 保存 operation_id=op-17、能力版本、输入、线程、run_id 及 tool_call_id。`pending_confirmation` 时还没有业务写入结果|
|2|[`runtime.py · pause_for_confirmation`](../../../../backend/app/aiwp/business/runtime.py#L52) 发布 business_operation 定位并 interrupt。确认卡应读取 [`router.py · operation`](../../../../backend/app/aiwp/business/router.py#L591) 返回的当前提议和 revision|
|3|`POST /api/aiwp/v1/business/threads/th-demo/operations/op-17/confirm`，简化请求 `{"run_id":"run-3","revision":1}`。1 仅为假设的当前修订。取消时末段为 cancel。[`operations.py · decide_in_thread`](../../../../backend/app/aiwp/business/operations.py#L416) 检查会话与冻结对象，重复相同决定可复用视图，矛盾决定不能继续|
|4|[`service.py · _work`](../../../../backend/app/aiwp/business/service.py#L227) → [`operations.py · claim`](../../../../backend/app/aiwp/business/operations.py#L567) 把 queued 变成 executing，[`operations.py · claim_dispatch`](../../../../backend/app/aiwp/business/operations.py#L630) 检查此前是否已派发。REST、MCP 或自定义连接器各有实际调用点|
|5|[`operations.py · execute`](../../../../backend/app/aiwp/business/operations.py#L719) → [`operations.py · finish`](../../../../backend/app/aiwp/business/operations.py#L666) 保存状态与证据。正常示意是源系统回执和读回均确认 T-17 的负责人已变更。若合同只提供响应分类，只能按该证据强度表述|
|6|[`operations.py · resume_next`](../../../../backend/app/aiwp/business/operations.py#L1147) 与 [`operations.py · resume_result`](../../../../backend/app/aiwp/business/operations.py#L1044) 让原工具读到决定或结果。还要核对 operation.audit 与源系统，不能拿回复文本代替回执|

**丢失响应的演练**　在本地替身里设想写已送达却没有返回。先找 upstream_called、status 和对应的派发证据。pending_verification 时从 [`operations.py · reconcile_plan`](../../../../backend/app/aiwp/business/operations.py#L880) 读验证条件，outcome_unknown 时检查 [`write_resolution.py · may_resolve`](../../../../backend/app/aiwp/business/write_resolution.py#L41) 与授权证据。没有足够依据就标为结果未知。不要发第二个变更验证第一个。

对照 [`test_aiwp_business_postgres.py · test_confirm_replay_and_lost_response_reconcile_once`](../../../../backend/tests/test_aiwp_business_postgres.py#L1055)、[`test_aiwp_business_postgres.py · test_langgraph_interrupt_frozen_confirmation_and_exact_resume`](../../../../backend/tests/test_aiwp_business_postgres.py#L1815) 和 [`test_aiwp_business_connection_refactor.py · test_write_distinguishes_pre_dispatch_denial_from_lost_response`](../../../../backend/tests/test_aiwp_business_connection_refactor.py#L242)，重点核对确认次数、适配器写调用次数和回执数量。
