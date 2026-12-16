# 工具、技能、MCP 与集成

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

用户给个人 MCP 添加了一个服务，列表显示已启用，模型却从未调用。依次检查发现、呈现、执行三处，这也适用于内置工具和 AIWP 动态能力。

## 工具从哪里获得名字

1. `config.example.yaml` 中的 [`ls 配置`](../../../../config.example.yaml#L1381) 通过 use 指向 [`tools.py · ls_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2586)。[`tools.py · get_available_tools`](../../../../backend/packages/harness/deerflow/tools/tools.py#L102) 按工具组和运行能力收集、去重。内置工具、启用的 MCP、ACP 和 Python 插件不一定都来自 YAML 的 tools。社区搜索、抓取等实现集中在 [`community`](../../../../backend/packages/harness/deerflow/community)，需看具体 use。
2. [`授权集合`](../../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L1227) 经过 [`tool_filter.py · apply_tool_authorization`](../../../../backend/packages/harness/deerflow/authz/tool_filter.py#L22)，再由 [`tool_search.py · assemble_deferred_tools`](../../../../backend/packages/harness/deerflow/tools/builtins/tool_search.py#L250) 装配延迟工具与补充工具。[`mcp_routing_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/mcp_routing_middleware.py) 和 [`deferred_tool_filter_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/deferred_tool_filter_middleware.py) 影响本轮请求。调试时对照工具原名、最终名称、promoted、模型实际请求中的 tools。看到配置项并不能保证模型在这一轮拿到了它。
3. 对普通工具，框架调用工具包装器后进入实现。[`tool_error_handling_middleware.py · awrap_tool_call`](../../../../backend/packages/harness/deerflow/agents/middlewares/tool_error_handling_middleware.py#L327) 可能返回错误 ToolMessage。对于 AIWP，直接去找对应模块的 awrap_tool_call 和服务端授权，不要只搜同名 @tool。

## Skill 为什么还要读文件

`GET /api/skills` → [`skills.py · list_skills`](../../../../backend/app/gateway/routers/skills.py#L402) 取候选并过滤，返回 SkillsListResponse。安装包入口 [`skills.py · upload_and_install_skill`](../../../../backend/app/gateway/routers/skills.py#L461) 与 [`installer.py`](../../../../backend/packages/harness/deerflow/skills/installer.py) 处理包，[`projection.py`](../../../../backend/packages/harness/deerflow/skills/projection.py) 决定可用投影，[`catalog.py · SkillCatalog`](../../../../backend/packages/harness/deerflow/skills/catalog.py#L123) 提供搜索。技能是说明、资源和可选脚本。读取 `SKILL.md` 本身不会执行脚本。

[`skill_activation_middleware.py · awrap_model_call`](../../../../backend/packages/harness/deerflow/agents/middlewares/skill_activation_middleware.py#L970) 在模型请求前处理技能激活，[`skill_tool_policy_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/skill_tool_policy_middleware.py) 约束工具，[`thread_state.py · merge_skill_context`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L274) 合并上下文。审查走 [`审查实现`](../../../../backend/packages/harness/deerflow/skills/review)。集成安装另见 [`capabilities.py · install`](../../../../backend/app/gateway/routers/capabilities.py#L37) 与 [`integrations.py`](../../../../backend/app/gateway/routers/integrations.py)，全局可见的资源包和用户自己的授权连接要分别核实。

## 一条个人 MCP 路径

|断点|读写与下一跳|
|---|---|
|[`mcp.py · get_mcp_configuration`](../../../../backend/app/gateway/routers/mcp.py#L1151)、[`personal_mcp.py`](../../../../backend/app/gateway/routers/personal_mcp.py)|分别查询部署与个人配置，动态变更后看 [`工具缓存`](../../../../backend/packages/harness/deerflow/mcp/cache.py)，以及新 Run 的发现结果|
|[`mcp_oauth.py · start_oauth`](../../../../backend/app/gateway/routers/mcp_oauth.py#L131)|`POST /api/mcp/oauth/start` 从当前会话取得身份，建立 ConnectionKey，调用 [`service.py · begin`](../../../../backend/app/aiwp/mcp_oauth/service.py#L120)，返回授权跳转所需数据|
|[`mcp_oauth.py · oauth_callback`](../../../../backend/app/gateway/routers/mcp_oauth.py#L144)|`GET /api/mcp/oauth/callback` 检查参数和会话，[`service.py · callback`](../../../../backend/app/aiwp/mcp_oauth/service.py#L151) 交换授权并保存结果、重定向。记录位于 [`models.py`](../../../../backend/app/aiwp/mcp_oauth/models.py)，运行时按主体、scope、服务名与配置指纹取用|
|[`user_tools.py · get_user_mcp_tools`](../../../../backend/packages/harness/deerflow/mcp/user_tools.py#L52) → [`tools.py · get_mcp_tools`](../../../../backend/packages/harness/deerflow/mcp/tools.py#L889)|加载可用工具，绑定当前所有者，远端协议交给 [`client.py`](../../../../backend/packages/harness/deerflow/mcp/client.py) 与 [`session_pool.py`](../../../../backend/packages/harness/deerflow/mcp/session_pool.py)|
|[`user_tools.py · _guard`](../../../../backend/packages/harness/deerflow/mcp/user_tools.py#L20)|调用时比较 runtime 用户，重新读变动的配置，再检查个人访问。禁用、删除或用户不一致可在这里抛 ToolException，正常则 await 原协程|

业务中心的远端 MCP 另有连接、授权、版本与写确认，见 [业务中心](business.md)。普通 MCP 长任务另见 [后台任务](background.md)。改发现流程要同步核对 [`test_mcp_cache_tool_assembly.py`](../../../../backend/tests/test_mcp_cache_tool_assembly.py)、[`test_mcp_user_scoped_auth.py`](../../../../backend/tests/test_mcp_user_scoped_auth.py)、[`test_mcp_oauth.py`](../../../../backend/tests/test_mcp_oauth.py)、[`test_skills_router_authz.py`](../../../../backend/tests/test_skills_router_authz.py) 和 [`test_lead_agent_skills.py`](../../../../backend/tests/test_lead_agent_skills.py)。

**要点**　配置、模型声明和真实调用权限分三次验证。

**自测**　服务在装配后被禁用，旧工具对象一定还能用吗？个人 MCP 的 _guard 会再次检查。

本章接口可按处理器查阅 [skills](../appendices/http.md#gateway-routers-skills) · [integrations](../appendices/http.md#gateway-routers-integrations) · [mcp](../appendices/http.md#gateway-routers-mcp) · [personal_mcp](../appendices/http.md#gateway-routers-personal-mcp) · [mcp_oauth](../appendices/http.md#gateway-routers-mcp-oauth) · [capabilities](../appendices/http.md#gateway-routers-capabilities)。
