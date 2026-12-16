# 附录四：HTTP 接口、Agent 工具与后台入口全景索引

> 返回主文档：[《AIWP 后端技术架构与源码阅读指南》](../BACKEND_ARCHITECTURE.md)
>
> 本附录按 **Gateway 41 个内置 Router（+2 探针）→ AIWP 15 个 Router 文件（18 个 `APIRouter`）→ 独立扩展路由 → Agent 工具目录 → 后台 Worker 与 CLI 入口** 五部分建立可反查索引。所有路径前缀、路由数与入口均核自 `fdd5d556` 当前源码。

---

## 1. Gateway 内置 Router 索引（41 文件 + 2 应用级探针）

全部在 [`backend/app/gateway/app.py`](../../../../backend/app/gateway/app.py#L1259-L1395) 挂载。浏览器经 Nginx（`:2026`）访问时，`/api/langgraph/*` 会重写为 Gateway 的 `/api/*`（详见 [core/03](../core/03-gateway-lifecycle-and-http-pipeline.md)）。

| Router 文件（`app/gateway/routers/`） | 前缀 | 端点数 | 代表端点与核心职责 | 认证 / PAT 边界 | 详细章节 |
| --- | --- | --- | --- | --- | --- |
| [`app.py`](../../../../backend/app/gateway/app.py#L1380-L1395)（直挂） | `/` | 2 | `GET /health`（存活探针）、`GET /health/ready`（就绪探针，检查 DB/Runtime/扩展） | 匿名公开 | [core/03](../core/03-gateway-lifecycle-and-http-pipeline.md) |
| [`auth.py`](../../../../backend/app/gateway/routers/auth.py) | `/api/v1/auth` | 15 | `/register`、`/login`、`/logout`、`/me`、`/change-password`、`/oidc/*`、`/pats/*`、`/setup` | 登录/OIDC 公开；PAT 管理须交互会话 | [modules/01](../modules/01-auth-users-and-isolation.md) |
| [`admin_users.py`](../../../../backend/app/gateway/routers/admin_users.py) | `/api/v1/admin/users` | 7 | 用户列表/创建/状态切换/重置密码/强制下线（自增 `token_version`） | 仅 `admin` 交互会话（禁 PAT） | [modules/01](../modules/01-auth-users-and-isolation.md) |
| [`user_preferences.py`](../../../../backend/app/gateway/routers/user_preferences.py) | `/api/v1/auth/preferences` | 2 | 读取/更新用户偏好设置 | 登录用户 | [modules/01](../modules/01-auth-users-and-isolation.md) |
| [`thread_runs.py`](../../../../backend/app/gateway/routers/thread_runs.py) | `/api/threads` | 20 | `POST /{tid}/runs/stream`、`/runs`、`/runs/{rid}/join`、`/cancel`、`/events`、`/state`、`/history`、`/search` | 登录用户 / PAT 白名单（按线程归属校验） | [core/03](../core/03-gateway-lifecycle-and-http-pipeline.md)、[walkthroughs/01](../walkthroughs/01-chat-and-breakpoint-debugging.md) |
| [`runs.py`](../../../../backend/app/gateway/routers/runs.py) | `/api/runs` | 4 | 无线程执行、全局 Run 查询与取消兼容端点 | 登录用户 / PAT 白名单 | [core/02](../core/02-runtime-execution-and-streaming.md) |
| [`threads.py`](../../../../backend/app/gateway/routers/threads.py) | `/api/threads` | 15 | 线程创建/列表/重命名/归档/删除/批量操作/置顶/移动项目 | 登录用户 / PAT 白名单 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`thread_activity.py`](../../../../backend/app/gateway/routers/thread_activity.py) | `/api/thread-activity` | 1 | 线程未读与活跃状态聚合（`thread_read_markers`） | 登录用户 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`assistants_compat.py`](../../../../backend/app/gateway/routers/assistants_compat.py) | `/api/assistants` | 4 | LangGraph SDK 兼容 Assistant 元数据查询 | 登录用户 | [core/03](../core/03-gateway-lifecycle-and-http-pipeline.md) |
| [`models.py`](../../../../backend/app/gateway/routers/models.py) | `/api` | 2 | `GET /api/models`、`/api/models/{name}`（若启用 AIWP 则委派 `HostModelRuntime`） | 登录用户 | [modules/02](../modules/02-model-providers-and-runtime.md) |
| [`managed_models.py`](../../../../backend/app/gateway/routers/managed_models.py) | `/api/managed-models` | 3 | 宿主旧加密文件模型管理（安装 AIWP 模型扩展后自动屏蔽） | 管理员 | [modules/02](../modules/02-model-providers-and-runtime.md) |
| [`model_images.py`](../../../../backend/app/gateway/routers/model_images.py) | `/api/aiwp/model-images` | 1 | `GET/HEAD /api/aiwp/model-images`（HMAC 签名临时图片访问，供多模态 LLM 远端拉取） | 匿名 + 强 HMAC 过期校验 | [modules/02](../modules/02-model-providers-and-runtime.md) |
| [`features.py`](../../../../backend/app/gateway/routers/features.py) | `/api` | 1 | `GET /api/features`（暴露前端功能开关与 AIWP 扩展能力声明） | 匿名 / 登录均可（按认证态裁剪） | [modules/10](../modules/10-observability-ops-and-troubleshooting.md) |
| [`console.py`](../../../../backend/app/gateway/routers/console.py) | `/api/console` | 3 | 运维统计、模型用量与费用估算聚合 | 管理员 | [modules/10](../modules/10-observability-ops-and-troubleshooting.md) |
| [`capabilities.py`](../../../../backend/app/gateway/routers/capabilities.py) | `/api/capabilities` | 3 | 统一能力目录（MCP / Skill / 扩展状态视图） | 登录用户 | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| [`mcp.py`](../../../../backend/app/gateway/routers/mcp.py) | `/api` | 7 | `/api/mcp/config`、`/api/mcp/servers/*` 共享 MCP 增删改与探活 | 管理员写 / 用户读 | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| [`personal_mcp.py`](../../../../backend/app/gateway/routers/personal_mcp.py) | `/api/mcp/personal/config` | 5 | 用户个人 MCP 配置管理 | 登录用户（本人隔离） | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`mcp_oauth.py`](../../../../backend/app/gateway/routers/mcp_oauth.py) | `/api/mcp/oauth` | 4 | `POST /start`、`GET /callback`、`GET /status`、`DELETE /connections/{scope}/{server_name}` | `start`/`callback`/`DELETE` 须交互会话 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`mcp_tasks.py`](../../../../backend/app/gateway/routers/mcp_tasks.py) | `/api/threads/{thread_id}/mcp-tasks` | 3 | 线程下 MCP 后台长任务列表/详情/取消 | 线程所有者 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`skills.py`](../../../../backend/app/gateway/routers/skills.py) | `/api` | 14 | `/api/skills` 发现、启停、安装/打包、安全扫描（`skillscan`）、上传与删除 | 管理员写 / 用户读 | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| [`integrations.py`](../../../../backend/app/gateway/routers/integrations.py) | `/api/integrations` | 7 | 托管集成（如 `lark-cli`）状态、OAuth 绑定、个人启停与解绑 | 登录用户（凭据个人隔离） | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| [`knowledge.py`](../../../../backend/app/gateway/routers/knowledge.py) | `/api/knowledge` | 2 | 传统 RAGFlow/LightRAG 数据集列表与检索（`chat_provider=weknora` 时屏蔽） | 登录用户 | [modules/05](../modules/05-knowledge-center-and-rag.md) |
| [`agents.py`](../../../../backend/app/gateway/routers/agents.py) | `/api` | 11 | `/api/agents` 自定义 Agent CRUD、头像、SOUL/规则配置 | 登录用户 / 归属隔离 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`projects.py`](../../../../backend/app/gateway/routers/projects.py) | `/api/projects` | 9 | 项目 CRUD、指令模板、关联线程查询 | 项目所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`project_documents.py`](../../../../backend/app/gateway/routers/project_documents.py) | `/api/projects/{project_id}/documents` | 6 | 项目文档架上传、列表、预览、下载、从线程成果晋升、软删 | 项目所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md)、[modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| [`project_thread_files.py`](../../../../backend/app/gateway/routers/project_thread_files.py) | `/api/projects/{project_id}/thread-files` | 1 | 汇总项目下各线程工作区/成果文件视图 | 项目所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`trash.py`](../../../../backend/app/gateway/routers/trash.py) | `/api/trash` | 4 | 回收站项目/文档列表、恢复、永久删除与清空 | 资源所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`memory.py`](../../../../backend/app/gateway/routers/memory.py) | `/api` | 10 | `/api/memory` 长期记忆配置、事实列表/新增/编辑/删除/搜索/刷新 | 登录用户（按 `user_id` 隔离） | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`uploads.py`](../../../../backend/app/gateway/routers/uploads.py) | `/api/threads/{thread_id}/uploads` | 4 | 文件原子上传（`.upload-*.part`）、列表、预览、删除与 `markitdown` 伴生转换 | 线程所有者 | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| [`artifacts.py`](../../../../backend/app/gateway/routers/artifacts.py) | `/api` | 2 | `GET /api/threads/{tid}/artifacts/{path:path}` 成果文件下载与预览 | 线程所有者（路径穿越防护） | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| [`thread_files.py`](../../../../backend/app/gateway/routers/thread_files.py) | `/api/threads/{thread_id}/files` | 2 | 线程目录文件树浏览与变更列表（`workspace_changes`） | 线程所有者 | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| [`browser.py`](../../../../backend/app/gateway/routers/browser.py) | `/api` | 1 | `WS /api/threads/{tid}/browser/stream`（Live v2 CDP 实时画面与人工操控流） | 线程所有者（WS 鉴权） | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| [`subagents.py`](../../../../backend/app/gateway/routers/subagents.py) | `/api/subagents` | 5 | 托管子 Agent（`managed_subagents`）CRUD 与启用 | 登录用户 / 管理员 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`subagent_batches.py`](../../../../backend/app/gateway/routers/subagent_batches.py) | `/api/threads/{thread_id}/subagent-batches` | 8 | 持久 SQL 批处理创建、状态查询、项详情、结果下载与取消 | 线程所有者 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`scheduled_tasks.py`](../../../../backend/app/gateway/routers/scheduled_tasks.py) | `/api` | 12 | `/api/scheduled-tasks/*` 定时任务 CRUD、立即触发、历史运行、事件与暂停恢复 | 任务所有者 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`channel_connections.py`](../../../../backend/app/gateway/routers/channel_connections.py) | `/api/channels` | 9 | 用户/平台级 IM 渠道连接配置、OAuth 绑定与回调 | 登录用户 / 管理员 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`channels.py`](../../../../backend/app/gateway/routers/channels.py) | `/api/channels` | 2 | 渠道运行状态查询与重启控制 | 管理员 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`github_webhooks.py`](../../../../backend/app/gateway/routers/github_webhooks.py) | `/api/webhooks` | 1 | `POST /api/webhooks/github`（HMAC 验签 + 去重，触发 `webhook` 策略 Run） | 仅配置 Webhook Secret 时挂载；HMAC 验签 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| [`feedback.py`](../../../../backend/app/gateway/routers/feedback.py) | `/api/threads` | 6 | 消息点赞/点踩与反馈评论 CRUD | 线程所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`suggestions.py`](../../../../backend/app/gateway/routers/suggestions.py) | `/api` | 2 | `/api/threads/{tid}/suggestions` 追问建议生成 | 线程所有者 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`input_polish.py`](../../../../backend/app/gateway/routers/input_polish.py) | `/api` | 1 | `POST /api/input-polish` 用户输入润色（辅助模型调用） | 登录用户 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| [`plugins.py`](../../../../backend/app/gateway/routers/plugins.py) | `/api/plugins` | 4 | 已加载全栈插件清单、前端资源与 `POST /api/plugins/{name}/actions/{action}` 分发 | 登录用户 | [core/04](../core/04-extension-system-and-shared-infra.md) |

---

## 2. AIWP 业务扩展 Router 索引（15 个源码文件 / 18 个 `APIRouter` / ~291 个端点）

全部由 [`backend/app/aiwp/extension.py::install`](../../../../backend/app/aiwp/extension.py#L7-L98) 及其子域安装器通过 `registry.routers(...)` 注入，**严格不使用嵌套 `include_router`**（防止合并 lifespan 被宿主拒绝）。AIWP 写接口普遍强制 **`auth_source == "session"` + `X-Expected-User-Id` 双重身份核验**（禁止 PAT 代执行敏感管理操作），并附带 `Cache-Control: no-store`。

| 业务子域 | 源码文件（`app/aiwp/`） | `APIRouter` 数与前缀 | 端点数 | 核心功能分组 | 挂载/启用条件 | 详细章节 |
| --- | --- | --- | --- | --- | --- | --- |
| **模型供应商管理** | [`router.py`](../../../../backend/app/aiwp/router.py) | 1: `/api/aiwp/v1` | 18 | 供应商目录、连接 CRUD、BYOK/共享模型 Profile、默认模型、探测作业、管理员密钥回显（`no-store`） | 安装 AIWP 扩展即挂载 | [modules/02](../modules/02-model-providers-and-runtime.md) |
| **线程模型设置** | [`thread_settings.py`](../../../../backend/app/aiwp/thread_settings.py) | 1: `/api/threads` | 2 | `GET/PUT /api/threads/{tid}/model-settings`（线程级模型记忆） | 安装 AIWP 扩展即挂载 | [modules/02](../modules/02-model-providers-and-runtime.md) |
| **对话指标** | [`conversation_metrics/router.py`](../../../../backend/app/aiwp/conversation_metrics/router.py) | 1: `/api/aiwp/v1/threads/{thread_id}` | 4 | `/metrics`、`/turn-metrics`、`/turns/{turn_id}/metrics`、`/metric-attempts` | 安装 AIWP 扩展即挂载 | [core/02](../core/02-runtime-execution-and-streaming.md) |
| **数据源管理（D1）** | [`data_sources/router.py`](../../../../backend/app/aiwp/data_sources/router.py) | 1: `/api/aiwp/v1` | 18 | 数据源类型、连接 CRUD/连通性测试、表结构浏览、受控手工 SQL 查询、存储配额 | `data_sources.enabled` | [modules/06](../modules/06-data-sources-and-data-agent.md) |
| **Data Agent（D2/D3/V2）** | [`data_agent/router.py`](../../../../backend/app/aiwp/data_agent/router.py) | 2: `/api/aiwp/v1` + `/api/threads` | 17 | 分析上下文、扫描作业、快照与列标注、隐藏列策略、线程绑定库、导出结果下载 | `data_sources.agent.enabled` | [modules/06](../modules/06-data-sources-and-data-agent.md) |
| **业务上下文（DBC）** | [`data_agent/business_context/router.py`](../../../../backend/app/aiwp/data_agent/business_context/router.py) | 2: `/api/aiwp/v1/data-analysis-contexts/{context_id}/business-context` + `/api/threads` | 12 | 业务上下文包版本、文档上传/解析、发布/回滚、线程侧只读查询 | 随 Data Agent 挂载 | [modules/06](../modules/06-data-sources-and-data-agent.md) |
| **语义引擎（V2 P2/P3）** | [`semantic/router.py`](../../../../backend/app/aiwp/semantic/router.py) | 1: `/api/aiwp/v1/semantic` | 51 | Scope/草稿/版本发布、冷启动与续跑编译、画像采样、关系实证、指标实时试算、索引重建、治理待办、在线反馈投稿与历史 SQL 挖掘作业 | `semantic.enabled` + PG + `pgvector` | [modules/07](../modules/07-semantic-engine.md) |
| **业务系统中心（V3/V4）** | [`business/router.py`](../../../../backend/app/aiwp/business/router.py) | 1: `/api/aiwp/v1/business` | 96 | 业务系统/连接/上下文、OpenAPI/HTTP/MCP/Custom Connector 接入与试跑、能力版本发布、用户授权 Grant、个人凭据与用户 OAuth、写操作确认/审批/对账/人工核销/豁免、固定业务日报模板与投递 | `business_center.enabled` + PG | [modules/04](../modules/04-business-system-center.md) |
| **知识中心（WeKnora v2）** | [`knowledge_center/router.py`](../../../../backend/app/aiwp/knowledge_center/router.py) | 1: `/api/aiwp/v1/knowledge-center` | 22 | WeKnora Provider 实例与健康检查、知识库 CRUD、ACL 授权、50 MiB 分块暂存上传、文档解析任务、检索试跑与追踪日志 | `knowledge_center.enabled` + PG | [modules/05](../modules/05-knowledge-center-and-rag.md) |
| **Browser Governance（V4）** | [`browser_governance/router.py`](../../../../backend/app/aiwp/browser_governance/router.py) | 2: `/api/aiwp/v1/browser` + `/api/aiwp/v1/admin/browser` | 13 | 个人登录态绑定/撤销、人工接管（Handoff）完成/取消；管理员域名出口策略、会话审计与受管沙箱运维 | 插件配置含 `browser_governance` + PG | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| **智能组织（V4 P1/P2）** | [`organization/router_{units,catalog,tasks,insights,learning}.py`](../../../../backend/app/aiwp/organization/) | 5: `/api/aiwp/v1/org`（含 `/units`） | 38 | 组织架构与成员授权（7）、版本化岗位/团队目录（3）、多拓扑任务/附件/事件/业务写确认（15）、运行洞察与预算统计（4）、经验提炼提案与组织 Skill（9） | 插件配置含 `organization` + `enabled: true` + PG | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |

---

## 3. 独立可选扩展路由索引

| 独立扩展包 | 入口与位置 | 路由方式与端点 | 启用条件 |
| --- | --- | --- | --- |
| **`deerflow-extension-shared-opensandbox`** | [`examples/deerflow-extension-shared-opensandbox/.../routes.py`](../../../../examples/deerflow-extension-shared-opensandbox/deerflow_extension_shared_opensandbox/routes.py) | `/api/extensions/shared-opensandbox`：`GET /status`、`POST /drain`、`POST /resume`、`POST /rebuild`、`POST /recover-rejected-create`（5 个管理员运维接口） | `config.yaml -> plugins:` 显式安装 + `sandbox.shared` 配置 |
| **`deerflow-extension-agent-teams`** | [`backend/extensions/sources/deerflow-extension-agent-teams/`](../../../../backend/extensions/sources/deerflow-extension-agent-teams/) | 通过宿主全栈插件总线 `POST /api/plugins/agent-teams/actions/{action}` 响应团队增删改与看板查询 | `config.yaml -> plugins:` 显式安装 |

---

## 4. Agent 工具全景索引（模型可调用能力）

| 工具组 | 工具名 | 来源 / 注册点 | 关键启用条件与执行守卫 | 详细章节 |
| --- | --- | --- | --- | --- |
| **内置基础工具** | `present_files`、`ask_clarification`、`view_image`、`setup_agent`、`write_todos`（可选） | [`deerflow/tools/builtins/`](../../../../backend/packages/harness/deerflow/tools/builtins/) | `ask_clarification` 在非交互/定时 Run 被排除；`present_files` 受产物路径校验 | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| **延迟发现工具** | `tool_search` | [`deerflow/tools/builtins/tool_search.py`](../../../../backend/packages/harness/deerflow/tools/builtins/tool_search.py) | `tool_search.enabled` 开启时对 MCP 与 AIWP 业务工具生效；单次搜出写回 `ThreadState.promoted` | [core/01](../core/01-harness-agent-assembly-and-loop.md)、[modules/04](../modules/04-business-system-center.md) |
| **Sandbox 工具** | `bash`、`ls`、`read_file`、`write_file`、`str_replace`、`glob`、`grep` | [`deerflow/sandbox/tools.py`](../../../../backend/packages/harness/deerflow/sandbox/tools.py) | `LocalSandboxProvider` 默认 `allow_host_bash: false`；`ReadBeforeWriteMiddleware` 强制写前先读；`SandboxAuditMiddleware` 审计路径 | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| **记忆工具** | `memory_search`、`memory_save`、`memory_update`、`memory_delete`、`memory_list`（按配置） | [`deerflow/agents/memory/tools.py`](../../../../backend/packages/harness/deerflow/agents/memory/tools.py) | `memory.enabled` + `MemoryWritePolicyMiddleware`（受 `RunPolicy.memory_write_allowed` 约束） | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| **项目文档工具** | `list_project_documents`、`read_project_document` | [`deerflow/projects/tools.py`](../../../../backend/packages/harness/deerflow/projects/tools.py) | 线程归属某 Project 时自动装配，只读该项目的文档架 | [modules/03](../modules/03-agents-projects-threads-and-memory.md) |
| **任务连续性工具** | `task_note`、`history_search`、`history_read` | [`deerflow/agents/task_continuity/tools.py`](../../../../backend/packages/harness/deerflow/agents/task_continuity/tools.py) | `task_continuity.enabled` 开启时检索线程本地 FTS5 归档 | [core/01](../core/01-harness-agent-assembly-and-loop.md) |
| **多智能体与调度工具** | `task`、`batch_task`（+状态查询）、`schedule_task`、`stop_scheduled_task` | [`deerflow/subagents/`](../../../../backend/packages/harness/deerflow/subagents/)、[`app/subagent_batches/`](../../../../backend/app/subagent_batches/)、[`deerflow/scheduler/runtime.py`](../../../../backend/packages/harness/deerflow/scheduler/runtime.py) | `task` 需 `collaborative` 模式；`batch_task` 需 `subagent_batches.enabled`；调度工具需 `scheduler.tool_enabled` | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| **社区搜索与旧 RAG** | `web_search`、`web_fetch`、`image_search`、旧 RAGFlow/LightRAG `knowledge_search` | [`deerflow/community/`](../../../../backend/packages/harness/deerflow/community/) | 由 `config.yaml -> tools:` 按路径动态加载；旧 `knowledge_search` 在 `chat_provider=weknora` 时被屏蔽 | [modules/05](../modules/05-knowledge-center-and-rag.md) |
| **浏览器自动化（17 个）** | `browser_navigate`、`browser_click`、`browser_type`、`browser_snapshot`、`browser_screenshot`、`browser_scroll`、`browser_press_key`、`browser_select_option`、`browser_wait`、`browser_tabs`、`browser_back`、`browser_forward`、`browser_evaluate`、`browser_download`、`browser_handoff` 等 | [`deerflow/community/browser_automation/tools.py`](../../../../backend/packages/harness/deerflow/community/browser_automation/tools.py) + [`app/aiwp/browser_governance/`](../../../../backend/app/aiwp/browser_governance/) | `browser_use.enabled: true`；启用治理后每次导航/下载/交接实时走 `BrowserGovernanceHook` | [modules/08](../modules/08-files-workspace-sandbox-and-browser.md) |
| **AIWP Data Agent & 语义（6 个）** | `list_data_sources`、`describe_data_source`（V1）/ `search_semantics`（V2 替代）、`query_data_source`、`read_database_context`、`submit_analysis` | [`app/aiwp/data_agent/tools.py`](../../../../backend/app/aiwp/data_agent/tools.py)、[`semantic_tool.py`](../../../../backend/app/aiwp/data_agent/semantic_tool.py) | 经 `DataRunAdmission` 冻结；仅交互会话 + Lead Agent（或受信任组织路由）；SQL 经 SQLGlot 强校验 + 后置 `query_checks` | [modules/06](../modules/06-data-sources-and-data-agent.md)、[modules/07](../modules/07-semantic-engine.md) |
| **AIWP 业务系统中心** | 按用户 `ToolGrantRow` 动态生成的已发布工具（通过 `tool_search` 按需加载，单次 5 / 单 Run 24）+ `aiwp_business_render_report` | [`app/aiwp/business/runtime.py`](../../../../backend/app/aiwp/business/runtime.py) | `BusinessAdmission` 冻结 + `awrap_tool_call` 执行前 6 重实时复核；写工具强制生成 `OperationRow` 与保护性中断 | [modules/04](../modules/04-business-system-center.md) |
| **AIWP 知识中心（WeKnora v2）** | `knowledge_search`（含 `within_citation` 文档内精查参数） | [`app/aiwp/knowledge_center/runtime.py`](../../../../backend/app/aiwp/knowledge_center/runtime.py) | `KnowledgeAdmission` 冻结授权库集合 + `KnowledgeFirst` 强首检（最多 2 次补查） | [modules/05](../modules/05-knowledge-center-and-rag.md) |
| **AIWP 智能组织（3 个）** | 组织委派/请求澄清/提交成果等岗位工具（仅在组织受控线程内注入） | [`app/aiwp/organization/runtime.py`](../../../../backend/app/aiwp/organization/runtime.py) | `OrgRunAdmission` 仅在组织线程激活 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |
| **独立扩展 Agent Teams** | `send_member`、`read_team_context` | [`backend/extensions/sources/deerflow-extension-agent-teams/`](../../../../backend/extensions/sources/deerflow-extension-agent-teams/) | 安装 `deerflow-extension-agent-teams` 扩展时可用 | [modules/09](../modules/09-subagents-org-and-background-runtimes.md) |

---

## 5. 进程入口、CLI 命令与后台 Worker 索引

### 5.1 外部进程与命令行入口

| 入口名称 | 启动命令 / 模块 | 角色与职责 |
| --- | --- | --- |
| **Gateway 主服务（含 Embedded Runtime）** | `uv run --project backend uvicorn app.gateway.app:app --host 127.0.0.1 --port 8001` | 唯一核心 Python 后端进程（本地 `make dev` / 生产 `docker-compose.yml` 均启单 Worker） |
| **DeerFlow CLI / TUI & 扩展管理** | `uv run --project backend deerflow ...`（[`deerflow/tui/cli.py::main`](../../../../backend/packages/harness/deerflow/tui/cli.py)） | 终端交互工作台及 `deerflow extensions install/upgrade/list/enable/disable/remove` 事务管理 |
| **AIWP 数据库迁移 CLI** | `uv run --project backend python -m app.aiwp.persistence.cli --config config.yaml upgrade head`（[`app/aiwp/persistence/cli.py`](../../../../backend/app/aiwp/persistence/cli.py)） | 独立维护 `aiwp_alembic_version`（24 个修订，PG 事务锁 `714150001`） |
| **Data Agent Excel/CSV 导出子进程** | `exports_worker.py`（[`app/aiwp/data_agent/exports_worker.py`](../../../../backend/app/aiwp/data_agent/exports_worker.py)） | 按导出请求临时拉起的独立 Python 子进程（隔离 `openpyxl` 内存与 CPU，配合 `integerai-tabular` 防公式注入） |
| **Custom Connector 隔离容器守护进程** | [`app/aiwp/business/connector_worker/supervisor.py`](../../../../backend/app/aiwp/business/connector_worker/supervisor.py) | 独立 Docker 容器运行第三方 Python 连接器代码，网络/文件系统隔离 |
| **可选 LangGraph Studio 入口** | [`backend/langgraph.json`](../../../../backend/langgraph.json) → `make_lead_agent` | 仅用于本地 LangGraph Studio 可视化调试，**不是**生产主路径 |

### 5.2 Gateway 进程内后台协程 / Worker 一览

以下所有常驻后台循环均在 Gateway `lifespan` 启动，并在停机阶段按逆序优雅排空（drain）：

| 归属层 | Service / Worker 名称 | 源码位置 | 职责简述 |
| --- | --- | --- | --- |
| **宿主 Runtime** | `RunManager` 心跳与孤儿回收任务 | [`deerflow/runtime/runs/manager.py`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py) | 定期刷新本地运行中 Run 租约，并回收超期失联节点遗留的孤儿 Run |
| **宿主生命周期** | 回收站 24h 清理任务（`startup_trash_sweep_task`） | [`app/gateway/deps.py`](../../../../backend/app/gateway/deps.py) | 定时永久清理超过保留期的软删除项目/文档及孤立文件 |
| **宿主调度器** | `ScheduledTaskService` + `NotificationDeliveryWorker` | [`app/scheduler/service.py`](../../../../backend/app/scheduler/service.py) | 扫描到期定时任务、按租约推进 `occurrence`、可靠投递 IM 通知 Outbox |
| **宿主长任务** | `McpTaskService` | [`app/mcp_tasks/service.py`](../../../../backend/app/mcp_tasks/service.py) | 脱离 Agent 循环轮询长耗时 MCP 任务状态并回推结果 |
| **宿主批处理** | `SubagentBatchService` | [`app/subagent_batches/service.py`](../../../../backend/app/subagent_batches/service.py) | 并发推进 SQL 持久化的子智能体批处理子项并生成 JSONL 成果 |
| **宿主渠道** | `ChannelService` + `ChannelManager` | [`app/channels/service.py`](../../../../backend/app/channels/service.py) | 管理 10 类 IM 适配器的长连接/轮询与入站消息消费队列 |
| **AIWP 模型** | `ModelProviderService`（含 `ValidationService` 探测池） | [`app/aiwp/service.py`](../../../../backend/app/aiwp/service.py) | 异步执行供应商连通性与模型能力探测作业 |
| **AIWP 数据源 / Data Agent** | `DataSourceService` + `DataAgentService` | [`app/aiwp/data_sources/service.py`](../../../../backend/app/aiwp/data_sources/service.py)、[`app/aiwp/data_agent/service.py`](../../../../backend/app/aiwp/data_agent/service.py) | 管理元数据扫描任务、分析上下文清理与跨 Gateway 组织查询路由租约（`aiwp_data_query_routes`） |
| **AIWP 语义引擎** | `SemanticService`（3 个后台 Worker） | [`app/aiwp/semantic/service.py`](../../../../backend/app/aiwp/semantic/service.py) | ① 语义编译/续跑 Worker；② 向量索引增量/重建 Worker；③ 历史 SQL 挖掘纠偏 Worker |
| **AIWP 业务系统中心** | `BusinessCenterService`（3 个后台 Worker） | [`app/aiwp/business/service.py`](../../../../backend/app/aiwp/business/service.py) | ① 写操作执行/对账 Worker；② Custom Connector 打包安装 Worker；③ 远程 MCP 工具同步 Worker |
| **AIWP 知识中心** | `KnowledgeCenterService` | [`app/aiwp/knowledge_center/service.py`](../../../../backend/app/aiwp/knowledge_center/service.py) | 驱动分块文件上传至 WeKnora 及轮询文档索引解析进度 |
| **AIWP 浏览器治理** | `BrowserGovernanceService` | [`app/aiwp/browser_governance/service.py`](../../../../backend/app/aiwp/browser_governance/service.py) | 订阅 Redis 全局域名出口策略修订广播、对账超时会话与下载账本 |
| **AIWP 智能组织** | `OrganizationService`（2 个后台 Worker） | [`app/aiwp/organization/service.py`](../../../../backend/app/aiwp/organization/service.py) | ① Outbox 命令派发与租约调度 Worker；② 任务完成后经验提炼（Learning）Worker |
| **AIWP MCP OAuth** | `McpInteractiveOAuthService` | [`app/aiwp/mcp_oauth/service.py`](../../../../backend/app/aiwp/mcp_oauth/service.py) | 注册交互式 OAuth 令牌刷新回调并定期清理过期 OAuth `state` |
