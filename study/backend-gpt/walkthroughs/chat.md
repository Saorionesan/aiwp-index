# 在 IDE 跟完一次聊天

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

目标是在不依赖付费模型的条件下读懂创建、执行、消费和恢复四步。用隔离开发环境中的已有线程、可用的本地模型或已有测试替身。下文的 `u-demo`、`th-demo` 和 `run-1` 是便于比对的别名，真实 Run 使用服务端返回的 UUID。示例未实际发出。

## 先从浏览器确认入口

打开网络面板，先查创建线程请求，再查 runs/stream。[`提交点`](../../../../frontend/src/core/threads/hooks.ts#L3132) 使用 buildThreadSubmitMessages 和 buildRunContext。[`客户端包装`](../../../../frontend/src/core/api/api-client.ts#L486) 调 [`流选项处理`](../../../../frontend/src/core/api/stream-mode.ts#L88)，删除 streamResumable 和 values，合并 messages-tuple、updates、custom 等增量模式。[`请求可接受的模式`](../../../../backend/packages/harness/deerflow/runtime/stream_modes.py#L7) 与返回事件名字是两套词汇。

```http
POST /api/langgraph/threads/th-demo/runs/stream HTTP/1.1
Content-Type: application/json
Idempotency-Key: demo-run-1

{"assistant_id":"lead_agent","input":{"messages":[{"role":"user","content":"列出工作区文件"}]},"stream_mode":["messages-tuple","updates","custom"],"on_disconnect":"continue","multitask_strategy":"reject"}
```

这是便于重连和去重演练的最小变体，认证上下文省略。手动加了幂等键和 continue，不能据此推断所有 UI 请求都使用它们。[`代理`](../../../../docker/nginx/nginx.local.conf#L95) 把路径改为 `/api/threads/th-demo/runs/stream`。

```mermaid
sequenceDiagram
    participant C as 浏览器
    participant H as stream_run
    participant M as RunManager
    participant W as Worker
    participant B as StreamBridge
    participant S as sse_consumer
    C->>H: POST 新消息
    H->>M: start_run 内接纳
    M-->>H: pending 记录
    H-)W: create_task
    H-->>C: StreamingResponse 响应头
    par 计算
        W->>M: try_start
        W->>B: metadata
        W->>W: 装配并消费 astream
        W->>B: 消息与更新
        W->>M: 竞争终态
        W->>B: 结束通知
    and 订阅
        S->>B: subscribe
        B-->>S: 按游标逐条取
        S-->>C: SSE 帧直到结束或断开
    end
```

图把 start_run 画在路由一侧，真实响应由 ASGI 驱动消费生成器。create_task 以后两个协程可以交错，metadata 可能早于浏览器收到响应头。图中先后顺序只约束同一条执行线。

## 断点脚本

在 IDE 用 backend 作为工作目录，解释器选择已有的项目虚拟环境。根据 [`模块命令`](../../../../backend/Makefile) 配置 Python 模块 `uvicorn`，参数 `app.gateway.app:app --host 127.0.0.1 --port 8001`，建议单进程调试。已有 Gateway 时附加该进程，避免端口冲突。先确认配置指向隔离数据，启动可能触发建表。只读源码时也能按下表逐个跳转。

|停在哪里|预期能观察到什么|怎样跳到下一处|
|---|---|---|
|[`auth_middleware.py · dispatch`](../../../../backend/app/gateway/auth_middleware.py#L92)|路径已重写，当前用户来自服务端|过滤请求路径，跳过探针与其他请求|
|[`thread_runs.py · stream_run`](../../../../backend/app/gateway/routers/thread_runs.py#L982)|thread_id、body.input 和 on_disconnect|跟入 start_run，记录 request.app.state 上共用的桥与 manager|
|[`services.py · admit_extension_policies`](../../../../backend/app/gateway/services.py#L2484)|有策略贡献时看 actor、知识与数据意图|若未装扩展会跳过，直接停 manager|
|[`manager.py · _admit_thread_operation`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1638)|新 UUID、线程冲突、幂等复用及实际 store|若复用就不等新 Worker，记录旧 run_id|
|[`主任务创建`](../../../../backend/app/gateway/services.py#L2637)|`record.status=pending` 是常规新建快照|在运行前设好后续断点，继续执行，避免只对当前 HTTP 栈 Step Into|
|[`services.py · run_after_metadata`](../../../../backend/app/gateway/services.py#L2302)|metadata_task 和 abort_task 竞速|观察元数据是否成功，继续到 try_start|
|[`worker.py · run_agent`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993)|`record.run_id` 相同，发布 metadata|看 agent_factory 与 config，跟入异步装配|
|[`agent.py · _assemble_lead_agent`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L993)|最终模型名、final_tools、bound_middlewares|确认 ls 是否在工具视图中，继续到图的流循环|
|[`tools.py · ls_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2586)|仅在模型选择该工具时命中，核对虚拟路径和运行身份|返回后看同一 tool_call_id 的 ToolMessage，若未选则检查真实模型输出|
|[`worker.py · _publish_stream_item`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L3651) 与 [`services.py · sse_consumer`](../../../../backend/app/gateway/services.py#L2860)|发布方与消费方用同一 run_id，entry.id 为游标|查看浏览器 EventStream 和 [`前端回调`](../../../../frontend/src/core/threads/hooks.ts#L2284)|
|[`收尾`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1791)|对比 stop_reason、取消标记与最终 status|复查 Run、状态、事件，不从最后一帧推断成功|

## 检查结果

以下只截取格式示例。真实游标由桥产生。内存桥的 [`memory.py · _next_id`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/memory.py#L48) 使用毫秒时间和从零开始的序号，metadata 后可以穿插多种事件。

```text
event: metadata
data: {"run_id":"run-1","thread_id":"th-demo"}
id: 1797408000000-0

: heartbeat

event: end
data: null

```

创建时记录 `Content-Location: /api/threads/th-demo/runs/run-1`。随后在相同身份下读 `GET /api/threads/th-demo/runs/run-1`、`GET /api/threads/th-demo/state` 和 `GET /api/threads/th-demo/runs/run-1/events`。前者看运行结果，中间看图状态，后者看事件明细。检查 UI 的 [`更新`](../../../../frontend/src/core/threads/hooks.ts#L2301)、[`自定义事件`](../../../../frontend/src/core/threads/hooks.ts#L2348)、[`收尾`](../../../../frontend/src/core/threads/hooks.ts#L2512)。

断线后用原 run_id 观察 `GET /api/threads/th-demo/runs/run-1/stream`，带最后收到的 Last-Event-ID。[`gap 恢复`](../../../../frontend/src/core/api/api-client.ts#L360) 校验关联，发自定义控制事件，取 getState，必要时补回输入，再用保留尾游标 rejoin。[`thread_runs.py · cancel_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1258) 是主动取消路径。对比 [`test_gateway_services.py · test_sse_consumer_emits_gap_without_cancelling_run`](../../../../backend/tests/test_gateway_services.py#L92)、[`test_thread_run_idempotency.py`](../../../../backend/tests/test_thread_run_idempotency.py) 与 [断线条件](../core/runtime.md)。

**验收练习**　把首次请求和重试的幂等键设为同一值，只改正文。沿 [`冲突分支`](../../../../backend/app/gateway/services.py#L2605) 确认为什么返回 409。测试时使用隔离替身，避免触发实际模型。
