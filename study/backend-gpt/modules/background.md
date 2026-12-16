# 普通委派、批量子任务与 MCP 长任务

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户希望同时检查十份文件。一次 task 调用、持久批次和远端服务自己执行的任务，需要从三个不同的地方查进度。

## 主 Agent 委派

1. [`tools.py · get_available_tools`](../../../../backend/packages/harness/deerflow/tools/tools.py#L102) 按子 Agent 开关选择工具。[`subagents.py`](../../../../backend/app/gateway/routers/subagents.py)、[`registry.py`](../../../../backend/packages/harness/deerflow/subagents/registry.py) 与 [`内置定义`](../../../../backend/packages/harness/deerflow/subagents/builtins) 决定可用类型。[`subagent_limit_middleware.py · SubagentLimitMiddleware`](../../../../backend/packages/harness/deerflow/agents/middlewares/subagent_limit_middleware.py#L95) 检查本轮并发和总量，[`capacity.py`](../../../../backend/packages/harness/deerflow/subagents/capacity.py) 还管理进程执行容量。
2. 首个断点 [`task_tool.py · task_tool`](../../../../backend/packages/harness/deerflow/tools/builtins/task_tool.py#L670)，观察 subagent_type、prompt、tool_call_id。类型未知时返回失败信息。子任务上下文看 [`context_snapshot.py`](../../../../backend/packages/harness/deerflow/subagents/context_snapshot.py)，可用工具见 [`executor.py · _filter_tools`](../../../../backend/packages/harness/deerflow/subagents/executor.py#L810)，运行能力见 [`run_policy.py · for_subagent`](../../../../backend/packages/harness/deerflow/runtime/run_policy.py#L49)。不要假定子进程或全量复制父级权限。
3. [`executor.py · execute_async`](../../../../backend/packages/harness/deerflow/subagents/executor.py#L2148) 生成全新 UUID 作为 execution_id，沿 [`executor.py · _aexecute_admitted`](../../../../backend/packages/harness/deerflow/subagents/executor.py#L1612) 和 [`executor.py · _create_agent`](../../../../backend/packages/harness/deerflow/subagents/executor.py#L1035) 观察容量放行后的子图装配与独立执行。提供商的 tool_call_id 用于父 ToolMessage 和 task 事件，在结果上可见 external_task_id。进程登记、轮询与取消用服务端执行 ID。两个父 Run 得到同样的调用编号也不应互相取到结果。
4. 父工具等待及发布进度，终态、错误、超时与取消检查 [`task_tool.py`](../../../../backend/packages/harness/deerflow/tools/builtins/task_tool.py)，扩展观察见 [`notify.py`](../../../../backend/packages/harness/deerflow/extensions/notify.py)。完整协程与登记表随进程消失，持久事件只能帮助复盘。

## 持久批次

[`Gateway 启动`](../../../../backend/app/gateway/app.py#L829) 需要 subagent_batches.enabled 和 SQL 仓储。[`service.py`](../../../../backend/app/subagent_batches/service.py) 只导出兼容名字，实际 [`batch_service.py · SubagentBatchService`](../../../../backend/packages/harness/deerflow/subagents/batch_service.py#L42) 属于 Harness。[`batch_task_tool.py · batch_task`](../../../../backend/packages/harness/deerflow/tools/builtins/batch_task_tool.py#L155) 提交，batch_status、cancel_batch、read_batch_result 分别看状态、取消和读取结果。

[`batch_service.py · submit`](../../../../backend/packages/harness/deerflow/subagents/batch_service.py#L182) 进入 [`批次仓储`](../../../../backend/packages/harness/deerflow/persistence/subagent_batches)，写 subagent_batches 和 subagent_batch_items。[`batch_service.py · run_once`](../../../../backend/packages/harness/deerflow/subagents/batch_service.py#L156) 认领条目后逐项创建任务，跟到 [`batch_service.py · _execute_item`](../../../../backend/packages/harness/deerflow/subagents/batch_service.py#L249)。区分未认领、正在执行、失败重试和批次级暂停。`GET /api/threads/{thread_id}/subagent-batches/{batch_id}/items` 可从父线程检查，下载 results.jsonl 前先核对条目结果。启用却没有仓储会在启动时被拒绝。

## 远端 MCP 任务

[`runtime.py`](../../../../backend/packages/harness/deerflow/mcp/tasks/runtime.py) 持有提交器与启动配置。[`启动检查`](../../../../backend/app/gateway/app.py#L785) 校验已声明的任务工具集与仓储，注册 [`ordinary.py · OrdinaryMcpTaskDriver`](../../../../backend/packages/harness/deerflow/mcp/tasks/ordinary.py#L158)。普通 MCP 工具可用不代表配置了异步任务协议。

[`service.py · submit`](../../../../backend/app/mcp_tasks/service.py#L295) 与驱动交换提交结果，平台在 [`mcp_tasks 仓储`](../../../../backend/packages/harness/deerflow/persistence/mcp_tasks) 保存本地任务和远端引用。[`service.py · run_once`](../../../../backend/app/mcp_tasks/service.py#L665) → [`service.py · _poll_one_claimed`](../../../../backend/app/mcp_tasks/service.py#L1338) 认领后查询 get_status，标准化快照并更新。input_required 要检查远端返回的输入说明。轮询出错和远端任务失败是不同信号，另看退避和 tracking_degraded_after_errors。通知经 [`service.py · _notify_one_claimed`](../../../../backend/app/mcp_tasks/service.py#L870) → [`services.py · launch_mcp_task_notification_run`](../../../../backend/app/gateway/services.py#L2784)，用新的运行承载通知。`GET /api/threads/{thread_id}/mcp-tasks` 看本地视图，取消还需跟 [`mcp_tasks.py · cancel_mcp_task`](../../../../backend/app/gateway/routers/mcp_tasks.py#L171)。

定向用例为 [`test_subagent_executor.py`](../../../../backend/tests/test_subagent_executor.py)、[`test_subagent_batch_service.py`](../../../../backend/tests/test_subagent_batch_service.py)、[`test_subagent_batches_router.py`](../../../../backend/tests/test_subagent_batches_router.py)、[`test_mcp_task_ordinary_e2e.py`](../../../../backend/tests/test_mcp_task_ordinary_e2e.py) 与 [`test_mcp_task_service.py`](../../../../backend/tests/test_mcp_task_service.py)。

**要点**　先找实际调度者，再决定用执行 ID、批次 ID 还是远端任务引用查状态。

**自测**　关闭聊天页会自动删除持久批次吗？断线策略作用于关联 Run，批次使用独立仓储和取消路径。

本章接口可按处理器查阅 [subagents](../appendices/http.md#gateway-routers-subagents) · [subagent_batches](../appendices/http.md#gateway-routers-subagent-batches) · [mcp_tasks](../appendices/http.md#gateway-routers-mcp-tasks)。
