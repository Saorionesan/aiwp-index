# 能力中心、技能、个人 MCP 与 Lark

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

员工想安装一个工具，界面上却有两个同名服务。先记录来源、作用域和服务器名，再看授权状态。没有明确作用域就无法确认按钮会改哪份配置。

## 页面怎样组合多种来源

[`capabilities/page.tsx · CapabilitiesPage`](../../../../frontend/src/app/workspace/capabilities/page.tsx#L9) 检查旧链接和 extensions 标签的角色限制。[`capability-center.tsx · CapabilityCenter`](../../../../frontend/src/components/workspace/capabilities/capability-center.tsx#L92) 合并目录、适配器安装结果、用户与部署 MCP、OAuth 状态、技能和前端扩展。`GET /api/capabilities/catalog` 对应 [`capabilities/hooks.ts · useCapabilityCatalog`](../../../../frontend/src/core/capabilities/hooks.ts#L26)。[`capabilities/hooks.ts · installationQuery`](../../../../frontend/src/core/capabilities/hooks.ts#L60) 的键含 adapter 和 userId。某个适配器失败时要看 unavailableAdapters，区分“尚未安装”和“未能读取”。

## 个人或部署 MCP

1. [`mcp/api.ts · configPath`](../../../../frontend/src/core/mcp/api.ts#L14) 对 user 选 `/api/mcp/personal/config`，对 deployment 选 `/api/mcp/config`。页面分别调用两个 useMCPConfig。管理者有共享编辑能力也不意味着每个编辑动作都针对共享配置。
2. [`mcp-server-editor-dialog.tsx`](../../../../frontend/src/components/workspace/capabilities/mcp-server-editor-dialog.tsx) → [`form.ts`](../../../../frontend/src/core/mcp/form.ts) 和 [`parse.ts`](../../../../frontend/src/core/mcp/parse.ts) 准备表单。[`mcp/api.ts · createMCPServers`](../../../../frontend/src/core/mcp/api.ts#L128)、updateMCPServer、updateMCPServerState 与 deleteMCPServer 按明确作用域操作。读取返回的掩码值不应被当成新密码。
3. 浏览器授权看 [`开始授权`](../../../../frontend/src/components/workspace/capabilities/capability-center.tsx#L235) → [`mcp/api.ts · startMCPOAuth`](../../../../frontend/src/core/mcp/api.ts#L209)，地址还要过 isSafeOAuthAuthorizationUrl。回到页面后核对 scope、server_name 和 OAuth 状态，再看 [`mcp_oauth.py · oauth_callback`](../../../../backend/app/gateway/routers/mcp_oauth.py#L144)。缓存失效后重新取配置。页面中显示连接不等于模型执行时仍有权。
4. 若命中共享权限拒绝，看 MCPConfigRequestError.isAdminRequired 与原始 HTTP 状态。浏览器侧还需确认是否复用了个人连接的编辑器草稿。

## 技能和集成

[`skill-gallery.tsx`](../../../../frontend/src/components/workspace/capabilities/skill-gallery.tsx) 使用 [`skills/hooks.ts`](../../../../frontend/src/core/skills/hooks.ts)，[`skills/api.ts · uploadSkillArchive`](../../../../frontend/src/core/skills/api.ts#L194) 走上传安装，导出前由 [`export.ts · loadSkillExportManifest`](../../../../frontend/src/core/skills/export.ts#L65) 展示清单，下载调用 downloadSkillExport 并临时创建浏览器地址。[`skill-export-dialog.tsx`](../../../../frontend/src/components/workspace/capabilities/skill-export-dialog.tsx) 要处理关闭后旧结果。聊天中的主动技能使用还需读 [`slash.ts`](../../../../frontend/src/core/skills/slash.ts) 和 [`usage.ts`](../../../../frontend/src/core/skills/usage.ts)。

[`lark-plugin-settings.tsx`](../../../../frontend/src/components/workspace/capabilities/lark-plugin-settings.tsx) 和 [`lark/api.ts`](../../../../frontend/src/core/integrations/lark/api.ts) 管 Lark 安装、配置和授权，[`lark/hooks.ts`](../../../../frontend/src/core/integrations/lark/hooks.ts) 更新状态。消息渠道连接另读 [渠道](channels.md)。[`extension-gallery.tsx`](../../../../frontend/src/components/workspace/capabilities/extension-gallery.tsx) 展示另一路插件贡献，加载机制见 [扩展](extensions.md)。

测试从 [`ownership.dom.test.tsx`](../../../../frontend/tests/unit/core/mcp/ownership.dom.test.tsx)、[`form.test.ts`](../../../../frontend/tests/unit/core/mcp/form.test.ts)、[`export.test.ts`](../../../../frontend/tests/unit/core/skills/export.test.ts)、[`hooks.dom.test.tsx`](../../../../frontend/tests/unit/core/integrations/lark/hooks.dom.test.tsx) 与 [`active-stack-and-gallery.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/capabilities/active-stack-and-gallery.dom.test.tsx) 开始。

**要点**　从卡片反查来源和作用域，再判断能否编辑、授权和调用。

**自测**　两个服务器同名就该共用一份 OAuth 状态吗？应该同时核对用户和 scope。
