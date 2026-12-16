# 当前用户、角色与资源边界

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

登录后能在侧栏看见项目，粘贴同事的线程地址却读不到。定位时把“谁在请求”“允许做哪类操作”“这条数据属于谁”分成三次检查。

## 请求中的身份从哪里来

1. [`auth.py · login_local`](../../../../backend/app/gateway/routers/auth.py#L395) 和 [`auth.py · oauth_callback`](../../../../backend/app/gateway/routers/auth.py#L1034) 是本地与外部登录入口。用户主记录在 [`model.py · UserRow`](../../../../backend/packages/harness/deerflow/persistence/user/model.py#L44)，偏好由 [`user_preferences.py`](../../../../backend/app/gateway/routers/user_preferences.py) 管理，个人访问令牌由 [`auth.py · create_pat`](../../../../backend/app/gateway/routers/auth.py#L696) 与 [`PAT 仓储`](../../../../backend/packages/harness/deerflow/persistence/personal_access_tokens) 维护。外部登录、Web 会话、个人访问令牌和可信内部调用适用范围不同。
2. 在 [`auth_middleware.py · dispatch`](../../../../backend/app/gateway/auth_middleware.py#L92) 停住。先看请求路径与公共路径判断，再看服务选择的 auth_source、用户 ID、账户状态和权限集合。PAT 还受可用路由限制。[`deps.py · get_current_user_from_request`](../../../../backend/app/gateway/deps.py#L1103) 对会话解码并重新读取用户，账户不可用、未登录或会话失效时不能继续。开发环境禁用认证有独立分支，勿用其结果推断生产权限。
3. [`authz.py · resolve_route_permissions`](../../../../backend/app/gateway/authz.py#L273) 参与创建 AuthContext。中间件设置当前用户并在离开时恢复。对 Java 开发者，ContextVar 可类比按执行上下文隔离的 ThreadLocal，但多个协程可共用线程。后台任务要按真实 owner 再绑定。[`auth.py · get_me`](../../../../backend/app/gateway/routers/auth.py#L567) 的 `GET /api/v1/auth/me` 返回 CurrentUserResponse，可与页面状态对照。
4. [`authz.py · require_permission`](../../../../backend/app/gateway/authz.py#L958) 装饰具体函数，检查动作、托管线程和 thread_store.check_access。401 先看身份，403 看权限，启用所有者检查时外部线程可表现为 404。[`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914) 再检查运行资源。[`services.py · strip_internal_context_keys`](../../../../backend/app/gateway/services.py#L823) 解释为什么浏览器提交内部标记不能获得后台执行身份。

## 为什么有登录态仍会在业务路由被拒绝

当页面开了多个标签，账号可能已切换。某些路由还会对照 `X-Expected-User-Id`。该值供服务端比较当前会话身份，不能代替登录。用例中的 u-demo 是标识别名，实际必须使用真实会话当前主体的规范化 ID。

|范围|具体检查|
|---|---|
|业务中心|[`router.py · session_actor`](../../../../backend/app/aiwp/business/router.py#L95) 要求 session。依赖 [`router.py · actor_id`](../../../../backend/app/aiwp/business/router.py#L102) 的路由要求单个有效预期用户头，格式问题可报 400，身份不符可报 403|
|智能组织|[`http.py · actor_id`](../../../../backend/app/aiwp/organization/http.py#L14) 还校验账户状态，[`http.py · request_key`](../../../../backend/app/aiwp/organization/http.py#L26) 检查请求幂等键和正文键一致性|
|知识中心|[`router.py · expected_actor`](../../../../backend/app/aiwp/knowledge_center/router.py#L79) 比较规范 UUID，文档上传另有 Idempotency-Key|
|数据源与分析|[`router.py · data_source_principal`](../../../../backend/app/aiwp/data_sources/router.py#L52) 要求交互会话，[`router.py · actor_for_request`](../../../../backend/app/aiwp/data_agent/router.py#L66) 对可选预期主体做比较。[`router.py · export_actor`](../../../../backend/app/aiwp/data_agent/router.py#L81) 为导出强制检查该头|
|业务语义|[`router.py · session_actor`](../../../../backend/app/aiwp/semantic/router.py#L113) 建立主体，[`router.py · write_actor`](../../../../backend/app/aiwp/semantic/router.py#L123) 另要求明确的预期用户|
|模型管理|[`gateway.py · principal_for_request`](../../../../backend/app/aiwp/gateway.py#L27) 区分 PAT、内部和普通请求。PAT 不获得跨用户模型管理权限|

用浏览器调试时先看响应错误和该路由实际依赖，再核实页面上的账号是否已切换。不要复制真实 cookie 或密钥到调试笔记。

## 列表能看见不等于可以写

`GET /api/projects` 调用 [`projects.py · list_projects`](../../../../backend/app/gateway/routers/projects.py#L127) → [`ProjectRepository.list`](../../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L98)，以当前用户和可选 status 过滤，再投影为 projects。详情 [`projects.py · get_project`](../../../../backend/app/gateway/routers/projects.py#L149) → [`sql.py · get`](../../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L88) 另查 owner。一个项目 ID 不能代表访问许可。管理员修改用户走 [`admin_users.py`](../../../../backend/app/gateway/routers/admin_users.py)，线程权限、[`组织授权`](../../../../backend/app/aiwp/organization/permissions.py)、[`业务工具授权`](../../../../backend/app/aiwp/business/models.py#L214) 还各自解释资源范围。`authorization.enabled` 影响工具等策略，不能据此跳过对真实登录和资源归属的检查。

身份写入模型上下文见 [`services.py · inject_authenticated_user_context`](../../../../backend/app/gateway/services.py#L898)。调试可比较 request.state、绑定 user_id 与 RunRecord.user_id，避免输出会话、头和凭据。改角色或列表范围时同时检查 [`test_auth_me_permissions.py`](../../../../backend/tests/test_auth_me_permissions.py)、[`test_authorization_route_permissions.py`](../../../../backend/tests/test_authorization_route_permissions.py)、[`test_projects_router.py`](../../../../backend/tests/test_projects_router.py) 及直接访问详情的分支。

**要点**　先查身份来源，再查资源自身的授权。

**自测**　项目返回 404 能证明它已被删除吗？不能。仓储对别人的行也可返回 None。

本章接口可按处理器查阅 [auth](../appendices/http.md#gateway-routers-auth) · [admin_users](../appendices/http.md#gateway-routers-admin-users) · [user_preferences](../appendices/http.md#gateway-routers-user-preferences)。
