# 实战案例一：一次普通流式对话全链路 + IDE 断点跟读教程

> [← 返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [核心专题二：Runtime 与流式](../core/02-runtime-execution-and-streaming.md) ｜ [核心专题三：Gateway 管道](../core/03-gateway-lifecycle-and-http-pipeline.md) ｜ [下一篇：工单查/写与定时汇总 →](./02-business-read-write-and-schedule.md)

本篇不仅是标准流式对话的完整源码追踪，也是一份可直接照着在 VS Code / PyCharm 中执行的 **“8 断点跟读教程”**。所有 ID 均为虚构示例 ID（仅用于教学与本地模拟，非真实环境抓包）：
- 虚构用户：`u_demo_chen`（员工小陈，角色 `user`，有效 Web 会话 Cookie `access_token`）
- 虚构会话：`t_demo_001`（由 `POST /api/threads` 创建，已落库 `threads_meta`）
- 虚构运行：`r_demo_001`（本次 `POST /api/threads/t_demo_001/runs/stream` 分配）
- 虚构链路号：`tr_demo_9001`（由 `TraceMiddleware` 生成并写入 `X-Trace-Id`）

---

## 1. 前置条件与简化输入

- **前置条件**：
  1. Gateway 运行在 `http://localhost:8001`（前端与 Nginx 运行在 `2026`），`config.yaml` 配置了有效模型（如 `deepseek-chat` 或 AIWP `aiwp_demo_model_01`）。
  2. 用户 `u_demo_chen` 已登录持有 `access_token` Cookie 与 `csrf_token` Cookie，并已创建会话 `t_demo_001`。
- **简化请求示意**（前端发向 Nginx `/api/langgraph/threads/t_demo_001/runs/stream`，Nginx 重写为 Gateway 原生 `/api/threads/t_demo_001/runs/stream`）：

```http
POST /api/threads/t_demo_001/runs/stream HTTP/1.1
Cookie: access_token=<JWT>; csrf_token=<CSRF_SECRET>
X-CSRF-Token: <CSRF_SECRET>
Idempotency-Key: msg-turn-001
Content-Type: application/json
```

```json
{
  "assistant_id": "lead_agent",
  "input": {
    "messages": [
      { "role": "user", "content": "请帮我总结 Python asyncio.create_task 和 Java CompletableFuture 的三个核心区别。" }
    ]
  },
  "context": {
    "mode": "auto",
    "thinking_enabled": false
  },
  "stream_mode": ["messages-tuple", "values", "custom"],
  "on_disconnect": "continue",
  "multitask_strategy": "reject"
}
```

---

## 2. 端到端时序图

```mermaid
sequenceDiagram
    participant UI as 前端浏览器
    participant MW as HTTP Middleware<br/>(Trace/CSRF/Auth)
    participant RT as thread_runs.py::stream_run
    participant SR as services.py::start_run
    participant RM as RunManager
    participant WK as Task: run_after_metadata<br/>-> worker.py::run_agent
    participant AG as assemble_lead_agent<br/>+ LangGraph
    participant SB as StreamBridge

    UI->>MW: POST /api/threads/t_demo_001/runs/stream
    MW->>MW: [BP1] Trace -> CSRF -> Auth 设 user_context
    MW->>RT: 进入 stream_run()
    RT->>RT: [BP2] RunCreateRequest 校验 + @require_permission(runs:create, owner_check=True)
    RT->>SR: start_run(request, "t_demo_001", body, idempotency_key="http-run:...")
    SR->>SR: [BP3] 清洗不可信通道/上下文 + 注入可信身份 + prepare_run_model
    SR->>RM: [BP4] create_or_reject(admit_extension_policies=...)
    RM-->>SR: 落库 RunRecord(r_demo_001, status=pending)
    SR->>WK: [BP5] asyncio.create_task(scoped_run_after_metadata) (零 await 间隔!)
    SR-->>RT: 返回 RunRecord
    RT->>SB: [BP6] StreamingResponse(sse_consumer(bridge, record))
    WK->>AG: [BP7] run_agent() -> try_start -> run_assembly(assemble_lead_agent)
    AG->>AG: astream(): Middleware 洋葱 -> LLM 增量吐字
    loop 流式生成
        WK->>SB: publish("messages", [chunk_dict, meta])
        SB-->>UI: SSE data 帧
    end
    WK->>RM: [BP8] 写终态 success + delivery 回执 + MetricsStore
    WK->>SB: publish_end("r_demo_001")
    SB-->>UI: event: end\ndata: null
```

---

## 3. IDE 8 断点逐站跟读教程

在本地 IDE（VS Code `launch.json` 附加到 `uvicorn app.gateway.app:app` 或单步跑 pytest `test_thread_runs_stream`）中按顺序打下这 8 个断点：

| 断点 | 精确文件与行号 | 为什么停在这里 | 调试器里重点观察的变量 | 放行后为何跳到下一处 |
| --- | --- | --- | --- | --- |
| **BP1** | [`backend/app/gateway/auth_middleware.py:92`](../../../../backend/app/gateway/auth_middleware.py#L92) (`AuthMiddleware.dispatch`) | 验证请求已过 `TraceMiddleware` 与 `CSRFMiddleware`，准备建立全链路用户身份 | `path`（确认是 `/api/threads/t_demo_001/runs/stream`）、`auth_source`（应为 `"session"`）、`request.state.user.id`（`u_demo_chen`）、`request.state.auth.permissions` | `await call_next(request)` 将请求移交 FastAPI 路由匹配器 |
| **BP2** | [`backend/app/gateway/routers/thread_runs.py:980`](../../../../backend/app/gateway/routers/thread_runs.py#L980) (`stream_run`) | 确认请求体通过 Pydantic 严格校验且线程归属校验通过 | `thread_id`、`body.multitask_strategy`（`"reject"`）、`body.on_disconnect`（`"continue"`）、计算出的 `scoped_idempotency_key`（`"http-run:..."`） | 调用 `await start_run(...)` 进入核心准入服务 |
| **BP3** | [`backend/app/gateway/services.py:2100`](../../../../backend/app/gateway/services.py#L2100)（`start_run` 规范化与模型解析段） | 观察不可信输入如何被清洗，以及 AIWP 如何为本 Run 准备独立模型视图 | `normalized_input["messages"]`（确认外部 system 被拒）、`config["context"]`（确认 `user_id` 由服务端覆盖）、`aiwp_model_runtime`（若开启 AIWP） | 校验完所有输入与模型，进入线程锁与持久化准入 |
| **BP4** | [`backend/packages/harness/deerflow/runtime/runs/manager.py:1562`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1562) (`RunManager.create_or_reject`) | **核心并发关口**：验证同线程无冲突、幂等不重复、扩展准入策略在锁内落库前冻结 | `thread_id`、`multitask_strategy`、`admit_extension_policies` 返回的 `RunPolicyBundle`、落库返回的 `record.run_id`（`r_demo_001`）与 `record.status`（`pending`） | 准入落库成功，返回 `start_run()` 立即派发后台任务 |
| **BP5** | [`backend/app/gateway/services.py:2635`](../../../../backend/app/gateway/services.py#L2635)（`asyncio.create_task` 派发点） | **核心解耦点**：亲眼看到“第一个后台任务是在这里创建的”，且它与 `create_or_reject` 之间没有 `await` | `record.task`（新创建的 `asyncio.Task`）、绑定的 `app_config` 与 `memory_policy` ContextVar | `start_run` 返回 `record` 给 `stream_run`，此时后台协程已在事件循环就绪队列中 |
| **BP6** | [`backend/app/gateway/services.py:2860`](../../../../backend/app/gateway/services.py#L2860) (`sse_consumer`) | 观察 HTTP 连接如何转型为 SSE 消费端并从 `StreamBridge` 读帧 | `last_event_id`（首次为 `None`）、`apply_on_disconnect`（`True`）、`bridge` 类型（`MemoryStreamBridge` 或 `RedisStreamBridge`） | `async for entry in bridge.subscribe(...)` 挂起等待后台 Worker 生产事件 |
| **BP7** | [`backend/packages/harness/deerflow/runtime/runs/worker.py:993`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993) (`run_agent`) 与 [`agent.py:878`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L878) (`assemble_lead_agent`) | 观察后台 Worker 启动 Run、在装配线程池构建 LangGraph 图并开始 `agent.astream()` | `start_outcome`（`RunStartOutcome.started`）、`lg_modes`（`messages-tuple` 已映射为 `messages`）、`bound_middlewares` 长度与末尾 `ClarificationMiddleware`、`effective_model` | 图执行产出的每个 token 增量经 `bridge.publish()` 唤醒 BP6 推给前端 |
| **BP8** | [`backend/packages/harness/deerflow/runtime/runs/worker.py`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py)（`finally` 收尾与 `publish_end` 段） | 观察终态落库、交付回执、事件流封口和内存引用释放 | `record.status`（`RunStatus.success`）、`stop_reason`（`None`）、`delivery_content`、`journal.metrics`（Token 统计） | `bridge.publish_end("r_demo_001")` 触发 BP6 输出 `event: end`，HTTP 连接关闭 |

---

## 4. 关键数据快照（脱敏示意）

### 4.1 前端实际收到的 SSE 帧序列（简化示意）

```text
id: 1
event: metadata
data: {"run_id": "r_demo_001", "attempt": 1}

id: 2
event: messages
data: [{"id": "ai_msg_001", "type": "AIMessageChunk", "content": "1. 调度模型不同：Python asyncio.create_task 运行在单线程协作式事件循环上……"}, {"langgraph_node": "model"}]

id: 3
event: values
data: {"messages": [{"id": "u_msg_001", "type": "human", "content": "..."}, {"id": "ai_msg_001", "type": "ai", "content": "..."}], "title": "asyncio 与 CompletableFuture 区别", "artifacts": []}

event: end
data: null
```

### 4.2 结束后如何核对最终结果（三处事实源交叉核验）

1. **查 Run 状态与停止原因**：`GET /api/threads/t_demo_001/runs/r_demo_001` → 确认 `status == "success"`、`error == null`、`stop_reason == null`。
2. **查图持久状态**：`GET /api/threads/t_demo_001/state` → 确认 `values.messages` 已包含完整的 `HumanMessage` + `AIMessage`，`values.title` 已由 `TitleMiddleware` 异步补齐。
3. **查用量与事件**：`GET /api/aiwp/v1/threads/t_demo_001/metrics`（或 `GET /api/threads/t_demo_001/runs/r_demo_001/events`）→ 核对实际输入/输出 Token 数与模型引用一致。

---

## 5. 常见异常分支对照

| 异常场景 | 触发位置 | HTTP / SSE 表现 | 持久化与恢复行为 |
| --- | --- | --- | --- |
| **同线程连发两条消息（并发冲突）** | BP4 `RunManager.create_or_reject()` | 第 2 条返回 `409 Conflict`（因 `multitask_strategy="reject"`） | 第 1 条 `r_demo_001` 不受任何影响 |
| **相同 `Idempotency-Key` 弱网重试** | BP4 + `start_run` 复用校验 | 复用 `r_demo_001` 且**不新建 Worker**；若原流缓冲已过期则 `sse_consumer` 发 `event: gap` | 零重复扣费、零重复调用 LLM |
| **前端中途刷新浏览器断开连接** | BP6 `sse_consumer` `finally` | 因为请求传 `on_disconnect="continue"`，**后台 Worker 继续跑完** | 页面刷新后用 `GET .../runs/r_demo_001/join` + `Last-Event-ID` 无缝续接；若换 `on_disconnect="cancel"` 则会触发 `run_mgr.cancel()` 置为 `interrupted` |
| **模型 API 突然 503 耗尽重试** | `LLMErrorHandlingMiddleware` → BP8 Worker | 推送含 `deerflow_error_fallback=True` 的友好兜底消息后发 `event: end` | Worker 识别本 Run 新产生的兜底标记，将 `runs.status` 落库为 `error` 而非 `success` |

**本地离线验证参考**：`cd backend && PYTHONPATH=. uv run pytest tests/test_run_manager.py tests/test_stream_bridge.py tests/test_gateway_services.py -q`（无需外网与真实模型）。
