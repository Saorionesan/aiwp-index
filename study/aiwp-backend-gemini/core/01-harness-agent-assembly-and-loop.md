# 核心专题一：Harness 内部机制——主 Agent 装配、模型工具循环与 Middleware 链

> [← 返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一册：Runtime 执行与流式架构 →](./02-runtime-execution-and-streaming.md) ｜ [术语与 Java 对照](../appendices/03-glossary-and-java-mapping.md)

**DeerFlow Harness**（包名 `deerflow-harness` `2.1.0`，代码位于 [`backend/packages/harness/deerflow/`](../../../../backend/packages/harness/deerflow/)）是整个 AIWP 后端的**核心智能体运行框架**。它只关心“如何把配置、模型、提示词、工具、Skill、记忆、沙箱、权限与保护逻辑组装成一个可执行的 LangGraph 图”，**不知道 HTTP Request、Cookie、FastAPI 或任何 AIWP 业务表**。

用 Java/Spring Boot 类比：如果把 `app/gateway/` 看作 Web Controller 层，那么 `deerflow` 就是一套完全独立、可单独发包的 **Core Engine SDK**；AIWP 业务模块则像通过 SPI（`deerflow-extension-api`）挂到核心引擎上的业务插件。

---

## 1. 对象生命周期：哪些启动时建，哪些按 Run 建

读懂 Harness 的第一步是分清对象存活时间（对应 Spring 的 Singleton Bean vs Request-Scoped Bean）：

| 生命周期层级 | 代表对象 | 创建位置 | 是否缓存 / 释放时机 |
| --- | --- | --- | --- |
| **进程级单例（Startup-only）** | `LoadedExtensions`、SQLAlchemy `Engine`、`Checkpointer`/`Store`、`StreamBridge`、`SandboxProvider` 单例、`SubagentExecutionCapacity` | `create_app()` 与 `deps.py::langgraph_runtime()` | 进程内复用；Gateway `lifespan` 关闭阶段逆序 `close()` / `dispose()` |
| **进程级热重载缓存** | `AppConfig`（按文件签名重读）、`ExtensionsConfig`、Enabled Skills 提示词 LRU、MCP 工具缓存 (`get_cached_mcp_tools`)、模型限流桶 (`RequestAdmission`) | `get_app_config()`、`prompt.py`、`mcp/cache.py` | 修改 `config.yaml` 或 `extensions_config.json` 后自动失效或通过重置标记跨副本失效；重启前基础设施快照仍保留启动版本 |
| **会话 / 线程级状态（持久化）** | `ThreadState`（Checkpoint 频道）、沙箱容器租约 (`SandboxProvider.acquire`)、用户 Skill 投影目录 (`skills_view/`) | `ThreadDataMiddleware`、`SandboxMiddleware`、LangGraph `Checkpointer` | 跨多次 Run 持久化；沙箱在 `after_agent` 归还/按 Provider 池策略复用或回收 |
| **单次 Run 级对象** | `LeadAgentAssembly`（编译后的 `CompiledStateGraph`）、`DataRunCapability` / `BusinessRun` 等 `RunPolicyBundle`、每 Run 独立的 `AppConfig` 副本（挂 `_host_model_runtime`）、`RunJournal` | `services.py::start_run()` → `worker.py::run_agent()` → `assemble_lead_agent()` | 每次 Run 装配（或 `DeerFlowClient` 内按配置键缓存）；Run 结束后在 `worker.py::_release_run_scoped_references()` 显式清除引用 |
| **单次模型调用级（瞬态）** | `ManagedChatModel` 内的短生命周期 `ChatOpenAI`/`CredentialTransport`、视图图片 Base64 消息、业务上下文/知识证据物理注入内容 | `wrap_model_call` / `awrap_model_call`、`app/aiwp/runtime.py::_native()` | **绝不写入 Checkpoint**；物理 HTTP 响应结束后立即释放 |

---

## 2. 主 Agent 如何从配置变成可执行对象

### 2.1 两套入口：`assemble_lead_agent` vs `make_lead_agent`

在 [`backend/packages/harness/deerflow/agents/lead_agent/agent.py`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L873-L916) 中有两个密切相关但分工清晰的入口函数：

```python
# 真实源码摘录（简化）：backend/packages/harness/deerflow/agents/lead_agent/agent.py:873-916
def make_lead_agent(config: RunnableConfig) -> CompiledStateGraph:
    return assemble_lead_agent(config).graph

def assemble_lead_agent(
    config: RunnableConfig,
    *,
    app_config: AppConfig | None = None,
) -> LeadAgentAssembly:
    runtime_config = _get_runtime_config(config)
    runtime_app_config = app_config or runtime_config.get("app_config") or get_app_config()
    mode = freeze_checkpoint_channel_mode(runtime_app_config.database.checkpoint_channel_mode)
    inject_checkpoint_mode(config, mode)
    return _assemble_lead_agent(config, app_config=runtime_app_config)
```

- **输入**：`config`（LangGraph `RunnableConfig` 字典，含 `configurable`、`context`、`metadata`、`callbacks`）与可选的 `app_config`（AIWP 会在单次 Run 中传入挂载了当前用户可见模型视图的独立副本）。
- **输出**：`assemble_lead_agent()` 返回冻结数据类 `LeadAgentAssembly(graph, descriptor, effective_model)`，供嵌入式 Gateway Worker 直接拿到最终模型名与装配描述符；`make_lead_agent()` 只返回裸 `CompiledStateGraph`，兼容 [`backend/langgraph.json`](../../../../backend/langgraph.json)（LangGraph Studio 入口）。
- **副作用**：首次调用会锁定进程级 `checkpoint_channel_mode`（`full` 或 `delta`）与快照间隔，并在 `config` 中注入内部模式标记。

> **Python 语法速解（给 Java 开发者）**：参数列表里的单独 `*`（如 `*, app_config=None`）表示其后的参数必须以**关键字参数**形式传入（类似 Java Builder 强制具名传参），防止位置参数错位。

### 2.2 `_assemble_lead_agent()` 11 步装配流水线

真正干活的是 [`_assemble_lead_agent()`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L993-L1501)，下面清晰标出 **AIWP 代码 / DeerFlow Harness 代码 / 第三方框架** 的分工：

```mermaid
flowchart TD
    Cfg["1. 合并 configurable + context<br/>解析用户身份、模式、RunInteractionPolicy"] --> Role{"是否携带扩展<br/>RuntimeAgentProfile?"}
    Role -->|是| Synth["合成 runtime-role AgentConfig<br/>(例如智能组织岗位配置)"]
    Role -->|否| Custom["读取自定义 Agent 配置或默认 Lead"]
    Synth --> SkillAuth["2. Layer-1 Skill 授权过滤<br/>resolve_skill_authorization"]
    Custom --> SkillAuth
    SkillAuth --> ModelSel["3. 解析模型与思考契约<br/>请求 > Agent配置 > 默认值<br/>检查 model:use 权限"]
    ModelSel --> Trace["4. 绑定根级 Tracing 回调<br/>LangSmith / Langfuse v4"]
    Trace --> ChatModel["5. create_chat_model(attach_tracing=False)<br/>若为 aiwp_* 则委托 HostModelRuntime"]
    ChatModel --> Tools["6. get_available_tools()<br/>配置工具 + 内置 + MCP + ACP + Plugin"]
    Tools --> ToolAuth["7. Layer-1 工具授权 + Deferred tool_search<br/>+ McpRoutingMiddleware"]
    ToolAuth --> MW["8. build_middlewares() -> compose_with_extensions()<br/>-> install_request_compaction() -> RecursionBudget"]
    MW --> Prompt["9. apply_prompt_template()<br/>渲染静态 System Prompt + 校验 declared tools"]
    Prompt --> Create["10. langchain.agents.create_agent()<br/>编译 LangGraph CompiledStateGraph"]
    Create --> Obs["11. 构建 AgentAssemblyDescriptor<br/>通知扩展装配观察者"]
```

- **箭头含义**：顺序数据装配流；其中第 5 步在遇到 `aiwp_*` 模型时会通过 `AppConfig._host_model_runtime`（`PrivateAttr`）回调 `app/aiwp/runtime.py::RuntimeView.create_model()`；第 8 步会把 AIWP 扩展注册的 Middleware（如 Data Agent、Business Center、Knowledge Center、Browser Handoff、Organization）按 `Placement` 锚点织入核心链。
- **代码归属划分**：
  - **第三方框架（`langchain==1.3.14` / `langgraph==1.2.9`）**：提供 `create_agent()`、`AgentState`、`AgentMiddleware` 生命周期调度、`StateGraph`/`Pregel` 执行引擎、`ToolNode` 参数路由、`Checkpointer` 序列化。
  - **DeerFlow Harness（`deerflow.*`）**：负责整个 11 步装配器、41 个核心 Middleware、工具与 Skill 发现/扫描/投影、`ThreadState` 与 Reducer、模型工厂与提供商补丁、Run 调度与流桥接、扩展框架。
  - **AIWP 业务代码（`app/aiwp.*`）**：不直接改写装配主循环，而是通过 `HostModelRuntime`、`RunAdmissionPolicy`、`MiddlewarePlacement`、`RuntimeAgentProfile` 等公开契约参与模型创建、工具过滤、提示词/上下文注入与权限门禁。

> **关键不变量**：在 [`agent.py:3-23`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L3-L23) 明确规定，**所有在图内部调用 `create_chat_model()` 的地方必须传 `attach_tracing=False`**（因为根级回调已在第 4 步挂到 `config["callbacks"]`，否则会在 LangSmith/Langfuse 里产生重复或分裂的 Trace 树）。

### 2.3 模型工厂 `create_chat_model()` 与 `HostModelRuntime` 解耦设计

[`models/factory.py::create_chat_model()`](../../../../backend/packages/harness/deerflow/models/factory.py#L433-L657) 是创建 `BaseChatModel` 的唯一入口：

1. 校验 `call_purpose ∈ {"foreground", "background"}`（标题生成、记忆提取等后台调用标记为 `"background"`，禁止借用用户的个人交互套餐）。
2. 检查 `getattr(config, "_host_model_runtime", None)`：若存在宿主运行时，先调 `resolve_name(name)` 解析历史别名，若 `handles(name)` 返回 `True`（如所有 `aiwp_<32hex>` 模型引用），则**完整委派**给 `host_runtime.create_model(...)` 并返回。这样 Harness 无需 `import app.aiwp` 就能使用完整的 AIWP 供应商管理与加密凭据体系。
3. 对于 YAML 静态模型，使用 [`reflection/resolvers.py::resolve_class()`](../../../../backend/packages/harness/deerflow/reflection/resolvers.py#L73-L95) 动态加载 `module:ClassName`（内置多种厂商补丁类：`ClaudeChatModel`、`CodexChatModel`、`VllmChatModel`、`MindIEChatModel`、`PatchedChatOpenAI`、`PatchedChatDeepSeek`、`PatchedChatMiniMax`、`PatchedChatMiMo`、`PatchedChatStepFun`）。
4. 合并 `model_overrides` 与统一思考契约（[`models/reasoning.py`](../../../../backend/packages/harness/deerflow/models/reasoning.py#L105-L187) 的 `ReasoningContract` / `EffortContract`，适配 `openai_extra_body`、`anthropic`、`vllm_chat_template`、`ollama` 等方言）。
5. 为 `BaseChatOpenAI` 子类注入默认 `stream_chunk_timeout=240.0` 与 `stream_usage=True`；挂载 `RequestAdmission` 限流器时强制 SDK `max_retries=0`，确保外层重试必经统一限流与鉴权。

---

## 3. 模型与工具循环：一次真实工具调用如何流转

理解 Agent 执行最关键的一步，是破除“大模型自己读了文件或查了数据库”的错觉：**模型只输出结构化的 JSON 意图（`tool_calls`），真正的权限校验、Python 函数执行和结果拼装全部发生在后端循环里**。

```mermaid
sequenceDiagram
    participant Loop as LangGraph Pregel 循环
    participant MW as Agent Middleware 链
    participant LLM as BaseChatModel (模型服务)
    participant TN as ToolNode + 工具函数
    participant CP as Checkpointer

    Loop->>MW: 1. before_model (正向 0 -> N-1)
    MW->>LLM: 2. wrap_model_call 请求阶段 (0 -> N-1)<br/>注入日期/记忆/持久上下文/物理证据/筛选工具Schema
    LLM-->>MW: 返回 AIMessage(tool_calls=[{id:"call_1", name:"read_file", args:{...}}])
    MW-->>Loop: 3. wrap_model_call 响应阶段 (N-1 -> 0) + after_model (逆向 N-1 -> 0)<br/>检查安全/长度/循环/Token预算/澄清独占
    Loop->>CP: 保存本 super-step Checkpoint
    Loop->>MW: 4. wrap_tool_call 前置检查 (0 -> N-1)<br/>Receipt -> Handle解析 -> Authz -> Guardrail -> Audit -> ReadBeforeWrite -> Skill策略
    MW->>TN: 5. 校验参数 Pydantic Schema 并执行工具 Python 函数
    TN-->>MW: 返回结果或抛出异常
    MW-->>Loop: 6. wrap_tool_call 收尾 (N-1 -> 0)<br/>ToolErrorHandling转消息 -> ToolResultSanitization防注入 -> ToolOutputBudget外置过长文本
    Loop->>CP: 写入 ToolMessage(tool_call_id="call_1") 到 ThreadState.messages
    Loop->>MW: 7. 再次进入下一轮 before_model -> 模型基于 ToolMessage 决定继续调工具或输出最终回答
```

### 一轮带工具调用的 `messages` 变化示例（简化示意）

假设用户问：“帮我看看 `outputs/summary.md` 第一行是什么。”

1. **输入状态**：`[HumanMessage(id="m1", content="帮我看看 outputs/summary.md 第一行是什么")]`
2. **第 1 次模型调用后**（新增 `AIMessage`）：
   - `AIMessage(id="m2", content="", tool_calls=[{"id": "call_01", "name": "read_file", "args": {"path": "/mnt/user-data/outputs/summary.md", "start_line": 1, "end_line": 5}}])`
   - 此时后端进入 `ToolNode`，依次经过 `wrap_tool_call` 各层权限与路径校验，执行 [`sandbox/tools.py::read_file_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py)。
3. **工具执行后**（新增 `ToolMessage`）：
   - `ToolMessage(tool_call_id="call_01", name="read_file", content="1: # Q3 销售汇总报告", additional_kwargs={"deerflow_tool_receipt": {...}, "deerflow_tool_meta": {...}})`
   - 注意：`tool_call_id="call_01"` 是把请求和结果配对的唯一纽带；若上一次运行意外中断导致 `AIMessage` 有 `call_01` 却缺 `ToolMessage`，下次调用模型前会由 [`DanglingToolCallMiddleware`](../../../../backend/packages/harness/deerflow/agents/middlewares/dangling_tool_call_middleware.py) 自动修补占位，避免 LLM API 报 400 协议错。
4. **第 2 次模型调用后**（不再包含 `tool_calls`，循环自然结束）：
   - `AIMessage(id="m3", content="该文件第一行标题为：`# Q3 销售汇总报告`。", tool_calls=[])`

### 正常结束、异常、取消、等待输入与预算耗尽的区别

| 退出场景 | 触发位置 | 图执行行为 | 写入的 Run 状态 / `stop_reason` |
| --- | --- | --- | --- |
| **正常结束** | 模型返回不含 `tool_calls` 的 `AIMessage` | Pregel 离开循环，依次执行逆向 `after_agent` | `status="success"`，`stop_reason=None` |
| **澄清卡片（等待用户输入）** | 模型调用 `ask_clarification`（或组织 `org_request_human_input`） | `ClarificationMiddleware` 丢弃同轮兄弟工具调用，构造 `artifact.human_input`，返回 `Command(goto=END)` 直接结束本轮 | `status="success"`（但 UI 根据 `human_input` 渲染待回复卡片，非最终任务完成） |
| **受保护中断（如业务写确认 / 浏览器人工接管 / 组织委派）** | `BusinessTools` / `BrowserHandoffMiddleware` / `OrgCollaboration` 调用 LangGraph `interrupt(locator)` | 图在当前 Checkpoint 挂起，`snapshot.interrupts` 保留受保护定位器；后续必须通过可信服务端校验后以 `Command(resume=...)` 恢复 | `status="success"`（存在未决 `protected_interrupts`，等待外部动作恢复） |
| **预算 / 限制触顶** | `RecursionBudgetMiddleware`（步数）、`LoopDetectionMiddleware`（死循环）、`TokenBudgetMiddleware`（Token）、`SubagentLimitMiddleware`（子任务）、`ModelLengthFinishReasonMiddleware`、`SafetyFinishReasonMiddleware` | 剥离 `tool_calls` 或进入Tool-less收尾轮，让模型给出总结而非直接抛崩（注：智能组织 Token 超限抛 `_OrgBudgetExceeded` 冒泡终止） | 通常 `status="success"`，但带明确 `stop_reason`（`recursion_capped` / `loop_capped` / `token_capped` / `subagent_limit_capped` / `model_length_capped` / `safety_capped`） |
| **工具内部报错** | 工具抛出非 `GraphBubbleUp` 异常 | `ToolErrorHandlingMiddleware` 捕获并转为 `ToolMessage(status="error")` 交回模型纠错 | 循环继续，除非触发连续失败上限或停滞阻断 (`ToolProgressMiddleware`) |
| **LLM 致命错误** | `LLMErrorHandlingMiddleware` 重试耗尽或遇不可重试 `ModelAccessError`/`AdmissionError` | 写入 `deerflow_error_fallback=True` 的兜底回复；Worker 识别此标记（排除旧 Run 遗留） | `status="error"` |
| **外部取消 / 回滚** | `RunManager.cancel(run_id, action="interrupt"\|"rollback")` | 设置 `abort_event` + 取消 asyncio Task；`rollback` 额外把 Checkpoint 回退到 Run 前快照 | `interrupt -> status="interrupted"`；`rollback -> status="error"` (`"Rolled back by user"`) |

---

## 4. `ThreadState` 状态模型与 Reducer 机制

在 LangGraph 中，**State（状态）**不是普通每次全量覆盖的 `dict`，每个字段都绑定了 **Channel（频道）和 Reducer（合并函数）**。[`backend/packages/harness/deerflow/agents/thread_state.py`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L374-L534) 定义了 `ThreadState`（继承自 `langchain.agents.AgentState`），共包含 **20 个公开字段 + 1 个私有托管字段**，其中 12 个字段使用自定义 Reducer（`THREAD_STATE_REDUCER_FIELDS`）：

| 字段名 | 类型 / 存储方式 | Reducer 行为 | 核心用途与上限 |
| --- | --- | --- | --- |
| `messages` | `full` 模式 `list[AnyMessage]`；`delta` 模式 `DeltaChannel` | `add_messages` / `merge_message_writes`（按 ID 合并、支持 `RemoveMessage` 与 `REMOVE_ALL_MESSAGES`） | 对话消息历史；`delta` 模式通过增量日志 + 周期快照避免每步重复全量持久化 |
| `sandbox` | `{"sandbox_id": str \| None}` | `merge_sandbox`（幂等；若试图覆盖为不同非空 ID 则抛 `ValueError`） | 当前线程绑定的沙箱 ID |
| `thread_data` | `{workspace_path, uploads_path, outputs_path}` | 末值覆盖（无 Reducer） | 宿主机路径元数据，由 `ThreadDataMiddleware` 写入，客户端禁止篡改 |
| `title` | `str \| None` | 末值覆盖 | `TitleMiddleware` 自动生成的会话标题 |
| `artifacts` | `list[str]` | `merge_artifacts`（保序去重合并） | 通过 `present_files` 正式交付给用户的虚拟路径列表 |
| `todos` | `list \| None` | `merge_todos`（`None` 保留旧值，非 `None` 整表替换） | 计划模式 `write_todos` 任务清单 |
| `goal` | `GoalState \| None` | `merge_goal`（`None` 保留旧值） | `/goal` 会话级目标与续行计数状态 |
| `uploaded_files` | `list[dict] \| None` | 末值覆盖 | 本轮上传文件元数据（`UploadsMiddleware` 写入） |
| `viewed_images` | `dict[str, ViewedImageData]` | `merge_viewed_images`（`{}` 清空；上限 **32** 条 LRU） | 已查看图片的轻量元数据（路径、SHA-256、MIME，**不存 Base64 字节**） |
| `promoted` | `{catalog_hash, names}` | `merge_promoted`（同 hash 合并去重；hash 变化则清空旧名称） | 通过 `tool_search` / `McpRouting` 已提升的延迟 MCP 工具名 |
| `delegations` | `list[DelegationEntry]` | `merge_delegations`（按 `(run_id, id)` 合并，终态不可倒退，上限 **50** 条） | 子 Agent 委派账本（含 `receipt_verdict`/`acceptance_verdict`） |
| `skill_context` | `list[SkillEntry]` | `merge_skill_context`（按 `path` 去重刷新、剥离正文只留引用，上限 **8** 条） | 已读取激活的 Skill 元信息引用 |
| `tool_artifacts` | `list[ArtifactEntry]` | `merge_tool_artifacts`（支持 `trim_to` 裁剪，硬上限 **1000** 条） | 工具长输出的短句柄映射（供 `ArtifactResolutionMiddleware` 解析） |
| `tool_artifact_processed` | `list[str]` | `merge_artifacts` | 已扫描提取句柄的 `tool_call_id` 列表 |
| `task_notes` | `dict \| None` | `TaskNotesChannel`（`None` 删除单键；上限 **8** 条 × **750** 字，最多 4 条 `source_id`） | `task_continuity` 模式下模型自主维护的工作笔记 |
| `task_history` | `dict \| None` | 末值覆盖 | 指向线程级 SQLite FTS5 压缩归档批次的指针（最多 64 批） |
| `summary_text` | `str \| None` | 末值覆盖 | 上下文压缩后保留的持久对话摘要 |
| `memory_protected_summary` | `bool` | 末值覆盖 | 服务器字段：摘要中是否包含受隐私保护（禁止写入长期记忆）的内容 |
| `memory_protected_message_ids` | `list[str]` | 末值覆盖 | 服务器字段：禁止沉淀进长期记忆的消息 ID 列表 |
| `background_tasks` | `list[BackgroundTaskState]` | 末值覆盖 | 当前线程 MCP 后台长任务的有界状态投影（最多 20 条） |
| `recursion_remaining_steps` *(私有)* | `RemainingStepsManager` | LangGraph 托管值 | `RecursionBudgetMiddleware` 私有状态，计算剩余 super-step 步数 |

---

## 5. 执行模式、Plan、Goal 与多维度限制

### 5.1 执行模式（`auto` / `collaborative`）的分层归属

初学者容易在 Harness 里找 `auto` / `collaborative` 枚举——实际上它们在 **Gateway 层**（[`backend/app/gateway/execution_modes.py`](../../../../backend/app/gateway/execution_modes.py#L5-L31)）就被翻译成了 Harness 的原子布尔开关：

- `auto`（兼容旧 `direct` / `plan` / `flash` / `thinking` / `pro`） → `is_plan_mode=True, subagent_enabled=False`
- `collaborative`（兼容旧 `ultra`） → `is_plan_mode=True, subagent_enabled=True`
- `thinking_enabled` 与 `reasoning_effort` 与模式解耦独立传递（仅旧模式名在缺失思考开关时推导默认值：`flash -> False`，`thinking/pro/ultra -> True`）。

Harness 内部另维护 **`RunInteractionMode`**（[`agents/interaction_policy.py`](../../../../backend/packages/harness/deerflow/agents/interaction_policy.py#L13-L182)）：优先级为 `显式 interaction_mode > non_interactive (scheduled) > github 渠道 (webhook) > disable_clarification (autonomous) > interactive`。非交互模式会自动剥离 `ask_clarification` 工具并切换提示词为“自主按最低风险推进”。

### 5.2 保护与限制矩阵

- **`RecursionBudgetMiddleware`**（[`recursion_budget_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/recursion_budget_middleware.py#L149-L367)）：基于最终含扩展的 Middleware 链精确算出单轮步数 `_turn_steps` 与退出步数 `_exit_steps`；剩余 `<=4` 轮提醒、进入交付窗口时若存在未呈交输出文件则**只开放 `present_files` 工具**、最后一轮剥离全部工具强制文本收尾（`recursion_capped`）。
- **`LoopDetectionMiddleware`**（[`loop_detection_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/loop_detection_middleware.py#L294-L1095)）：默认启用；20 步滑动窗口内相同工具调用集出现 3 次警告、5 次硬停；单工具频次 30 次警告、50 次硬停；另含软收敛提醒（如 `view_image` 4 次、视觉编辑循环 3 次）。
- **`TokenBudgetMiddleware`**（[`token_budget_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/token_budget_middleware.py#L78-L390)）：主 Agent 默认关闭（配置 `token_budget.enabled: true` 开启，默认 200k Token）；80% 注入警告、100% 剥离工具调用并记 `token_capped`。当智能组织启用自有 BIGINT 任务预算时，会通过 `RunPolicy.host_token_budget_allowed=False` 关闭此宿主预算，避免双重拦截。
- **`ToolReceiptMiddleware`**（[`tool_receipt_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/tool_receipt_middleware.py#L45-L187)）：为每次工具返回打上防伪造哈希回执（`deerflow_tool_receipt`），用于验证子 Agent 或汇报是否真实引用了工具结果。
- **`TaskContinuity`**（[`agents/task_continuity/`](../../../../backend/packages/harness/deerflow/agents/task_continuity/)）：默认关闭；开启后在上下文压缩时将旧消息归档到线程本地 SQLite FTS5（`history.sqlite`，上限 128 MiB），并提供 `task_note`、`history_search`、`history_read` 三个检索工具。

---

## 6. Agent Middleware 全景：注册顺序 vs 真实执行顺序

### 6.1 证据边界：为什么不能把注册表当成线性流水线

LangChain `create_agent`（已针对锁定的 **`langchain==1.3.14`** 核验）对不同钩子采用**不同方向**的调度语义（类似 Spring Interceptor 的 `preHandle` 正序、`postHandle` 逆序，以及 Servlet Filter 的洋葱包裹模型）：

- **`before_agent` / `before_model`**：**正序**（`0 -> N-1`），先注册的先执行。
- **`wrap_model_call` / `wrap_tool_call`**：**洋葱模型**（`0` 是最外层；进入请求 `0 -> N-1`，返回响应 `N-1 -> 0`）。
- **`after_model` / `after_agent`**：**逆序**（`N-1 -> 0`），**最后注册的最先执行**！

正因为 `after_model` 是逆序的，你会在源码中看到 `ClarificationMiddleware` 永远被放在列表**最末尾**（索引 47）——这恰恰是为了让它在模型刚返回时**第一个**运行 `after_model`，第一时间丢弃 `ask_clarification` 旁边的多余工具调用；而 `SafetyFinishReasonMiddleware`、`ModelLengthFinishReasonMiddleware`、`TerminalResponseMiddleware` 紧随其前，同样是为了按“安全审查 → 长度截断 → 兜底空回复 → 预算/循环/子任务限流”的精确优先级处理模型输出！

### 6.2 主 Agent 最终注册顺序与扩展注入锚点（索引 0 = 最外层）

主 Agent 链经过四步组装：[`build_lead_runtime_middlewares()`](../../../../backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py#L346-L565) → [`build_middlewares()`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L500-L848) → [`compose_with_extensions()`](../../../../backend/packages/harness/deerflow/extensions/stack.py#L134-L170)（织入 `Placement.*` 扩展并校验 [`ordering.py`](../../../../backend/packages/harness/deerflow/extensions/ordering.py#L36-L127) 硬顺序约束）→ `install_request_compaction()` 与 `RecursionBudgetMiddleware` 定位插入。

| 位置 | Middleware / 扩展锚点 | 启用条件 | 主要钩子 | 核心职责与短路/副作用 |
| --- | --- | --- | --- | --- |
| **0** | `RequestCompactionMiddleware` | `summarization.enabled` | `(a)wrap_model_call` | 捕获最内层 `ContextCompactionGate` 抛出的 `_CompactionRequired`，强触发一次摘要压缩并重新跑完中间所有转换层（每调用最多 1 次） |
| *锚点* | *扩展 `Placement.TOOL_VISIBLE`* | 扩展贡献 | — | 工具外层可见位（最外层工具包装） |
| **1** | `InputSanitizationMiddleware` | 始终 | `(a)wrap_model_call` | 给用户输入加 `BEGIN/END USER INPUT` 边界并中和伪造标签，保留 `original_user_content` |
| **2** | `KnowledgeScopeMiddleware` | 始终 | `before_agent`, `wrap_model/tool` | 投影旧版 v1 知识范围，若 `disabled` 则隐藏并阻断 `knowledge_search` |
| **3** | `ToolOutputBudgetMiddleware` | 始终 | `wrap_tool/model` | 超长工具结果落盘 `.tool-results` 并返回摘要+句柄；模型请求中裁剪已被覆盖的旧写工具入参 |
| **4** | `ToolResultSanitizationMiddleware` | 始终 | `(a)wrap_tool_call` | 中和远程网页抓取工具与全部 MCP 工具返回值中的提示词注入标签 |
| **5** | `PiiRedactionMiddleware` | `pii_redaction.enabled`（默认关） | `wrap_model/tool` | 确定性正则脱敏用户输入与远程工具结果 |
| **6** | `MemoryWritePolicyMiddleware` | 始终 | 全 5 钩子 | 当 `RunPolicy.memory_write_allowed=False`（如数据分析/知识中心/组织 Run）时标记受保护消息 ID，阻断泄入长期记忆 |
| **7** | `ThreadDataMiddleware` | 始终 | `before_agent` | 准备用户/线程宿主机目录并写入 `state["thread_data"]` |
| **8** | `UploadsMiddleware` | 仅 Lead | `(a)before_agent` | 校验本轮上传文件，写入 `state["uploaded_files"]` 并注入 `<current_uploads>` 摘要 |
| **9** | `SandboxMiddleware` | 始终 | `before/after_agent`, `wrap_tool` | 校验 `sandbox:execute`、获取沙箱实例与线程 Skill 投影、写入 `state["sandbox"]`，结束时归还 |
| **10** | `DanglingToolCallMiddleware` | 始终 | `(a)wrap_model_call` | 修补历史中断留下的孤立 `tool_calls` 并清洗异常工具名/入参 |
| *锚点* | *扩展 `Placement.MODEL_LOGICAL` / `STANDARD`* | 扩展贡献（如知识中心 `KnowledgeFirst`、Agent Teams `Mentions`） | — | 位于 `LLMErrorHandlingMiddleware` 外侧；**每次逻辑决策只执行一次**，不受模型重试重复触发 |
| **11** | `LLMErrorHandlingMiddleware` | 始终 | `(a)wrap_model_call` | 并发控制、熔断器、退避重试（尊重 `Retry-After`）；`ModelAccessError`/`AdmissionError` 不重试；耗尽后转兜底错误回复 |
| **12** | `ToolReceiptMiddleware` | `verification.receipts_enabled`（默认开） | `wrap_tool/model` | 必须在所有工具策略短路器外侧（`ordering.py` 强制）；为全部工具结果签发哈希回执 |
| **13** | `ArtifactResolutionMiddleware` | `tool_artifacts.enabled` | `(a)wrap_tool_call` | 将工具参数中的短句柄还原为真实引用；未知句柄直接短路报错 |
| **14** | `GuardrailMiddleware (Authz)` | `authorization.enabled` | `(a)wrap_tool_call` | 调用 Layer-2 `AuthorizationProvider`（如 RBAC），拒绝调用直接短路返回错误 `ToolMessage` |
| **15** | `GuardrailMiddleware (Explicit)` | `guardrails.enabled` | `(a)wrap_tool_call` | 执行配置的安全护栏（如 `AllowlistProvider` 或 `TypeSafeGuardrailProvider`） |
| **16** | `SandboxAuditMiddleware` | 始终 | `(a)wrap_tool_call` | 审计与拦截高危 Shell 命令替换/管道/eval |
| **17** | `ReadBeforeWriteMiddleware` | `read_before_write.enabled`（默认开） | `wrap_tool/model` | 要求修改已有文件前先读过最新内容哈希，同路径串行化写入 |
| **18** | `ToolProgressMiddleware` | `tool_progress.enabled` | `before_agent`, `wrap_tool/model` | 检测连续无进展调用并从 `WARNED` 升级为 `BLOCKED` 短路 |
| **19** | `ToolErrorHandlingMiddleware` | 始终 | `(a)wrap_tool_call` | 统一捕获工具异常（放行 `GraphBubbleUp`）转为错误 `ToolMessage`；识别 `read_file` 读取 `SKILL.md` 并签发 `skill_context_entry` |
| **20** | `ArtifactCaptureMiddleware` | `tool_artifacts.enabled` | `before_model` | 从新消息提取工具输出句柄写入 `state["tool_artifacts"]` |
| **21** | `DynamicContextMiddleware` | 仅 Lead | `before_agent`, `wrap_model` | 动态注入当前日期与可选 `<memory>`（移出静态系统提示以利 Prompt 缓存复用） |
| **22** | `SkillActivationMiddleware` | 始终 | `(a)wrap_model_call` | 响应 `/skill-name` 或内联引用，复核 `skill:activate` 后注入 `SKILL.md` 正文与受控 `required-secrets` |
| **23** | `DeferredToolPromotionAuditMiddleware` | 启用延迟工具 | `(a)wrap_tool_call` | 位于 `SkillToolPolicyMiddleware` 外侧，只审计通过策略过滤的 `tool_search` 提升记录 |
| **24** | `SkillToolPolicyMiddleware` | 始终 | `wrap_model/tool` | 强制执行已激活 Skill 的 `allowed-tools`（显式 `/skill` 优先覆盖 `skill_context` 并集）；过滤模型 Schema 与阻断越权调用 |
| **25** | `DurableContextMiddleware` | 始终 | `before/after_model`, `wrap_model` | 将 `goal`、`summary_text`、`delegations`、`skill_context`、`task_notes` 等组装成隐藏 `<durable_context_data>` 注入模型 |
| **26** | `DeerFlowSummarizationMiddleware` | `summarization.enabled` | `before_model` | 持有压缩核心 `compact_state`、压缩前记忆刷盘与 `task_continuity` 归档 |
| **27** | `TodoMiddleware` | `is_plan_mode=True` | 全 5 钩子 | 提供 `write_todos` 工具并维护任务待办进度提醒 |
| **28** | `TokenUsageMiddleware` | `token_usage.enabled` | `after_model` | 汇总 Token 用量并把子 Agent 终态用量归因到发起的 `AIMessage` |
| **29** | `TitleMiddleware` | 始终 | `after_model` | 首轮对话后以 `call_purpose="background"` 自动生成线程标题 |
| **30** | `MemoryMiddleware` | `memory.enabled`（非纯工具模式） | `after_agent` | 过滤受保护消息后异步排队抽取长期记忆 |
| **31** | `ViewImageMiddleware` | `supports_vision=True` | `(a)wrap_model_call` | 按 `state["viewed_images"]` 在每次物理请求前即时构造 Base64 图片块并扫除旧残影 |
| **32** | `McpRoutingMiddleware` | 延迟 MCP 且配 `prefer` 路由 | `before_model` | 按关键词将高优先 MCP 工具提前写入 `state["promoted"]` |
| **33** | `DeferredToolFilterMiddleware` | 启用延迟工具 | `wrap_model/tool` | 隐藏未提升的延迟 MCP 工具 Schema，阻断直接调用 |
| **34** | `SystemMessageCoalescingMiddleware` | 始终 | `(a)wrap_model_call` | 将多条 `SystemMessage` 合并为首条单一系统消息 |
| **35** | `SubagentLimitMiddleware` | `subagent_enabled=True` | `after_model` | 截断超出单轮并发或单 Run 总量的 `task` 调用 |
| **36** | `LoopDetectionMiddleware` | `loop_detection.enabled` | `before/after_agent`, `after_model`, `wrap_model` | 重复调用/高频循环检测与硬停 |
| **37** | `TokenBudgetMiddleware` | `token_budget.enabled` 且宿主预算允许 | `before/after_agent`, `after_model`, `wrap_model` | 增量 Token 计数与 80% 警告 / 100% 硬停 |
| **38** | `CompletedSubagentUsageMiddleware` | `token_budget` 与 `token_usage` 均开 | `after_model` | 刻意排在 #37 之后，使逆序 `after_model` 先补齐子任务用量再判预算 |
| **39–40** | `custom_middlewares` / `extensions.middlewares` | 配置或 SDK 传入 | — | 静态反射配置的中间件 |
| **41** | `RecursionBudgetMiddleware` | 仅 Lead | `(a)wrap_model_call` | 剩余步数预警、交付窗口与 tool-less 收尾 |
| **42** | `TerminalResponseMiddleware` | 始终 | `after_model` | 工具执行后若模型返回空文本且无工具调用，写入兜底错误回复 |
| **43** | `ModelLengthFinishReasonMiddleware` | 始终 | `after_model` | 识别输出截断 (`length`)，清除残缺工具调用并记 `model_length_capped` |
| **44** | `SafetyFinishReasonMiddleware` | `safety_finish_reason.enabled` | `after_model` | 识别各厂商安全拒答/过滤，清除工具调用并记 `safety_capped` |
| *锚点* | *扩展 `Placement.MODEL_PHYSICAL`* | 扩展贡献（**Data Agent、Business Center、Knowledge Tools、Organization**） | — | **每次物理模型请求（含重试）均进入**；用于瞬态业务上下文/知识证据注入、动态工具可见性过滤与模型限流结算 |
| **45** | `ContextCompactionGate` | `summarization.enabled` | `(a)wrap_model_call` | 在所有 `MODEL_PHYSICAL` 注入完成后的**真实最终载荷**上估算上下文长度，超阈值抛出 `_CompactionRequired` 回到 #0 |
| **46** | `ContextMetricsMiddleware` | 始终 | `(a)wrap_model_call` | 采集校准后的最终上下文快照写入 `journal.metrics_context` |
| *锚点* | *扩展 `Placement.TOOL_RAW`* | 扩展贡献（如 `BrowserHandoffMiddleware`） | — | 最贴近原始工具调用的扩展包装层 |
| **47** | `ClarificationMiddleware` | **永远最末位** | `after_model`, `wrap_tool_call` | 逆序 `after_model` 最先触发（保证澄清独占）；`wrap_tool_call` 拦截 `ask_clarification` 规范化表单并 `Command(goto=END)` |

---

## 7. Tool、Skill、MCP、Extension 与子 Agent 的五类扩展能力对比

初学者常混淆五种“让 Agent 变强”的途径，核心区分在于：**模型能否看见定义 → 用户是否有权调用 → 执行时谁来干活**。

| 能力形态 | 注册与发现机制 | 模型如何看见（Layer-1） | 执行前如何鉴权（Layer-2） | 实际执行者 |
| --- | --- | --- | --- | --- |
| **Built-in / Config Tool** | `config.yaml -> tools:` + [`tools/tools.py::get_available_tools()`](../../../../backend/packages/harness/deerflow/tools/tools.py#L102-L360) 按优先级去重：`config > builtins > MCP > ACP > plugin` | 经 `apply_tool_authorization`、`RunInteractionPolicy`、`is_host_bash_allowed` 过滤后直接绑定 Schema | `GuardrailMiddleware`（Authz + Explicit）+ `SandboxAudit` + `ReadBeforeWrite` + `SkillToolPolicy` | Gateway 进程内 Python 函数或经 `SandboxProvider` 落到沙箱 |
| **Skill（技能包）** | `skills/{public,custom}` 与 `.deer-flow/integrations/skills/`；经 `UserScopedSkillStorage` 发现、`skillscan` 静态+LLM 扫描、`projection.py` 拷贝到隔离视图 | 仅暴露目录元信息（或 `deferred_discovery` 的 `<skill_index>` + `describe_skill`）；`/skill-name` 或 `read_file(SKILL.md)` 才激活正文 | `resolve_skill_authorization` 过滤目录；激活时复核 `skill:activate`；激活后 `SkillToolPolicyMiddleware` 强制收敛 `allowed-tools`（**绝不能反向提权**） | Skill 本身不执行代码，只是操作手册；真正动作仍由被允许的工具和沙箱执行 |
| **MCP 工具（共享 / 个人 / 业务中心）** | 共享在 `extensions_config.json`，个人经 `/api/mcp/personal/config`，企业级在 Business Center 托管（优先拦截同名原生 MCP） | 若开 `tool_search`，MCP 工具进入 `DeferredToolCatalog`，仅在 `<available-deferred-tools>` 列出名称，靠 `tool_search` 或 `McpRouting` 提升到 `state["promoted"]` | `DeferredToolFilterMiddleware` 拦截未提升调用；会话池按 `(user, server, fingerprint)` 隔离；交互式 OAuth 实时取/刷用户令牌 | `langchain-mcp-adapters` + `MCPSessionPool` 经 stdio/HTTP/SSE 调外部 MCP Server |
| **Python Extension 贡献** | 运维在 `config.yaml -> plugins:` 声明，启动时 `load_extensions()` 加载；可贡献 `ModelTool`、`MiddlewarePlacement`、`RunAdmissionPolicy` | 如 AIWP Data Agent / Business Center / Knowledge Center 在 `MODEL_PHYSICAL` 中按当前 Run 冻结的 `RunPolicy` 动态增删工具 Schema | 每次 Run 准入冻结策略 + 每次模型调用前复核实时 Grant + 每次工具调用内复查账号、租约、凭据与写防重 | Gateway 进程内扩展服务或隔离容器（如 `connector_worker`） |
| **Subagent（子智能体）** | 内置 `general-purpose` / `bash` + `managed_subagents` 注册表；`collaborative` 模式开放 `task`（及可选 `batch_task`） | 主模型只看见 `task(prompt, subagent_type, ...)` 工具，不直接看见子 Agent 内部工具 | `SubagentLimitMiddleware` 限并发与总量；`RunPolicyBundle.for_subagent()` 继承并收窄父权限（如子 Agent 禁止发起业务写操作） | `SubagentExecutor` 在独立持久事件循环内启动隔离的子图（继承父线程文件目录） |
