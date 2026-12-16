# 用户登录、页面权限与账号切换

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户打开原会话的深链接，如果只看到登录页，先找出是服务端要求重新登录，还是浏览器收到接口错误后主动跳转。两条路径使用的执行环境不同。

## 从登录到第一次读取身份

1. [`登录页`](../../../../frontend/src/app/%28auth%29/login/page.tsx#L88) 校验 next 路径，再判断初始化状态与可用登录方式。`POST /api/v1/auth/login/local` 提交 URL 编码的 username、password、remember_me，username 取自邮箱输入。注册走 JSON。credentials 为 include。不要把请求体、Cookie 或凭据写进日志。
2. 登录失败看 parseAuthError 和 account_disabled。成功后确认 AuthProvider 的 user 及跳转分支。[`callback/page.tsx`](../../../../frontend/src/app/%28auth%29/auth/callback/page.tsx) 是前端回跳页，外部身份提供者的服务端回调另见 [`auth.py · oauth_callback`](../../../../backend/app/gateway/routers/auth.py#L1034)。校验目标路径从 [`next-path.ts`](../../../../frontend/src/core/auth/next-path.ts) 读。
3. 刷新工作区会进入 [`server.ts · getServerSideUser`](../../../../frontend/src/core/auth/server.ts#L22)。它用 React cache 包装服务器读取。静态、关闭认证的开发身份有独立入口。普通请求读取会话 Cookie，未携带时可先查 setup-status，已携带时请求 `GET /api/v1/auth/me`。登录状态不能由浏览器本地标志代替。
4. [`authenticated-shell.tsx · AuthenticatedContent`](../../../../frontend/src/components/auth/authenticated-shell.tsx#L47) 对结果做穷尽分支，登录成功把解析后的用户作为 initialUser 传入 [`AuthProvider.tsx · AuthProvider`](../../../../frontend/src/core/auth/AuthProvider.tsx#L54)。浏览器端 refreshUser 会再次读取、区分失败，logout 会清理本地身份并完成页面跳转。

|服务器结果|页面动作|
|---|---|
|authenticated|正常渲染后代，填入 AuthContext|
|needs_setup、system_setup_required|转到 /setup|
|password_change_required|转到强制改密路径。[`change-password/page.tsx`](../../../../frontend/src/app/%28auth%29/change-password/page.tsx) 自己还会检查当前身份|
|unauthenticated、account_disabled|分别走普通登录和明确的账号停用提示|
|gateway_unavailable|离线回退。登录检查异常和失去权限要区分|
|config_error|抛出配置错误，查内部网关配置|

## 管理员打开用户列表

从 [`users/page.tsx`](../../../../frontend/src/app/workspace/admin/users/page.tsx) 和 [`lifecycle.ts · canUseUserManagement`](../../../../frontend/src/core/auth/lifecycle.ts#L50) 开始。需要真实 session、admin、完成初始化和必要的改密。[`users-page.tsx`](../../../../frontend/src/components/workspace/admin/users/users-page.tsx) 组织工具栏、列表和对话框，[`users/hooks.ts · useAdminUsersQuery`](../../../../frontend/src/core/admin/users/hooks.ts#L80) 的键带 viewerId 和搜索参数，[`users/api.ts · searchAdminUsers`](../../../../frontend/src/core/admin/users/api.ts#L50) 请求 `GET /api/v1/admin/users/search`。跟到 [`admin_users.py · search_users`](../../../../backend/app/gateway/routers/admin_users.py#L70) 验证真正授权。页面不可见和 API 拒绝要分别测。

- 修改角色或状态通过 [`users/hooks.ts · useUpdateAdminUserRole`](../../../../frontend/src/core/admin/users/hooks.ts#L101)、useUpdateAdminUserStatus 失效当前管理员的列表。观察搜索词、目标稳定 ID、状态和 pending 调度信息。不能把发起停用等同于关联工作全部停止。
- 创建用户、重置密码等敏感表单可从 [`reset-user-password-dialog.tsx`](../../../../frontend/src/components/workspace/admin/users/reset-user-password-dialog.tsx) 和 [`users/hooks.ts · useFencedAction`](../../../../frontend/src/core/admin/users/hooks.ts#L193) 跟进。关注用户变化、请求取消、重复点击防护和结果不确定的提示。身份变化后旧请求结果不应回填新用户的表单。
- `hasPermission` 用于界面选择，[`authz.py · require_permission`](../../../../backend/app/gateway/authz.py#L958) 才是资源路由检查。[`lifecycle.ts · canUseBusinessCenter`](../../../../frontend/src/core/auth/lifecycle.ts#L65) 的条件与管理员页面不同，不宜把管理员访问条件复制到员工业务入口。

验证 [`server.test.ts`](../../../../frontend/tests/unit/core/auth/server.test.ts)、[`auth-provider.dom.test.tsx`](../../../../frontend/tests/unit/core/auth/auth-provider.dom.test.tsx)、[`fenced-action.dom.test.tsx`](../../../../frontend/tests/unit/core/admin/users/fenced-action.dom.test.tsx) 和 [`errors.test.ts`](../../../../frontend/tests/unit/core/admin/users/errors.test.ts)。改账户错误码时同步检查登录、刷新、受保护布局和全局 fetch。

**要点**　页面可见性按当前身份计算，服务器独立核对权限。

**自测**　普通 403 应该清空用户吗？[`fetcher.ts · fetch`](../../../../frontend/src/core/api/fetcher.ts#L64) 仅对明确的账户生命周期错误执行相应跳转。
