# 业务模块 01：用户、认证、权限与多层次资源隔离

> [← 返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [核心专题三：Gateway HTTP 管道](../core/03-gateway-lifecycle-and-http-pipeline.md) ｜ [下一章：模型管理与运行时 →](./02-model-providers-and-runtime.md)

**真实用户动作开场**：新员工小王在浏览器输入账号密码登录 IntegerAI，点击进入“会话列表”试图查看某条会话，同时不小心复制了同事小李的一条 `thread_id` 链接粘贴进地址栏；与此同时，平台管理员老张在用户管理页将一名离职员工账号停用。后端必须在毫秒内同时完成：身份签发、防 CSRF 伪造、跨用户 404 隔离、以及停用账号后的全链路实时阻断。

---

## 1. 职责与边界

- **解决什么问题**：统一建立调用方身份（Authentication）、控制接口与资源操作权限（Authorization）、维护本地账号生命周期（首启初始化、密码强度、登录限流、强制改密、`token_version` 吊销）、支持程序化访问令牌（PAT）与企业 OIDC/SSO 登录，并把身份安全地向下传播到 SQL Repository、文件目录与 Agent 执行层。
- **谁使用**：所有 Web 用户、管理员（`admin` / `business_admin`）、外部自动化脚本（PAT）、IM 渠道 / 定时调度等内部可信进程。
- **依赖哪些模块**：宿主数据库 `users` / `personal_access_tokens` / `login_throttle` / `user_preferences`；Harness `deerflow/runtime/user_context.py`（`ContextVar`）与 `deerflow/authz/`；AIWP 各扩展的 `account_disabled` / `session_ended` 清理钩子。
- **哪些工作交给外部系统**：当启用 OIDC/SSO 时，身份核验与 MFA 由企业 IdP（如飞书/Okta/Keycloak）完成，本系统通过 PKCE + State Cookie 换取 OIDC 身份后在本地 `users` 表自动建档或关联（`user_provisioning.py`）。

---

## 2. 代码地图与首处断点

| 层次 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **HTTP 认证网关** | [`backend/app/gateway/auth_middleware.py`](../../../../backend/app/gateway/auth_middleware.py) | `AuthMiddleware.dispatch()`、`_PUBLIC_PATH_PREFIXES`、`_PUBLIC_EXACT_PATHS` |
| **CSRF 与来源防护** | [`backend/app/gateway/csrf_middleware.py`](../../../../backend/app/gateway/csrf_middleware.py) | `CSRFMiddleware.dispatch()`、`is_allowed_auth_origin()`、`should_check_csrf()` |
| **认证与用户管理路由** | [`backend/app/gateway/routers/auth.py`](../../../../backend/app/gateway/routers/auth.py)、[`admin_users.py`](../../../../backend/app/gateway/routers/admin_users.py) | `login_local`、`register`、`logout`、`change_password`、`create_pat`、`oauth_login`/`oauth_callback`、`update_user_status`、`reset_user_password` |
| **认证核心逻辑** | [`backend/app/gateway/auth/`](../../../../backend/app/gateway/auth/) | `jwt.py`、`password.py`（bcrypt 异步卸载）、`pat.py`（`_PAT_ROUTE_RULES`）、`oidc.py`、`account_policy.py`（`require_account`）、`login_throttle.py`、`local_provider.py`、`user_management.py` |
| **HTTP 权限与归属** | [`backend/app/gateway/authz.py`](../../../../backend/app/gateway/authz.py)、[`internal_auth.py`](../../../../backend/app/gateway/internal_auth.py) | `@require_permission`、`AuthContext`、`resolve_route_permissions()`、`is_valid_internal_auth_token()` |
| **Harness 执行层授权** | [`backend/packages/harness/deerflow/authz/`](../../../../backend/packages/harness/deerflow/authz/) | `AuthorizationProvider`、`RbacAuthorizationProvider`、`GuardrailAuthorizationAdapter`、`apply_tool_authorization`、`resolve_skill_authorization`、`authorize_sandbox_execution`、`plugin_authz.py` |
| **AIWP 业务管理角色** | [`backend/app/aiwp/role_policy.py`](../../../../backend/app/aiwp/role_policy.py) | `BUSINESS_ADMIN_ROLE`、`BUSINESS_MANAGEMENT_ROLES = {"admin", "business_admin"}` |

> **第一处值得打断点的位置**：[`backend/app/gateway/auth_middleware.py:92`](../../../../backend/app/gateway/auth_middleware.py#L92)（`AuthMiddleware.dispatch`）。  
> **原因**：除了 `/health`、登录和 Webhook 等显式公开路径，**所有 HTTP 请求（包括全部 AIWP 扩展路由）都必须从这里建立 `request.state.user`、`request.state.auth_source`、`request.state.auth` 和 `user_context` `ContextVar`**。在这里打断点可以一眼看清身份从 Cookie、Bearer PAT 还是 Internal Header 进来，以及为何被拒或放行。

---

## 3. 配置与执行

### 3.1 四种身份载体与信任边界

| 身份载体 | `auth_source` 值 | 凭证格式与校验 | 能力范围与硬限制 |
| --- | --- | --- | --- |
| **Web 会话** | `"session"` | HttpOnly `access_token` Cookie（JWT，含 `sub` 与 `token_version`），配合 Double Submit `csrf_token` Cookie + `X-CSRF-Token` Header | 拥有用户完整权限；**AIWP 所有业务管理与交互写接口强制要求 `auth_source == "session"` 且校验 `X-Expected-User-Id`** |
| **个人访问令牌（PAT）** | `"pat"` | `Authorization: Bearer dfp_<base62(32B)>`，库中只存 SHA-256 摘要，常量时间比对；免 CSRF | **双层收窄**：① 仅允许访问 [`pat.py::_PAT_ROUTE_RULES`](../../../../backend/app/gateway/auth/pat.py#L60-L126) 显式列举的 Threads/Runs/Projects/Trash 路由（其余一律 403）；② Scope 仅取用户实时权限交集；③ **即便 admin 生成的 PAT 也被强制剥离 `is_admin` 与 `admin` 角色**（[`app.py:1126-1128`](../../../../backend/app/gateway/app.py#L1126-L1128)） |
| **受信任内部调用** | `"internal"` | `X-DeerFlow-Internal-Auth`（进程共享令牌）+ 可选 `X-DeerFlow-Owner-User-Id` | 仅限本机 IM 渠道、定时任务、内部工作流调用；若带 `owner_user_id` 会在 `AuthMiddleware` 实时 `require_account()` 校验该账号未停用；只有内部调用可保留 `non_interactive`/`disable_clarification`/外部 `system` 消息 |
| **开发免认证覆盖** | `"auth_disabled"` | 仅当环境变量开启免认证开发模式 | 映射为固定开发用户；启动时会打印醒目警告，且原生 Browser Live WebSocket 严格模式仍拒绝免认证回退 |

### 3.2 管理员配置与热更新边界

- **首次引导**：首次启动检测 `users` 表无 `admin` 时**不会自动创建弱密码账号**，而是在日志提示运维访问 `/setup` → `POST /api/v1/auth/initialize` 创建首个管理员。
- **登录限流与 RBAC**：`auth.local.throttle_storage`（`memory` / `db`）属于 `STARTUP_ONLY_FIELDS` 需重启生效；但失败次数阈值（`max_login_attempts`）与锁定时长（`lockout_seconds`）支持热读。Harness 层 RBAC 开关 `authorization.enabled` 在请求/装配时实时生效。
- **何时重新校验权限**：不仅是 HTTP 入口！当管理员调用 `PATCH /api/v1/admin/users/{uid}/status` 停用账号或重置密码时，会递增 `users.token_version` 并触发扩展 `disable_account_policy_resources()`：
  - 旧 JWT 立即因 `token_version` 不匹配报 `401 token_invalid`。
  - 业务系统中心立即吊销其 OAuth 令牌、清空个人静态凭据、取消待确认/排队写操作。
  - 浏览器治理立即递增 `revocation_epoch` 并关闭其企业隔离会话。
  - AIWP 模型与数据源在每一次物理 HTTP 出站与 SQL 派发前仍实时重读 `UserRow`。

---

## 4. 接口与数据

### 4.1 主要 HTTP 接口

- **认证路由（`/api/v1/auth`，[`routers/auth.py`](../../../../backend/app/gateway/routers/auth.py)）**：`POST /login/local`、`POST /register`、`POST /logout`、`POST /change-password`、`GET /me`、`POST /me/presence`、`PATCH /me/username`、`POST/GET/DELETE /pats`、`GET /setup-status`、`POST /initialize`、`GET /providers`、`GET /oauth/{provider}`、`GET /callback/{provider}`。
- **用户偏好（`/api/v1/auth/preferences`，[`routers/user_preferences.py`](../../../../backend/app/gateway/routers/user_preferences.py)）**：`GET ""`、`PATCH ""`（强制 `session` + `X-Expected-User-Id`）。
- **管理员用户管理（`/api/v1/admin/users`，[`routers/admin_users.py`](../../../../backend/app/gateway/routers/admin_users.py)）**：`GET ""`、`GET /search`、`POST ""`（创建用户）、`PATCH /{user_id}`（改角色：`admin`/`business_admin`/`user`）、`PATCH /{user_id}/username`、`PATCH /{user_id}/status`（启停账号）、`POST /{user_id}/reset-password`。

### 4.2 核心数据表（宿主迁移链）

| 表名 | ORM 类 | 关键列与唯一性 | 所有权与并发/安全语义 |
| --- | --- | --- | --- |
| `users` | `UserRow`（[`persistence/user/model.py`](../../../../backend/packages/harness/deerflow/persistence/user/model.py)） | `id` (UUID PK)、`email`、`username`、`password_hash`、`system_role` (`admin`/`business_admin`/`user`)、`is_active`、`must_change_password`、`token_version`、`oauth_provider`/`oauth_id`（PG 部分唯一索引 `0018`）、`last_login_at` | 账号生命周期单一事实源；修改密码/停用必须递增 `token_version` 使全量旧 JWT 立即失效；保护最后一名管理员不可自我降权或停用（`LastAdminRemainsError`） |
| `user_preferences` | `UserPreferenceRow` | `(user_id, key)` 逻辑关联、`value`（如 `last_used_model_name`、界面语言、默认执行模式） | 归属单用户；`last_used_model_name` 仅由成功准入的 Run 写入，普通偏好 PATCH 不能伪造覆盖 |
| `personal_access_tokens` | `PersonalAccessTokenRow` | `id`、`user_id`、`name`、`token_digest`（SHA-256 索引）、`scopes` (JSON)、`expires_at`、`revoked_at`、`last_used_at` | 原文仅创建时展示一次；`last_used_at` 按 300s 节流异步更新避免高频写放大 |
| `login_throttle` | `LoginThrottleRow` | 客户端 IP / 失败计数 / 锁定截止时间 | 支持内存或 SQL 表存储；防止暴力撞库 |

---

## 5. 逐步跟读（成功路径 + 拒绝分支）

### 5.1 核心成功路径：Web 会话查询自有会话列表（`POST /api/threads/search`）

| 步 | 调用方 | 被调符号与位置 | 关键输入 / 状态变化 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | Uvicorn | [`TraceMiddleware.__call__`](../../../../backend/app/gateway/trace_middleware.py#L45) | 绑定 `X-Trace-Id` 到 `ContextVar` 并写入响应头 | 异步协程 |
| 2 | Trace | [`CSRFMiddleware.dispatch`](../../../../backend/app/gateway/csrf_middleware.py#L222) | `POST` 触发检查；无 `Authorization` 头，故常量时间比对 `Cookie[csrf_token]` 与 `Header[X-CSRF-Token]` 通过 | 异步协程 |
| 3 | CSRF | [`AuthMiddleware.dispatch`](../../../../backend/app/gateway/auth_middleware.py#L92) | 读取 `Cookie[access_token]` → 调 `get_current_user_from_request()` 验证 JWT 签名/过期/库内 `UserRow` 及 `token_version`/`is_active` | 异步协程 + DB 读 |
| 4 | AuthMiddleware | [`resolve_route_permissions`](../../../../backend/app/gateway/authz.py) + `set_current_user(user)` | 构造 `request.state.auth = AuthContext(user, permissions)`，写入 `deerflow.runtime.user_context` `ContextVar`（`finally` 中 `reset_current_user`） | 异步协程 |
| 5 | FastAPI | [`routers/threads.py::search_threads`](../../../../backend/app/gateway/routers/threads.py#L1294) | `@require_permission("threads", "read")` 直接复用 `request.state.auth` 放行；调用 `ThreadMetaStore.search()` 自动读取 `ContextVar` 中的 `user_id` 过滤行，仅返回本人非组织会话 | 异步协程 + DB 读 |

### 5.2 源码可证拒绝分支 1：用合法 Cookie 跨用户访问他人线程

- 请求 `GET /api/threads/{colleague_thread_id}/state`：
  1. `AuthMiddleware` 通过认证，建立小王的 `user_id`。
  2. 路由装饰器 `@require_permission("threads", "read", owner_check=True)`（[`authz.py:958-1099`](../../../../backend/app/gateway/authz.py#L958-L1099)）调用 `thread_store.check_access(thread_id, user_id)`。
  3. 数据库发现该线程 `user_id != 小王`，直接抛出 **HTTP `404 Not Found`**（刻意返回 404 而非 403，防止通过状态码枚举他人存在的 `thread_id`）。

### 5.3 源码可证拒绝分支 2：携带垃圾 `Authorization: Bearer bad` 头 + 合法 Cookie 访问 API

- 在 [`auth_middleware.py:125-150`](../../../../backend/app/gateway/auth_middleware.py#L125-L150)：只要存在 `Authorization` 请求头（且非免认证模式），就强制走 `authenticate_pat()`，验证失败直接返回 **`401 {"detail": "Invalid token"}`**，**绝不静默回退到 Cookie**！这一不变量同时保证了 `CSRFMiddleware` 跳过带 `Authorization` 请求的安全性（攻击者无法用垃圾 Bearer 头绕过 CSRF 去盗用受害者 Cookie）。
- 若 PAT 合法但请求了未在 `_PAT_ROUTE_RULES` 中列出的接口（例如 `/api/memory` 或任何 `/api/aiwp/v1/*`），在 L145–149 直接返回 **`403 "PAT credentials are not permitted on this route"`**。

---

## 6. 与 Agent 的关系

身份与权限通过 **五道连续防线** 贯通 HTTP 到 Agent 执行内核：

1. **HTTP 入口**：`AuthMiddleware` 建立 `request.state.user` 与 `user_context` `ContextVar`。
2. **Run 准入清洗**：[`services.py::inject_authenticated_user_context()`](../../../../backend/app/gateway/services.py#L898-L976) 清除客户端伪造的 `user_id`/`is_internal`/`__run_policies`，写入服务端权威 `user_id`、`user_role`、`oauth_provider`。
3. **Layer-1（装配期可见性过滤）**：`assemble_lead_agent()` 调用 `apply_tool_authorization()`、`filter_available_skills_by_authorization()` 与 `_authorize_model_name()`，未授权的工具和模型**连 Schema 都不会暴露给 LLM**。
4. **Layer-2（执行期护栏拦截）**：`GuardrailMiddleware(GuardrailAuthorizationAdapter)` 在 `wrap_tool_call` 中对每次工具调用复查 `AuthorizationProvider`；`SandboxMiddleware` 复查 `sandbox:execute`。
5. **AIWP 业务域二次实时鉴权**：每个 AIWP 业务扩展都不信任静态快照中的角色，而是在真正发模型 HTTP、查 SQL、调外部业务写接口、检索知识库前，于短事务或 `before_dispatch` 中**重读 `UserRow` 与实时 Grant**。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_auth_middleware.py`](../../../../backend/tests/test_auth_middleware.py)、`tests/test_pat_*.py`、`tests/test_rbac_*.py`、`tests/test_csrf_middleware.py`、`tests/test_admin_users*.py`。
- **应观察变量**：`request.state.user`、`request.state.auth_source`、`request.state.auth.permissions`、`get_effective_user_id()`、`user.token_version`。
- **常见错误与改动同步项**：
  - 新增无需登录的公开路由时，必须同时核对 `auth_middleware.py::_PUBLIC_*`、`csrf_middleware.py` 与 `deerflow/extensions/gateway.py::_HOST_PUBLIC_*`（防止扩展遮蔽）。
  - 新增支持 PAT 访问的路由时，必须同步更新 `pat.py::PAT_ALLOWED_SCOPES`、`_PAT_ROUTE_RULES` 以及对应路由的 `@require_permission` 装饰器。
  - 在异步函数跨线程（`asyncio.to_thread` / 线程池）或派发后台任务时，切勿假设 `user_context` 会自动跨事件循环传播——文件与装配请用 `run_file_io`/`run_assembly`，后台服务必须显式传递 `user_id`。
- **一句话总结**：AIWP 采用“Gateway 强失败认证与 CSRF 防护 → `ContextVar` 归属隔离 → Layer-1 装配隐藏 → Layer-2 工具护栏 → AIWP 业务域出站前重读 `UserRow`”的五层纵深身份体系。
- **源码自测小问题**：如果一位系统管理员（`system_role == "admin"`）生成了一枚拥有全部允许 Scope 的 PAT，他能否用这枚 PAT 调用某个 AIWP 扩展里的 `require_admin` 管理接口？为什么？  
  - **参考答案**：**不能（双重拦截）**。第一，[`app/gateway/auth/pat.py:60-126`](../../../../backend/app/gateway/auth/pat.py#L60-L126) 的 `_PAT_ROUTE_RULES` 默认拒绝所有不在白名单内的路径（包括 `/api/aiwp/v1/*`），在 `AuthMiddleware` 即返回 403；第二，即使未来白名单放开，[`app/gateway/app.py:1126-1128`](../../../../backend/app/gateway/app.py#L1126-L1128) 的 `_resolve_extension_principal()` 也刻意对 `auth_source == AUTH_SOURCE_PAT` 剥离了 `is_admin` 与 `admin` 角色。
