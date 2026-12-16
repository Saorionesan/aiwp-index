# 核心专题二：Runtime 执行、并发控制、流式桥接与状态持久化

> [← 上一册：Harness 装配与循环](./01-harness-agent-assembly-and-loop.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一册：Gateway 启动与 HTTP 管道 →](./03-gateway-lifecycle-and-http-pipeline.md)

在默认部署（`make dev`、Docker 开发/生产及 V4 宿主机生产部署）中，**Agent Runtime 并非独立微服务，而是直接嵌入在 FastAPI Gateway 进程内部**，源码集中在 [`backend/packages/harness/deerflow/runtime/`](../../../../backend/packages/harness/deerflow/runtime/)。

本册回答一个架构师最关心的问题：**当 HTTP 请求触发一次 Run 后，后台究竟是如何调度并发、隔离冲突、推送 SSE、落盘 Checkpoint、处理断线重连和进程崩溃的？**

---

## 1. Runtime 核心组件全景

```mermaid
flowchart LR
    HTTP["Gateway start_run()"] -->|1. create_or_reject| RM["RunManager<br/>(并发冲突/幂等/租约心跳/取消)"]
    HTTP -->|2. asyncio.create_task| W["worker.py::run_agent()<br/>(后台协程执行器)"]
    HTTP -->|3. subscribe| SB["StreamBridge<br/>(Memory / Redis Stream)"]
    W -->|绑定 Checkpointer & Store| Graph["LeadAgent CompiledStateGraph"]
    W -->|publish 增量/状态/自定义事件| SB
    W -->|记录结构化事件与用量| RJ["RunJournal -> RunEventStore"]
    W -->|读写状态经统一访问器| CSA["CheckpointStateAccessor<br/>(full / delta 兼容门禁)"]
    CSA --> CP[("LangGraph Checkpointer<br/>Memory / SQLite / Postgres")]
    RM --> RS[("RunStore / RunRepository<br/>runs 表 + 活跃唯一约束")]
    RJ --> ES[("RunEventStore<br/>memory / jsonl / db")]
    RJ --> MS[("MetricsStore<br/>runs.metrics_snapshot + auxiliary")]
```

- **进程内对象 vs 共享存储 vs 外部副作用**（排查故障和理解恢复语义的铁律）：
  1. **进程内对象**（重启即失）：`RunManager._records` 内存索引、`RunRecord.task`（`asyncio.Task`）、`RunRecord.abort_event`、`MemoryStreamBridge` 缓冲、`RunGuardrailState` 内存计数。
  2. **共享持久存储**（跨重启/跨实例保留）：`runs` / `threads_meta` / `run_events` 数据库表、LangGraph `Checkpointer` / `Store`、`RedisStreamBridge` 短期重放窗口、宿主机/共享卷上的线程文件与成果。
  3. **外部副作用**（**不受数据库事务或 Checkpoint 回滚控制**）：已发出的第三方 HTTP/MCP 写入请求、已发送的 IM 消息、已执行的外部数据库或沙箱外联操作。

---

## 2. `RunManager`：并发准入、幂等、取消、回滚与租约心跳

[`backend/packages/harness/deerflow/runtime/runs/manager.py`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L289-L2653) 是所有线程独占操作的总闸门。

### 2.1 六种线程独占操作与统一冲突约束

在 [`runtime/runs/schemas.py`](../../../../backend/packages/harness/deerflow/runtime/runs/schemas.py#L6-L32) 中定义了 `ThreadOperationKind`：

- `run`（普通/流式/后台 Agent 执行）
- `checkpoint_write`（手动更新图状态或 `POST /api/threads/{id}/compact` 上下文压缩）
- `artifact_write` / `artifact_archive`（成果在线编辑或打包归档）
- `branch`（从历史 Checkpoint 分叉新线程）
- `delete`（删除线程）

这六类操作共用数据库层面的**同线程活跃唯一性约束**与进程内 `RunManager` 协调（`reserve_thread_operation()`，L1911）。因此，当一条线程正在跑 Agent 时，试图同时删除线程、修改成果或手动压缩上下文，都会在数据库/准入层被稳定拦截（`409 Conflict`），防止多 Worker 竞态写坏 Checkpoint。

### 2.2 `create_or_reject()` 与多任务冲突策略

当同线程已有活跃 Run 时，客户端可通过 `multitask_strategy` 指定策略（[`manager.py::create_or_reject`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1562-L1910)）：

| 策略 | 行为 | 权限与副作用边界 |
| --- | --- | --- |
| `reject`（默认） | 直接抛 `ConflictError` → HTTP `409` | 最安全；不干扰在途 Run |
| `interrupt` | 触发旧 Run 取消（`action="interrupt"`），待旧 Run 进入终止/收尾后启动新 Run | `start_run()` 强制额外要求 **`runs:cancel`** 权限，防止仅有 `runs:create` 的 PAT 强停他人或已有任务 |
| `rollback` | 触发旧 Run 取消并在其 `finally` 阶段将 Checkpoint 恢复到旧 Run 启动前快照，再启动新 Run | 同样要求 `runs:cancel`；**关键警示**：回滚图状态**只能恢复 LangGraph 内存/对话历史，绝不能撤回已经发出的业务系统写入、外部 API 副作用或已同步的远端文件！** |

### 2.3 幂等复用（Idempotency）

- HTTP 入口将客户端 `Idempotency-Key` 规范化为 `http-run:{sha256(owner_id + \0 + thread_id + \0 + key)}`（[`thread_runs.py`](../../../../backend/app/gateway/routers/thread_runs.py#L101-L114)）。
- `create_or_reject()` 在数据库唯一约束冲突时查回已有记录，标记 `record.idempotency_reused = True`。
- `start_run()` 会二次核对本次请求的 `admission_intents`、`idempotency_request`（输入/恢复载荷摘要）、`assistant_id` 与 `conversation_references` 是否完全一致：一致则直接复用该 `RunRecord` 且**不重复启动后台 Worker**；不一致则抛 `409`。
- 扩展准入钩子 `admit_extension_policies(run_id)` 刻意只在**新准入 Run** 时执行（在 `create_or_reject` 锁内、落库之前），保证幂等重放不会重复冻结或重复扣减外部资源。

### 2.4 `RunStatus` 状态机、`stop_reason` 与终态判断

```mermaid
stateDiagram-v2
    [*] --> pending: create_or_reject 落库
    pending --> running: worker 调用 try_start()
    pending --> interrupted: 启动前被取消
    pending --> error: 启动/预检失败或 rollback
    running --> success: 图正常返回 (可附带 stop_reason / interrupt)
    running --> error: 未恢复异常 / LLM兜底失败 / 交付缺失 / rollback / 孤儿回收
    running --> interrupted: cancel(action="interrupt") 或进程停机 drain
    running --> timeout: 超时终态 (由具体调用路径决定)
```

> **如何正确判断“用户的工作做完了”？（面试与排障高频考点）**  
> 必须同时检查四个正交维度，绝不能只看 SSE `end` 帧或单一状态：
> 1. **流结束**：收到 SSE `event: end` 只表示事件流关闭（可能是正常结束、报错、取消或孤儿回收）。
> 2. **运行生命周期**：查 `GET /api/threads/{tid}/runs/{rid}` 的 `status`（`success` / `error` / `interrupted` / `timeout`）。
> 3. **停止原因与挂起中断**：检查 `stop_reason`（如 `loop_capped`、`recursion_capped`、`token_capped`、`orphan_recovered`）以及线程状态中是否还有未决的 `protected_interrupts`（如业务写确认卡、浏览器人工接管）或 `human_input` 澄清卡。
> 4. **业务结果与交付回执**：检查 `GET .../runs/{rid}/delivery`（`run.delivery` 交付回执）、实际业务表（如 `aiwp_business_operations.status`）以及目标评估 `goal_verdict`。

### 2.5 多实例租约心跳与孤儿回收（Lease & Orphan Recovery）

在单进程开发模式下，Gateway 启动时会把数据库中遗留的 `pending`/`running` 行直接标为 `error`（`stop_reason="orphan_recovered"`）。

在多进程/多实例模式下（需开启 `run_ownership.heartbeat_enabled: true`）：
- 每个 Gateway Worker 拥有唯一 `worker_id`（`manager.py::_generate_worker_id`），创建 Run 时写入 `owner_id` 与 `lease_expires_at`。
- 后台协程 `_heartbeat_loop()` 定期调用 `_renew_leases()` 续约本机仍在执行的 Run（包括 `terminal_commit_pending=True` 正在写最终回执的 Run，避免被同伴误回收）。
- 若某个进程崩溃导致租约超过 `lease_expires_at + grace_seconds` 仍未续约，存活节点在启动或周期对账（`_reconcile_orphans_periodic`）时仅回收**租约已过期**的遗留行，将其置为 `error` + `stop_reason="orphan_recovered"`，并在 `StreamBridge` 上发布 `end` 唤醒还在苦等的客户端。
- **重要边界**：普通聊天 Run 进程崩溃后**不会**自动从上次 Checkpoint 继续重跑，因为运行时无法判断崩溃前是否已经对外部产生不可逆副作用；具备断点续跑能力的是有独立状态机的持久子系统（定时任务、MCP 长任务、子任务批处理、语义编译作业、智能组织 Outbox 命令）。

---

## 3. `worker.py::run_agent()` 后台执行全流程

[`backend/packages/harness/deerflow/runtime/runs/worker.py::run_agent()`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993-L2748) 是每个 Run 后台协程任务的完整主体，其核心执行阶段如下：

1. **绑定运行上下文与 `RunJournal`**（L1129–1169）：设置 `current_journal`、`current_auxiliary`（连接 `MetricsStore`）与 `operation_cancel_signal` 三个 `ContextVar`；若有 `mcp_task_repo`，读取当前线程最多 20 条后台 MCP 任务投影注入 `graph_input["background_tasks"]`。
2. **等待前序收尾与原子启动**（L1190–1205）：调用 `wait_for_prior_finalizing()` 确保上一条被 `interrupt`/`rollback` 的 Run 完成收尾，随后调用 `run_manager.try_start(run_id)` 将状态从 `pending` 切换为 `running`。
3. **装配图与准备回滚点**：在专用装配线程池 [`run_assembly()`](../../../../backend/packages/harness/deerflow/utils/assembly_io.py#L18-L122) 中调用 `agent_factory(config)`（防止同步工具发现或 MCP 加载阻塞主事件循环）；绑定 `CheckpointStateAccessor` 并记录 `pre_run_checkpoint_id` 与 `pre_run_workspace_snapshot`（用于 `rollback` 与 `workspace_changes` 差异统计）。
4. **驱动 `agent.astream()` 流式循环**：
   - 将客户端请求的 `stream_mode` 经 `to_langgraph_stream_modes()` 转换（例如请求里的 `messages-tuple` 映射为 LangGraph 的 `messages` 模式，对外发 SSE 事件名统一为 `messages`）。
   - **文件工具参数增量批流**（`AssistantProtocolBuffer`，[`protocol_stream.py`](../../../../backend/packages/harness/deerflow/runtime/runs/protocol_stream.py)）：对于多模式 `messages-tuple` 消费者，将 `write_file` 和 `str_replace` 的高频逐字符增量按有界批次合并发送，遇到非消息帧时立即 flush，显著降低前端重渲染压力。
   - **子图命名空间隔离**：若启用 `stream_subgraphs=True`，子图帧会保留命名空间发为 `values|<ns>`（遵循 LangGraph Platform 协议），防止子 Agent 的状态快照覆盖主线程视图。
   - 同时通过 `RunJournal` 记录消息、工具、中间件与子任务事件（注意：调用 `restore_journal_tool_message()` 剥离知识中心等扩展注入的 `__deerflow_model_only_tool_content` 临时物理证据，防止敏感片段落库）。
5. **Goal 评估与受控续行**：若线程存在活跃 `/goal` 且符合 `should_continue_goal()` 条件，在当前 Run 内通过 `create_goal_evaluator_model()` 评估完成度，并在未超限且有进展时发起隐藏续行。
6. **确定性收尾（`finally` 守卫）**：
   - 检查产物交付（对比 `workspace_changes` 新产出与 `presented_paths`），持久化 `run.delivery` 回执（带短重试 `_persist_delivery_receipt`）。
   - 写回终态（`status`、`error`、`stop_reason`、`goal_verdict`、Token 用量与 `metrics_snapshot`），同步会话标题。
   - 通知扩展 `notify_task_stop`、发布 `bridge.publish_end(run_id)`、排期延迟清理流缓冲（`bridge.cleanup(run_id, delay=...)`）。
   - 清理运行期引用（`_release_run_scoped_references()`）并调度合并的周期 GC（`_schedule_terminal_cycle_collection()`，间隔 10 秒防 LangGraph 循环引用堆积内存）。

---

## 4. `StreamBridge`（Memory / Redis）与断线重连语义

HTTP SSE 连接和后台 `run_agent` 协程完全解耦，它们之间唯一的管道是 [`StreamBridge`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/base.py#L57-L127)：

| 实现类 | 适用拓扑 | 事件 ID 格式 | 重放窗口与 `StreamGap` 触发条件 |
| --- | --- | --- | --- |
| **`MemoryStreamBridge`** ([`memory.py`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/memory.py)) | 单进程开发/测试 | 单调递增整数字符串（`"1"`, `"2"`, ...） | 进程内内存列表；若客户端带 `Last-Event-ID` 超出保留或流已清理，返回 `StreamGap` |
| **`RedisStreamBridge`** ([`redis.py`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/redis.py)) | Docker 默认 / 多进程 / 多实例必需 | Redis Stream ID（`"<ms>-<seq>"`） | 基于 Redis `XADD MAXLEN ~` + `XREAD BLOCK`；如果 `Last-Event-ID` 小于当前流中最早保留的 ID，则判定丢帧并产出 `StreamGap` |

### 关键流式语义边界

1. **重连已有 Run ≠ 重新创建 Run**：
   - 创建新 Run：`POST /api/threads/{tid}/runs/stream`（或带相同 `Idempotency-Key` 复用）。
   - 断线重连/旁路观察：`GET /api/threads/{tid}/runs/{rid}/join` 或 `GET .../runs/{rid}/stream`，携带请求头 `Last-Event-ID: <id>`。
2. **`on_disconnect` 的精确触发条件**（[`services.py::sse_consumer`](../../../../backend/app/gateway/services.py#L2860-L2966)）：
   - 创建流默认 `on_disconnect="cancel"`（前端一般显式传 `"continue"` 保证刷新页面不杀后台任务）。
   - 只有当 **确实检测到客户端断开 + `apply_on_disconnect=True` + 未发过 `gap`/`end` + Run 仍处于 `pending`/`running` + `on_disconnect == cancel`** 时，才会取消 Run。
   - `/join` 和只读 `/stream` 传 `apply_on_disconnect=False`，**观察者断开绝不会误杀正在执行的 Run**。
3. **心跳与孤儿兜底**：`StreamBridge` 每隔 `heartbeat_interval` 发送 `HEARTBEAT_SENTINEL`（SSE 注释帧 `: heartbeat\n\n` 保活）；`sse_consumer` 收到心跳时会顺带检查是否触发了 `orphan_recovered`，若是则立即补发 `event: end` 退出，避免客户端永久挂死。
4. **收到 `event: gap` 怎么办**：`{"code": "stream_replay_gap", "recovery": "reload_durable_state"}` 明确告诉前端短期事件缓冲已滚出窗口，此时应改为调用 `GET /api/threads/{tid}/state` 和 `GET /api/threads/{tid}/runs/{rid}/events` 重建完整界面，**绝不能通过重新 `POST /runs/stream` 重跑工具**。

---

## 5. Checkpoint 双模式（`full` / `delta`）与 `CheckpointStateAccessor`

LangGraph `Checkpointer` 保存的是每一步图执行后的状态版本，支持历史浏览、分叉（`/branches`）、编辑重生成（`/edit-regenerate/prepare`）与受保护中断恢复。

项目在 [`runtime/checkpoint_mode.py`](../../../../backend/packages/harness/deerflow/runtime/checkpoint_mode.py) 与 [`runtime/checkpoint_state.py`](../../../../backend/packages/harness/deerflow/runtime/checkpoint_state.py#L114-L211) 实现了两种消息频道持久化格式：

| 模式 | 存储机制 | 读写约束与兼容性 |
| --- | --- | --- |
| **`full`**（默认） | 每个 Checkpoint 存完整 `messages` 列表 | 读写简单；长对话多步执行时存储膨胀较快 |
| **`delta`** | 利用 `langgraph.channels.DeltaChannel` 存增量写操作 + 周期全量快照，外挂 `CachedHistorySaver`（Memory 或 Redis 缓存历史物化结果） | 底层 `channel_values.messages` 只有哨兵而非完整列表；**进程一旦以 `full` 启动，遇到 `delta` 线程会 fail-closed 抛 `CheckpointModeMismatchError`（HTTP 409）**；所有共享同一数据库的多实例必须保持完全一致的模式与快照周期 |

**开发铁律**：任何业务或路由代码读写线程状态时，**必须经由 `CheckpointStateAccessor`**（如 `build_thread_checkpoint_state_accessor(request, thread_id)`），严禁绕过它直接调用 `checkpointer.aget_tuple()` 读取 `messages`；批量覆盖状态（如回滚、手动上下文压缩）统一经由 `build_state_mutation_graph()` 编译的单节点空操作图写入，确保不遗漏自定义 Middleware 的频道，也不会意外调度新的 Agent 节点。

---

## 6. `RunJournal`、`RunEventStore` 与 `ConversationMetrics`

为了区分“给模型看的短期工作上下文”与“给用户和运维看的完整历史/用量账本”，Runtime 维护两条独立的事实通道：

1. **运行事件（[`RunJournal`](../../../../backend/packages/harness/deerflow/runtime/journal.py) → [`RunEventStore`](../../../../backend/packages/harness/deerflow/runtime/events/store/)）**：
   - 支持 `memory`（`config.example.yaml` 默认值！）、`jsonl` 和 `db`（`run_events` + `run_event_thread_seq` 表，多进程强制要求 `db`）三种后端。
   - **初学者常见坑**：即便 `database.backend: sqlite`，只要 `run_events.backend` 仍是 `memory`，重启后 `runs` 表记录还在，但细粒度运行事件会消失。
2. **对话指标（[`MetricsStore`](../../../../backend/packages/harness/deerflow/runtime/metrics/store.py)）**：
   - 将每个 Run 的模型/工具/子 Agent 用量与校准后上下文快照聚合写入宿主 `runs.metrics_snapshot` 与 `runs.token_usage_by_model`，并将独立辅助调用（如标题、追问建议、输入润色）记入 `auxiliary_model_usage` 表。
   - AIWP 的 `/api/aiwp/v1/threads/{tid}/metrics` 等 4 个指标接口通过 `CONVERSATION_METRICS_RESOLVER_KEY` 以只读 `REPEATABLE READ` 事务直接投影 `MetricsStore`，**零重复计量、零双写账本**。
