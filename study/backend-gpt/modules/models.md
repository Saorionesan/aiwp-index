# 从供应商连接到真实模型调用

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户新建个人连接，能在列表看到模型却无法用于周报。先分清四个名字。provider_code 指协议或供应商，connection_id 指一份归属明确的连接，profile 描述远端模型与能力，聊天使用的是可解析的模型引用。

## 管理面

[`service.py · start`](../../../../backend/app/aiwp/service.py#L52) 在 memory 平台库或缺少 session_factory 时直接返回。其余情况下建立同步引擎和验证服务，按 validation_concurrency 创建验证任务。[`gateway.py · effective_config_sync`](../../../../backend/app/aiwp/gateway.py#L48) 基于本次 principal 生成有效视图，留意同一 worker 内不同用户看到的模型可能不同。

1. [`router.py · create`](../../../../backend/app/aiwp/router.py#L90) 接收 `POST /api/aiwp/v1/connections` 的 ConnectionCreate，取 Principal，调用 [`repository.py · create_connection`](../../../../backend/app/aiwp/repository.py#L375) 后排入验证。201 的 ConnectionResponse 证明创建已返回，验证仍需单独观察。[`models.py · ConnectionRow`](../../../../backend/app/aiwp/persistence/models.py#L11) 记录 owner_id、owner_scope、revision，按 owner 与 idempotency_key 限制重复。凭据分到 [`models.py · SecretRow`](../../../../backend/app/aiwp/persistence/models.py#L34)，解析交给 [`secrets.py`](../../../../backend/app/aiwp/secrets.py) 和 [`bound_secrets.py`](../../../../backend/app/aiwp/bound_secrets.py)。
2. [`router.py · discover`](../../../../backend/app/aiwp/router.py#L114) 将 expected_revision 传到 [`validation.py · discover`](../../../../backend/app/aiwp/validation.py#L219)，再看 [`repository.py · apply_discovery`](../../../../backend/app/aiwp/repository.py#L622) 与 [`auto_enable.py · select_auto_enable_model_ids`](../../../../backend/app/aiwp/auto_enable.py#L384)。首次发现和后续刷新有不同启用预算。`POST /api/aiwp/v1/connections/{connection_id}/capability-tests` 返回 202，跟 validation-jobs 查完成状态。连接、Profile、验证任务的生命周期不同。
3. `GET /api/models` 走 [`models.py · list_models`](../../../../backend/app/gateway/routers/models.py#L112)，通过 effective_config 和 filter_model_catalog 形成 ModelsListResponse。[`models.py · ModelResponse`](../../../../backend/app/gateway/routers/models.py#L37) 区分 yaml、managed、aiwp，展示逻辑 name、实际 model、视觉与推理合同、owner_scope 和 usage_policy。[`managed_models.py`](../../../../backend/app/gateway/routers/managed_models.py) 是另一条托管入口，[`thread_settings.py · put`](../../../../backend/app/aiwp/thread_settings.py#L143) 保存线程偏好。

## 执行面

在 [`gateway.py · prepare_run_model`](../../../../backend/app/aiwp/gateway.py#L169) 停住，观察 selected、inherited、stored.model_ref、is_schedule 和 runtime.profiles 中的引用，不打印对象全量。显式选择优先。缺省时 [`model_selection.py · resolve_selection`](../../../../backend/app/aiwp/model_selection.py#L12) 的真实表达式为

```python
selected = stored.model_ref or agent_model or last_used_model(repository, principal) or default_model
```

由此可解释“改了 Agent 默认值仍用旧模型”。有线程绑定时先取线程模型。计划运行还走 [`model_selection.py · resolve_scheduled_model`](../../../../backend/app/aiwp/model_selection.py#L40) 与 shared_standard_fallback。个人交互策略不能直接沿用到后台。组织分派还核对指定名称、共享范围与 standard。没有有效候选可返回 422，请求 AIWP 模型但服务不可用可得到 503。

随后 [`gateway.py · ensure_model_allowed`](../../../../backend/app/aiwp/gateway.py#L67)、[`gateway.py · bind_model_invocation`](../../../../backend/app/aiwp/gateway.py#L92) 检查授权并绑定调用，再校验参数。[`runtime.py · create_model`](../../../../backend/app/aiwp/runtime.py#L161) 对受管引用检查调用上下文与合同，构造 ManagedChatModel。常规模型由 [`factory.py · create_chat_model`](../../../../backend/packages/harness/deerflow/models/factory.py#L433) 解析。[`gateway.py · remember_run_model`](../../../../backend/app/aiwp/gateway.py#L273) 与 [`repository.py · save_run_snapshot`](../../../../backend/app/aiwp/repository.py#L944) 保留运行快照，区分当时模型与当前默认值。

## 其他模型消费者

图片输入看 [`image_input.py`](../../../../backend/app/aiwp/image_input.py)、[`model_images.py · get_model_image`](../../../../backend/app/gateway/routers/model_images.py#L38) 和视觉中间件。嵌入与重排分别看 [`embedding_client.py`](../../../../backend/app/aiwp/embedding_client.py)、[`rerank_client.py`](../../../../backend/app/aiwp/rerank_client.py)，不能以聊天列表是否显示推断它们可用。标题、润色和建议属于辅助调用，查 [`gateway.py · prepare_helper_model`](../../../../backend/app/aiwp/gateway.py#L127)、[`input_polish.py`](../../../../backend/app/gateway/routers/input_polish.py) 与 [`suggestions.py`](../../../../backend/app/gateway/routers/suggestions.py)。

改参数或默认值要同步查看 [`test_aiwp_model_selection.py`](../../../../backend/tests/test_aiwp_model_selection.py)、[`test_aiwp_model_api.py`](../../../../backend/tests/test_aiwp_model_api.py)、[`test_aiwp_subscription_runtime.py`](../../../../backend/tests/test_aiwp_subscription_runtime.py) 和 [`test_aiwp_image_input.py`](../../../../backend/tests/test_aiwp_image_input.py)。

**要点**　先抓实际被选中的模型引用，再回查选择和授权。

**自测**　连接创建成功能说明所有发现的模型可用吗？不能，发现、启用、能力验证和本次调用策略还会筛选。

本章接口可按处理器查阅 [models](../appendices/http.md#gateway-routers-models) · [managed_models](../appendices/http.md#gateway-routers-managed-models) · [model_images](../appendices/http.md#gateway-routers-model-images) · [provider](../appendices/http.md#aiwp-router) · [thread_settings](../appendices/http.md#aiwp-thread-settings) · [input_polish](../appendices/http.md#gateway-routers-input-polish) · [suggestions](../appendices/http.md#gateway-routers-suggestions)。
