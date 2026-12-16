# Agent、项目、线程和记忆

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

把“销售助手”的模型改了，再打开旧项目。标题、历史和记忆为什么还在？定义决定下次如何装配，其他数据由各自的资源持有。

## 从定义到线程

|动作|断点与数据|失败时看什么|
|---|---|---|
|打开助手|`GET /api/agents/{name}` → [`agents.py · get_agent`](../../../../backend/app/gateway/routers/agents.py#L494)，验证开关、名称和当前用户，在线程池读取 get_agent_store().get_definition|agents_api 与 agent_storage 的配置、有效用户名下是否有定义。文件和 [`model.py · AgentRow`](../../../../backend/packages/harness/deerflow/persistence/agents/model.py#L24) 是不同存储选项|
|保存定义|[`agents.py · create_agent_endpoint`](../../../../backend/app/gateway/routers/agents.py#L531)、[`agents.py · update_agent`](../../../../backend/app/gateway/routers/agents.py#L569) 写 Agent 资源，[`services.py · _load_scope_agent_config`](../../../../backend/app/gateway/services.py#L1833) 在运行准备阶段重新读取|区分已装配的图与下一次 Run，另看 [`助手兼容路由`](../../../../backend/app/gateway/routers/assistants_compat.py)|
|创建项目|[`projects.py · create_project`](../../../../backend/app/gateway/routers/projects.py#L119) → [`sql.py · create`](../../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L62) 写用户项目。[`project_documents.py`](../../../../backend/app/gateway/routers/project_documents.py) 管项目资料，[`project_thread_files.py`](../../../../backend/app/gateway/routers/project_thread_files.py) 汇总项目下线程文件|先看项目归属和 instructions 长度。归档和 [`回收`](../../../../backend/app/gateway/routers/trash.py) 各有入口|
|开对话|`POST /api/threads` → [`threads.py · create_thread`](../../../../backend/app/gateway/routers/threads.py#L974) → [`thread_id.py · resolve_thread_id`](../../../../backend/packages/harness/deerflow/utils/thread_id.py#L26)，处理已有线程与新建，thread_store.create 后看初始 checkpointer.aput|同 ID 重用、归属、元数据创建和初始检查点分别看。不能假定跨存储一次提交|
|模型实际读项目|[`解析项目上下文`](../../../../backend/app/gateway/services.py#L2293) → [`agent.py · _append_project_document_tools_if_pinned`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L203)|绑定项目及固定文档决定可用工具，不能把项目下所有文件视为已发给模型|

[`agents_config.py · load_agent_config`](../../../../backend/packages/harness/deerflow/config/agents_config.py#L324) 与 [`__init__.py · get_agent_store`](../../../../backend/packages/harness/deerflow/persistence/agents/__init__.py#L63) 是继续追定义的两站。[`file.py · FileAgentStore`](../../../../backend/packages/harness/deerflow/persistence/agents/file.py#L46) 和 [`sql.py · SqlAgentStore`](../../../../backend/packages/harness/deerflow/persistence/agents/sql.py#L102) 可分别提供文件与数据库实现。项目资料进入模型前，[`context.py · resolve_project_context`](../../../../backend/packages/harness/deerflow/projects/context.py#L50) 解析当时项目，[`context.py · render_documents_block`](../../../../backend/packages/harness/deerflow/projects/context.py#L202) 控制目录展示，[`tools.py · read_project_document`](../../../../backend/packages/harness/deerflow/projects/tools.py#L180) 按绑定读取正文。不会因添加一个文件就自动把全文附到每次对话。

## 历史到底读哪一份

`GET /api/threads/{thread_id}` 的 [`threads.py · get_thread`](../../../../backend/app/gateway/routers/threads.py#L1436) 看线程，`GET …/state` 的 [`threads.py · get_thread_state`](../../../../backend/app/gateway/routers/threads.py#L1624) 看图投影，`POST …/history` 的 [`threads.py · get_thread_history`](../../../../backend/app/gateway/routers/threads.py#L1882) 看检查点历史。[`thread_runs.py · list_thread_messages_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1599) 与 [`thread_runs.py · _scan_thread_message_page`](../../../../backend/app/gateway/routers/thread_runs.py#L1529) 则按消息读取和分页。[`thread_activity.py`](../../../../backend/app/gateway/routers/thread_activity.py) 还处理活动视图。先对齐 thread_id、owner、游标和当前分支，再查事件保留。[`threads.py · branch_thread`](../../../../backend/app/gateway/routers/threads.py#L1072) 会创建新 ID，不能拿原线程游标直接解释新分支。

## 长对话和长期偏好

- 单线程压缩先看 [`request_compaction_middleware.py · install_request_compaction`](../../../../backend/packages/harness/deerflow/agents/middlewares/request_compaction_middleware.py#L159)。安装请求级压缩后，由 ContextCompactionGate 检查实际请求大小，摘要器 [`summarization_middleware.py · abefore_model`](../../../../backend/packages/harness/deerflow/agents/middlewares/summarization_middleware.py#L663) 有跳过常规前置摘要的分支，手动入口为 [`threads.py · compact_thread`](../../../../backend/app/gateway/routers/threads.py#L1564)。观察消息数、summary_text、检查点和保留消息。[`任务连续性`](../../../../backend/packages/harness/deerflow/agents/task_continuity) 另维护 task_notes、task_history 等信息。
- [`manager.py · get_memory_manager`](../../../../backend/packages/harness/deerflow/agents/memory/manager.py#L1137) 依据配置选择并复用后端。以 DeerMem 为例，从 [`deer_mem.py · get_context`](../../../../backend/packages/harness/deerflow/agents/memory/backends/deermem/deer_mem.py#L310) 看读入，[`deer_mem.py · add`](../../../../backend/packages/harness/deerflow/agents/memory/backends/deermem/deer_mem.py#L215) 看写入。[`memory_middleware.py · _resolve_add_args`](../../../../backend/packages/harness/deerflow/agents/middlewares/memory_middleware.py#L157) 判断可写入参数，after_agent 路径调用 manager.add。工具模式还看 [`tools.py`](../../../../backend/packages/harness/deerflow/agents/memory/tools.py)，有的后端仍要求被动写入。Run 策略可以禁止记忆写入。不要把一次聊天完成等同于偏好已抽取并可召回。
- `GET /api/memory` → [`memory.py · get_memory`](../../../../backend/app/gateway/routers/memory.py#L263)，按用户和 Agent 调管理接口，返回 MemoryResponse。后端不支持所需管理动作时检查 `_get_memory_or_501`。[`后端目录`](../../../../backend/packages/harness/deerflow/agents/memory/backends) 中 deermem、mem0、honcho、openviking、noop 的存在只表明可选实现。

要追“为什么它记得我的偏好”，在 [`动态上下文调用`](../../../../backend/packages/harness/deerflow/agents/middlewares/dynamic_context_middleware.py#L441) 与 [`prompt.py · _get_memory_context`](../../../../backend/packages/harness/deerflow/agents/lead_agent/prompt.py#L833) 两处比较 memory.enabled、injection_enabled、user_id、agent_name 和当前问题。禁用注入或无内容时返回空串。[`memory_write_policy.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/memory_write_policy.py) 控制写入保护。记忆可以存在而此轮不注入，也可能此轮能读到历史但写入被限制。

改动先读 [`test_agents_router.py`](../../../../backend/tests/blocking_io/test_agents_router.py)、[`test_projects_context.py`](../../../../backend/tests/test_projects_context.py)、[`test_thread_messages_page.py`](../../../../backend/tests/test_thread_messages_page.py)、[`test_memory_middleware.py`](../../../../backend/tests/test_memory_middleware.py) 和 [`test_memory_router.py`](../../../../backend/tests/test_memory_router.py)。

**要点**　线程 ID 可以串起视图，不能让视图共享保存期限。

**自测**　摘要变短会删除用户项目资料吗？压缩更新图上下文，项目文档另有仓储和删除入口。

本章接口可按处理器查阅 [agents](../appendices/http.md#gateway-routers-agents) · [assistants_compat](../appendices/http.md#gateway-routers-assistants-compat) · [projects](../appendices/http.md#gateway-routers-projects) · [project_documents](../appendices/http.md#gateway-routers-project-documents) · [project_thread_files](../appendices/http.md#gateway-routers-project-thread-files) · [trash](../appendices/http.md#gateway-routers-trash) · [threads](../appendices/http.md#gateway-routers-threads) · [thread_activity](../appendices/http.md#gateway-routers-thread-activity) · [memory](../appendices/http.md#gateway-routers-memory)。
