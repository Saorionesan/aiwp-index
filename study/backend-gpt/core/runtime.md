# 一条消息的三条执行线

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

在 `stream_run` 返回处打断点，往往看不到任何模型输出。要跟到答案，得切到另一个协程。先记录 `thread_id` 与 `record.run_id`，然后在 IDE 的异步任务列表按这两个值过滤。

## 接纳与执行

|位置|输入和动作|留下的状态与下一跳|
|---|---|---|
|[`thread_runs.py · stream_run`](../../../../backend/app/gateway/routers/thread_runs.py#L982) → [`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914)|解析 [`run_models.py · RunCreateRequest`](../../../../backend/app/gateway/run_models.py#L29)，取 bridge 和 manager，给幂等键加请求范围|尚无 SSE 帧。缺权限、线程或无效参数可在此之前终止|
|[`services.py · normalize_input`](../../../../backend/app/gateway/services.py#L565)、[`services.py · inject_authenticated_user_context`](../../../../backend/app/gateway/services.py#L898)|把消息或命令转换成图输入，处理外来字段。服务端设置真实身份|区分图输入、可持久化副本、可见 metadata，避免请求密钥随 Run 接口返回|
|[`services.py · build_run_config`](../../../../backend/app/gateway/services.py#L1093) → [`services.py · apply_checkpoint_to_run_config`](../../../../backend/app/gateway/services.py#L1621)|选工厂、限制递归、应用指定检查点、恢复知识范围|结合 Agent、模型与项目上下文。继续看 [`模型准备调用`](../../../../backend/app/gateway/services.py#L2167)|
|[`services.py · admit_extension_policies`](../../../../backend/app/gateway/services.py#L2484) → [`run_policy.py · prepare_run_policies`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L79)|闭包在 manager 接纳阶段被调用，可读 checkpoint、中断和声明的业务意图|构造本轮策略。拒绝会转换为 HTTP 错误，prepare 不能提前执行 SQL 分析或外部业务操作|
|[`manager.py · create_or_reject`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1562) → [`manager.py · _admit_thread_operation`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1638)|分配 UUID，按线程协调本机在途记录、持久仓储与策略|返回新 pending 或已存在的记录。冲突和复用由不同分支处理|
|[`复用判断`](../../../../backend/app/gateway/services.py#L2579)|比较输入、assistant、引用和策略等|相同请求直接返回原记录，差异返回 409。后端不支持所需幂等协议时可返回 503|
|[`挂接主任务`](../../../../backend/app/gateway/services.py#L2637)|对 `scoped_run_after_metadata(record)` 创建 Task|启动失败关闭协程并 `fail_start_if_pending`。返回记录后请求端才能构造流响应|
|[`services.py · run_after_metadata`](../../../../backend/app/gateway/services.py#L2302)|并行等线程元数据初始化与 abort 信号，处理取消、计划工具、策略 committed、模型记录|这个闭包虽然定义在前，两个子 Task 都在主任务运行后才出现。失败可直接结束 pending|
|[`worker.py · run_agent`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993) → [`manager.py · try_start`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L945)|等同线程前次 finalizing，竞争开始权，执行 started 回调|成功开始才继续准备快照、发布 metadata、装配与运行图|
|[`worker.py · _stream_once`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1527) → [`worker.py · _publish_stream_item`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L3651)|按单模式或多模式消费 `agent.astream`，区分命名空间、消息和更新|桥上发布实时内容，[`journal.py · RunJournal`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L300) 记录另一份事件证据|
|[`终态竞争`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1791)|检查取消、交付与异常。最终收取工作区变化、事件、标题等|独立结束流和回收资源。外层 [`services.py · scoped_run_after_metadata`](../../../../backend/app/gateway/services.py#L2609) 在收尾调用策略 finished|

真实代码节选，来自 [`任务附着点`](../../../../backend/app/gateway/services.py#L2630)，省略了异常分支的后半段。

```python
worker = scoped_run_after_metadata(record)
try:
    record.task = asyncio.create_task(worker)
except Exception as exc:
    worker.close()
    ...
```

调用 async def 先得到协程对象，`create_task` 把它排进当前事件循环。`await` 让当前协程在等待时交出执行机会。这里没有每条消息一个 OS 线程的承诺。`asyncio.to_thread` 才是常见的同步阻塞工作转移点。题目中的“第一个后台任务”专指承担本次新 Run 的 Worker，启动预热、请求内部库任务与复用旧 Run 都不在此定义内。

## 多个进程能否同时读到空闲

进程锁只能协调自己的内存，因此还要看 SQL。[`sql.py · create_thread_operation_atomic`](../../../../backend/packages/harness/deerflow/persistence/run/sql.py#L875) 在会话中执行 admission_guard。提供幂等键时查询并锁定已有记录，interrupt 或 rollback 路径还会检查其他 Worker 的租约。新行以 pending 入库，提交失败时再按冲突类型区分重试和拒绝。[`活动唯一索引`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L85) 只约束同 thread_id 的 pending 和 running，另有 uq_runs_idempotency_key 约束请求键。[`thread_runs.py · _scope_http_run_idempotency_key`](../../../../backend/app/gateway/routers/thread_runs.py#L101) 为 HTTP 键添加调用范围。不能用“先查一次列表为空”代替这些步骤。

[`sql.py · start_run`](../../../../backend/packages/harness/deerflow/persistence/run/sql.py#L361) 把 pending 转为 running，[`sql.py · update_run_completion`](../../../../backend/packages/harness/deerflow/persistence/run/sql.py#L486) 处理终态写回。[`sql.py · list_inflight_with_expired_lease`](../../../../backend/packages/harness/deerflow/persistence/run/sql.py#L849) 定位过期执行。对于内存后端，去看 [`memory.py`](../../../../backend/packages/harness/deerflow/runtime/runs/store/memory.py)，上述 SQL 并发保证不能跨进程套用。

## 冲突、取消和恢复

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> running: try_start
    pending --> error: 启动失败或恢复
    pending --> interrupted: 启动前取消
    running --> interrupted: 取消被处理
    running --> error: 运行或交付失败
    running --> success: 正常交付
```

图只画主路径。[`schemas.py · RunStatus`](../../../../backend/packages/harness/deerflow/runtime/runs/schemas.py#L17) 还声明 `timeout`，不能看到一个工具超时就把 Run 归到这个枚举。`finalizing`、`abort_event`、`ownership_lost` 都要另看，`queued` 属于计划发生记录。收到澄清消息、图中断或待确认业务请求也不能据此添加新的 Run 状态。

- 并发默认 `reject`。`interrupt` 与 `rollback` 针对旧执行申请中止，遇到非 Run 型互斥操作仍会冲突。看 [`schemas.py · ThreadOperationKind`](../../../../backend/packages/harness/deerflow/runtime/runs/schemas.py#L6)，文件写、归档、分支、删除和检查点写也可能占住线程。确认是否是同键重试后再决定是否允许打断。
- [`thread_runs.py · cancel_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1258) 和 [`manager.py · cancel`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1368) 传递取消意图，[`worker.py · _finish_cancellation`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1082) 区分动作。`rollback` 跟到 [`worker.py · _rollback_to_pre_run_checkpoint`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L2935) 核对能否恢复之前的图状态。业务库、远端工单、已发送的通知均有独立提交点，不能靠回退消息撤销。
- 跨进程只能通过可共享仓储和桥协调。本机 `record.task` 不可序列化。[`deps.py · langgraph_runtime`](../../../../backend/app/gateway/deps.py#L567) 启动时调用 [`manager.py · reconcile_orphaned_inflight_runs`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1969)，对符合过期条件的旧执行收尾，更新错误和流清理。这个恢复动作没有从头重发用户写请求。
- 再次提问、从 `checkpoint_id` 继续和 `command.resume` 分属不同输入，见 [`services.py · _run_idempotency_request`](../../../../backend/app/gateway/services.py#L688)。有受保护中断时还会核对当前 head 与恢复意图。先取状态确认要继续哪个中断，勿把普通消息重发当确认。

## 事件消费

[`StreamBridge 契约`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/base.py) 按 run_id 发布和订阅。[`services.py · sse_consumer`](../../../../backend/app/gateway/services.py#L2860) 是异步生成器，`async for` 等下一条，`yield` 把一帧交给 StreamingResponse。网络等待发生在消费端，Worker 不必等浏览器渲染再继续。[`services.py · format_sse`](../../../../backend/app/gateway/services.py#L207) 将数据 JSON 化，可选附加事件 ID，帧以空行分隔。

|看到什么|怎样解释|下一步|
|---|---|---|
|`Content-Location`|服务已返回本次运行资源地址，可能复用|取 run_id，与 metadata 对齐|
|`: heartbeat`|注释心跳|只表示保持流或等待恢复判定|
|`messages`、`values`、`updates`|按所选模式返回的不同投影|区分片段、快照和节点更新，避免把相同内容拼接两次|
|`gap` 和 `stream_replay_gap`|游标不在可重放窗口，或重试命中已消失的终态流|按 `reload_durable_state` 重新读取 Run、消息、检查点，事件存储若为内存也有丢失边界|
|`end`|本次流有终止信号，缺失的终态流也可能直接结束|读 RunResponse.status，再读业务执行记录|
|无终止帧就断开|网络断开、取消或桥异常|先查旧 Run，再考虑重连，不盲目新建|

请求的 `messages-tuple` 由 [`stream_modes.py · to_langgraph_stream_modes`](../../../../backend/packages/harness/deerflow/runtime/stream_modes.py#L43) 转成图的 messages 模式，[`worker.py · _lg_mode_to_sse_event`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L3373) 保留这个事件名。未指定模式时公共规范化逻辑回到 values。[`worker.py · _publish_stream_item`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L3651) 会给子图事件保留命名空间，根级 custom 另进子 Agent 事件缓冲。比较 SDK 请求和网络帧时先做这一步映射。

收尾时 [`publish_end`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L2111) 在 journal.close 之前，之后还有清理和延时回收。[`memory.py · publish_end`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/memory.py#L119) 设置 ended 并通知等待者。流结束后立即查到的事件可能尚在收尾，持久后端和尾批写入都要确认。

重连先看 [`thread_runs.py · join_existing_run_stream`](../../../../backend/app/gateway/routers/thread_runs.py#L1447)、[`thread_runs.py · _stream_existing_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1354) 和 [`thread_runs.py · join_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1319)。已有流使用 `Last-Event-ID` 传入订阅游标，单独的 POST 观察与带动作路径需按端点校验。join 明确关闭断开取消。创建流默认 `on_disconnect=cancel`，只有实际断开、仍在执行、本地拥有且未发 gap 或终止信号等条件同时成立，才会请求取消。`continue` 允许后台继续。`stream_resumable=true` 不是这里的重连协议，见请求 Schema。观察另一 Worker 的活跃记录却只配进程内桥时，创建流复用分支会返回 409。

对照 [`test_thread_run_idempotency.py`](../../../../backend/tests/test_thread_run_idempotency.py)、[`test_run_manager.py`](../../../../backend/tests/test_run_manager.py)、[`test_stream_bridge.py`](../../../../backend/tests/test_stream_bridge.py)、[`test_run_worker_rollback.py`](../../../../backend/tests/test_run_worker_rollback.py)、[`test_gateway_run_recovery.py`](../../../../backend/tests/test_gateway_run_recovery.py)。动手路线在 [IDE 跟读](../walkthroughs/chat.md)。
