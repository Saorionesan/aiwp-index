# 从请求标识追到用量、反馈和业务证据

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户反馈“一次提问扣了多次用量”。先确认一次提问经过多少模型调用、有没有工具回合、重试或子任务，再看每个指标按什么范围统计。

## 沿标识定位

1. [`trace_middleware.py · __call__`](../../../../backend/app/gateway/trace_middleware.py#L45) 对 HTTP 请求读入或生成 `X-Trace-Id`，在 http.response.start 写回。[`trace_context.py · request_trace_context`](../../../../backend/packages/harness/deerflow/trace_context.py#L139) 管理上下文。响应开始后即使流途中失败，也不能再发一个新的响应头。重连可有新的 trace_id，查原执行仍用 run_id。
2. 从 Content-Location 或 metadata 取得 thread_id、run_id。[`thread_runs.py · get_run`](../../../../backend/app/gateway/routers/thread_runs.py#L1246) 查状态和错误，再看 [`thread_runs.py · list_run_events`](../../../../backend/app/gateway/routers/thread_runs.py#L1817)。[`journal.py · on_chat_model_start`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L500)、[`journal.py · on_llm_end`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L561)、[`journal.py · on_llm_error`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L732) 与 [`journal.py · on_tool_end`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L813) 记录不同阶段。回调的子调用 UUID 与平台 Run UUID 要按父子关系核对，工具结果用 tool_call_id 配对。
3. [`model.py · RunRow`](../../../../backend/packages/harness/deerflow/persistence/run/model.py#L13) 有总 token、输入输出、调用次数、主 Agent、子 Agent、中间件和按模型统计。[`run_event.py`](../../../../backend/packages/harness/deerflow/persistence/models/run_event.py) 区分 run_events 与线程序列。[`thread_runs.py · thread_token_usage`](../../../../backend/app/gateway/routers/thread_runs.py#L1880) 和 [`console.py · console_usage`](../../../../backend/app/gateway/routers/console.py#L446) 的统计范围不同。事件为内存实现时，重启后总量还在并不能证明还能重放所有细项。
4. `GET /api/aiwp/v1/threads/{thread_id}/metrics` → [`router.py · summary`](../../../../backend/app/aiwp/conversation_metrics/router.py#L52) → [`conversation_metrics.py · bind_reader`](../../../../backend/app/gateway/conversation_metrics.py#L157) → [`store.py · MetricsStore`](../../../../backend/packages/harness/deerflow/runtime/metrics/store.py#L47)。按需选择 include_active、model_limit 和游标。再沿 turn_id 查 [`router.py · attempts`](../../../../backend/app/aiwp/conversation_metrics/router.py#L69)。用户变化可得到 409 identity_changed，无权、资源缺失和存储不可用见 [`router.py · MetricsRoute`](../../../../backend/app/aiwp/conversation_metrics/router.py#L14)。
5. 工单、分析、知识检索分别用 operation_id 或 execution_id、query_id、search_id 回到业务记录。举例，[`operations.py · get`](../../../../backend/app/aiwp/business/operations.py#L376) 返回的视图有 audit，[`retrieval.py · trace`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L362) 查的是检索过程。工具输出和业务证据不能互相替代。

## 记录的范围

[`factory.py · build_tracing_callbacks`](../../../../backend/packages/harness/deerflow/tracing/factory.py#L61) 按配置创建外部追踪回调。[`run_policy.py · RunPolicyBundle`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L29) 可能禁止外发。日志按 [`logging_config.py`](../../../../backend/packages/harness/deerflow/logging_config.py) 和启动方式查找，本地入口在 [`serve.sh`](../../../../scripts/serve.sh)，宿主容器重定向看 [`docker-compose.yml`](../../../deploy/docker-compose.yml)。诊断建议只提取时间、标识、状态、耗时和错误码。

`PUT /api/threads/{thread_id}/runs/{run_id}/feedback` → [`feedback.py · upsert_feedback`](../../../../backend/app/gateway/routers/feedback.py#L64)，校验评分为 +1 或 -1，核对 Run 所在线程，按当前用户提交 [`反馈仓储`](../../../../backend/packages/harness/deerflow/persistence/feedback)。评分非法返回 400，关联错误可返回 404。评分不会直接改写已发布业务语义。修改指标或反馈时读 [`test_trace_middleware.py`](../../../../backend/tests/test_trace_middleware.py)、[`test_conversation_metrics.py`](../../../../backend/tests/test_conversation_metrics.py)、[`test_thread_token_usage.py`](../../../../backend/tests/test_thread_token_usage.py)、[`test_feedback.py`](../../../../backend/tests/test_feedback.py)。

**要点**　trace 帮助查请求，Run 帮助查执行，外部结果由对应业务凭据和记录证明。

**自测**　页面只有一次提交，模型调用数为什么会大于一？工具返回后还要再请求模型，辅助调用、子任务或尝试记录也需按分类核对。

本章接口可按处理器查阅 [console](../appendices/http.md#gateway-routers-console) · [feedback](../appendices/http.md#gateway-routers-feedback) · [conversation_metrics](../appendices/http.md#aiwp-conversation-metrics-router)。
