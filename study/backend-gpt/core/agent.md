# Harness 怎样装出一张可执行的图

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户只写了“列出工作区文件”，为什么模型能调用 `ls`，而另一次运行连这个名字也看不见？先把模型、工具、会话状态和执行器分开。模型客户端负责生成下一条消息。图负责根据消息决定下一步。宿主决定本轮可用资源。

## 从工厂到执行对象

1. [`services.py · resolve_agent_factory`](../../../../backend/app/gateway/services.py#L978) 的常规 assistant_id 分支返回同一 `assemble_lead_agent`。自定义 Agent 经 `agent_name` 和上下文选择。[`Worker 调用工厂`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1393) 时先绑定扩展和运行配置。
2. [`agent.py · assemble_lead_agent`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L878) → [`agent.py · _assemble_lead_agent`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L993) 读取配置、Agent 定义、运行画像和交互策略。准备阶段有单独的 bootstrap 分支，可加入 setup_agent。正常分支把请求模型、Agent 设置和可用默认值带到 [`agent.py · _resolve_model_name`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L230) 与 [`agent.py · _authorize_model_name`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L248)。AIWP 可能已在 [`接纳阶段`](../../../../backend/app/gateway/services.py#L2167) 选定本次模型。
3. [`factory.py · create_chat_model`](../../../../backend/packages/harness/deerflow/models/factory.py#L433) 依据配置解析具体模型类、参数、思考选项和覆盖值。装配点传 `attach_tracing=False`，同时在运行配置组装回调，调试时留意重复绑定。模型对象、服务进程和一次模型 HTTP 请求各有独立生命周期。
4. [`tools.py · get_available_tools`](../../../../backend/packages/harness/deerflow/tools/tools.py#L102) 收集配置工具、内置、MCP、ACP 和插件工具。接着 [`筛选候选`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L1388) 排除交互策略不允许的名称，加入条件性记忆、项目文档、技能说明和任务连续性工具，授权后再决定延迟展示。记录 `authorization_candidates → authorized_tools → final_tools`，最后一层还有中间件按本次请求改变工具视图。
5. [`agent.py · build_middlewares`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L500)、[`prompt.py · apply_prompt_template`](../../../../backend/packages/harness/deerflow/agents/lead_agent/prompt.py#L1145) 和 [`thread_state.py · get_thread_state_schema`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L516) 分别提供行为、基础提示及状态类型。[`装配校验`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L1304) 后调用 LangChain 的 create_agent，[`agent.py · _complete_assembly`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L929) 返回 graph 和 descriptor。描述符供观察使用，真正执行的是图。[`agent.py · unwrap_agent_graph`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L111) 也能接收旧式裸图。
6. [`worker.py · run_agent`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993) 设置执行上下文、检查点与流参数，进入 [`worker.py · _stream_once`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1527)。同一个 Run 可以调用模型很多次。模型、工具和中间件是在一张图里协作，不能只看最后一次模型响应还原每一步。

[`thread_state.py · ThreadState`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L374) 有真实字段 `artifacts: Annotated[list[str], merge_artifacts]`。`list[str]` 约束期望类型，Annotated 携带框架使用的额外元数据。图合并节点写入时有对应 reducer，和把最后一个对象直接覆盖到 Map 有区别。`messages` 来自 AgentState，另有 todos、goal、promoted、skill_context、tool_artifacts 等通道。[`thread_state.py · merge_message_writes`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L426) 展示增量模式下按消息写入合并的细节。

## 一轮工具调用

```mermaid
flowchart TD
  H[人类消息与检查点] --> B[构建本次模型请求]
  B --> L[模型产生 AIMessage]
  L --> Q{有可执行的工具调用吗}
  Q -->|没有| F[返回答案或按策略结束]
  Q -->|有| W[工具包装器检查名称 参数 权限]
  W -->|允许普通工具| T[ToolNode 调用工具]
  W -->|动态工具| D[扩展直接处理]
  W -->|拒绝或询问| C[错误消息或控制指令]
  T --> M[对应调用 ID 的 ToolMessage]
  D --> M
  M --> B
  C -->|可修正| B
  C -->|需用户回答| F
```

箭头展示可达路径，省略并行工具、重试和图恢复。以 `ls` 为例，以下是简化的消息快照，内容和编号均为虚构。

```text
HumanMessage("列出工作区文件")
AIMessage(tool_calls=[{"id":"call-1","name":"ls","args":{"path":"/mnt/user-data/workspace"}}])
ToolMessage(tool_call_id="call-1", content="sales.csv")
AIMessage(content="工作区里有 sales.csv。")
```

模型适配层把厂商响应转换成带结构化 tool_calls 的 AIMessage。调用 ID 用来配对，模型提供参数，宿主注入 Runtime。[`tools.py · ls_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2586) 的 `@tool("ls", parse_docstring=True)` 把函数声明变成可带参数 Schema 的工具。常规路径由框架 ToolNode 经工具包装器转到工具的 ainvoke，工具库用参数模型校验，随后才进入实现。[`runtime.py · awrap_tool_call`](../../../../backend/app/aiwp/business/runtime.py#L517) 这样的动态分支也可自行识别名称、校验并返回结果。不能假设所有动态工具都有同名 Python 函数。

本机安装源码核对点为 `langchain/agents/factory.py` 的 _execute_model_async、_make_model_to_tools_edge、_make_tools_to_model_edge，以及 `langgraph/prebuilt/tool_node.py` 的 _arun_one、_execute_tool_async。版本基准见 [`锁文件`](../../../../backend/uv.lock)。这些是第三方包内部名，仓库可稳定打断点的位置在装配和工具实现。

## 中间件顺序与短路

第一段链来自 [`tool_error_handling_middleware.py · _build_runtime_middlewares`](../../../../backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py#L346)。外层先放输入、知识范围、工具输出预算与清理，按配置加 PII。然后是记忆写策略、线程目录、上传与沙箱准备、悬空调用修补和模型异常处理。回执、成果句柄、授权及 guardrail、沙箱审计、写前读取、进度、工具错误和成果捕获各有条件。包装函数可以不调 handler 就返回，例如写前读取发现目标版本不符合要求。

第二段由 [`agent.py · build_middlewares`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L500) 依次加入动态上下文、技能、长期上下文、摘要、计划、用量、标题、记忆、视觉、MCP 路由与延迟过滤。随后是系统消息合并、子任务限制、循环检测、预算、外部中间件、终止原因、指标和澄清。[`stack.py · compose_with_extensions`](../../../../backend/packages/harness/deerflow/extensions/stack.py#L134) 按锚点插入扩展。有摘要器时，[`request_compaction_middleware.py · install_request_compaction`](../../../../backend/packages/harness/deerflow/agents/middlewares/request_compaction_middleware.py#L159) 在最外层加请求压缩包装器，并把 ContextCompactionGate 放在指标或澄清前。最后再将 RecursionBudget 放在 terminal_response 前。用 [钩子表](../appendices/hooks.md) 跳到实际实现。

对于最终列表中的 A、B，框架会先筛出真正实现该钩子的项。常规 before_model 按 A、B 前进，after_model 按 B、A 回走。wrap 调用如嵌套拦截器，A 进、B 进、模型或工具、B 出、A 出。跳转、异常、短路能改变这个轨迹。启动时的 HTTP Middleware 不参与此顺序。

|分支|断点与判断|
|---|---|
|普通结束|最后一条 AIMessage 没有待执行调用，继续看 Worker 的交付判断|
|工具失败|[`tool_error_handling_middleware.py · awrap_tool_call`](../../../../backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py#L327) 可把可处理异常变成 ToolMessage，模型仍可修正。冒到 Worker 的异常另走 error|
|询问用户|[`clarification_middleware.py · _handle_clarification`](../../../../backend/packages/harness/deerflow/agents/middlewares/clarification_middleware.py#L580) 返回 Command 并 goto END。禁用时返回普通工具消息。业务确认另有受保护中断|
|预算临界|[`recursion_budget_middleware.py · _sanitize_response`](../../../../backend/packages/harness/deerflow/agents/middlewares/recursion_budget_middleware.py#L297) 在收尾限制调用，交付窗口可保留成果工具。[`token_budget_middleware.py · _apply`](../../../../backend/packages/harness/deerflow/agents/middlewares/token_budget_middleware.py#L245) 另按 token 处理警告和硬停止|
|用户取消|[`worker.py · _finish_cancellation`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1082) 收到中止动作。模型输出已经部分可见也可能收尾为 interrupted|

建议读 [`test_agent_factory_construction.py`](../../../../backend/tests/blocking_io/test_agent_factory_construction.py)、[`test_thread_state_reducers.py`](../../../../backend/tests/test_thread_state_reducers.py) 和 [`test_extension_placement_guarantees.py`](../../../../backend/tests/test_extension_placement_guarantees.py)。复盘时先比较图装配时的授权集合和实际 wrap_model_call 收到的工具，再查工具执行侧，能把“没选它”和“选了却执行不了”分开。
