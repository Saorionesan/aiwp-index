# 助手画廊、创建流程和专属聊天

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户保存一个“销售助理”，在画廊点开后发现模型或工具与普通聊天不同。先区分保存定义、实例化会话和委派子任务三个动作。

## 两种创建方式

[`agents/page.tsx`](../../../../frontend/src/app/workspace/agents/page.tsx) → [`agent-gallery.tsx · AgentGallery`](../../../../frontend/src/components/workspace/agents/agent-gallery.tsx#L65)，从 [`agents/hooks.ts · useAgentsApiEnabled`](../../../../frontend/src/core/agents/hooks.ts#L28) 判断可用性，再由 [`agents/hooks.ts · useAgents`](../../../../frontend/src/core/agents/hooks.ts#L67) 和 [`agents/api.ts · listAgents`](../../../../frontend/src/core/agents/api.ts#L46) 读取 `GET /api/agents`。[`agent-create-dialog.tsx`](../../../../frontend/src/components/workspace/agents/agent-create-dialog.tsx)、[`agent-settings-dialog.tsx`](../../../../frontend/src/components/workspace/agents/agent-settings-dialog.tsx) 是表单入口。检查名称规范、模型、工具组、技能和知识范围。[`agents/hooks.ts · useCreateAgent`](../../../../frontend/src/core/agents/hooks.ts#L112) 与 useUpdateAgent 经 API 提交，管理侧定义和后续推理结果必须分开验证。

另一条入口是 `/workspace/agents/new`。在 [`名称确认`](../../../../frontend/src/app/workspace/agents/new/page.tsx#L147) 停住。它先检查名称，再建立带 is_bootstrap 的对话，通过 sendMessage 提供 agent_name。[`保存动作`](../../../../frontend/src/app/workspace/agents/new/page.tsx#L272) 会请求本轮工具工作。在 onFinish 中，只有匹配创建状态并找到 setup_agent 的结果才进入后续取定义阶段，getAgentWithRetry 仍可能暂时拿不到记录。收到一句“已创建”不能代替定义读取成功。

## 新会话读取什么

1. [`专属页面`](../../../../frontend/src/app/workspace/agents/%5Bagent_name%5D/chats/%5Bthread_id%5D/page.tsx#L87) 从路由取 agent_name，加载定义与当前线程。定义每次读取的后端检查在 [`agents.py · get_agent`](../../../../backend/app/gateway/routers/agents.py#L494)。
2. useConversationModelSettings 接受 agentModel，useChatKnowledge 接受 agentName，useThreadStream 使用此页面的上下文。onCreated 时还可能给线程写入 agent_name 元数据。已有线程模型优先读实际绑定，见 [模型](models.md)。
3. [`[thread_id]/layout.tsx`](../../../../frontend/src/app/workspace/agents/%5Bagent_name%5D/chats/%5Bthread_id%5D/layout.tsx) 复用 ChatProviders。与普通聊天共享组件并不保证启用了相同的 prepareRun。核对两个调用点传入的参数，再判断某工具是否应显示。

## 子助手与资源包

[`subagent-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/subagent-settings-page.tsx) 和 [`subagents/api.ts`](../../../../frontend/src/core/subagents/api.ts) 管理可被委派的定义。运行期间的 task 工具消息由 [任务展示](tasks.md) 处理。导入导出见 [`agents/api.ts · importAgentPackage`](../../../../frontend/src/core/agents/api.ts#L130)、[`agents/api.ts · exportAgentPackage`](../../../../frontend/src/core/agents/api.ts#L119)，查看错误分类时先区分 AgentsApiDisabledError、名称冲突和普通访问失败。

测试入口为 [`api.test.ts`](../../../../frontend/tests/unit/core/agents/api.test.ts)、[`feature-cache.test.ts`](../../../../frontend/tests/unit/core/agents/feature-cache.test.ts)、[`tool-groups.dom.test.tsx`](../../../../frontend/tests/unit/core/agents/tool-groups.dom.test.tsx)、[`api.test.ts`](../../../../frontend/tests/unit/core/subagents/api.test.ts)。新增配置字段需核对表单序列化、导入导出与已存在的助手定义。

**要点**　先确定改的是助手定义、线程设置还是本次执行。

**自测**　助理默认模型改了，旧对话一定切换吗？检查已保存的 thread-model-settings 后再判断。
