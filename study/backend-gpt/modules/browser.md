# 浏览器 Live、站点策略与人工交接

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

员工在聊天中打开网页，操作中途需要本人接管，随后还要让 Agent 继续。从页面看到的画面、控制权与业务确认是三项不同状态。

## 管理侧与控制侧

1. [`extension.py · install`](../../../../backend/app/aiwp/browser_governance/extension.py#L14) 要由 AIWP 的 browser_governance 配置触发。治理路由可以存在，启用后才注入 BrowserHandoffAdmission 与中间件。[`service.py · start`](../../../../backend/app/aiwp/browser_governance/service.py#L67) 需要启用配置、会话工厂和 PostgreSQL，才继续按运行配置绑定站点访问、治理钩子、跨实例协同与恢复对象。`control_backend=postgres_redis` 时尤其要核对控制存储与 Redis 依赖。
2. `POST /api/aiwp/v1/admin/browser/policies` → [`router.py · create`](../../../../backend/app/aiwp/browser_governance/router.py#L113) → [`store.py · create_policy`](../../../../backend/app/aiwp/browser_governance/store.py#L206)，管理员校验后写 DomainPolicyRow，并调用 [`service.py · apply_policy_change`](../../../../backend/app/aiwp/browser_governance/service.py#L200)。返回的 effective_status 区分 applied 和 pending_reconcile。无管理权限看 policy_scope_forbidden。`GET /api/aiwp/v1/browser/auth-states` 是当前用户的视图，[`router.py · list_auth`](../../../../backend/app/aiwp/browser_governance/router.py#L77) 读取登录态记录。
3. [`models.py`](../../../../backend/app/aiwp/browser_governance/models.py) 分开保存浏览器会话、域策略、授权状态、绑定、审计、交接及沙箱控制记录。站点访问走 [`site_access.py`](../../../../backend/app/aiwp/browser_governance/site_access.py) 和 [`site_adapters.py`](../../../../backend/app/aiwp/browser_governance/site_adapters.py)，下载记录见 [`download_ledger.py`](../../../../backend/app/aiwp/browser_governance/download_ledger.py)。排查只记录状态、版本和关联 ID，避免记录页面私密内容。

## 运行时跟读

第一处断点放 [`browser.py · navigate_browser`](../../../../backend/app/gateway/routers/browser.py#L99)。`POST /api/threads/{thread_id}/browser/navigate` 要求已有线程写权限。原生分支再次确认 Web 会话、线程归属和沙箱授权，再到 [`browser_live.py · navigate_with_proof`](../../../../backend/app/gateway/browser_live.py#L475)。另一路检查浏览器工具开关并导航截图。`/api/threads/{thread_id}/browser/stream` 由 [`browser.py · browser_stream`](../../../../backend/app/gateway/routers/browser.py#L252) 建立 WebSocket，独立校验身份、来源、权限、帧格式，进入 Live 或帧与输入任务。HTTP 事件流的 end 无法代表这个连接的生命周期。

[`handoffs.py · awrap_tool_call`](../../../../backend/app/aiwp/browser_governance/handoffs.py#L218) 关注 browser_ 开头的工具。普通返回直接交还。若 Command 中对应 ToolMessage 的 browser_event 为 needs_human、oa_submit_requires_live 或 privacy_stage_active，且为可用会话，服务在控制锁内登记 handoff、暂停 Agent 控制，输出 browser_handoff 事件并 interrupt。登记失败或会话关闭时看原始返回，不能假定已生成交接。

恢复时 [`handoffs.py · prepare`](../../../../backend/app/aiwp/browser_governance/handoffs.py#L178) 校验交接，匹配原调用后返回控制已交回的工具消息，提醒模型检查当前页面。授权撤回或定位不匹配要看 auth_revoked、confirmation_invalid。交回控制并不能证明外部表单已经生效。业务中心写入另查 Operation。

改动核对 [`test_aiwp_browser_governance_api.py`](../../../../backend/tests/test_aiwp_browser_governance_api.py)、[`test_aiwp_browser_enterprise.py`](../../../../backend/tests/test_aiwp_browser_enterprise.py) 和 [`test_aiwp_browser_auth_states.py`](../../../../backend/tests/test_aiwp_browser_auth_states.py)。

**要点**　先定位具体浏览器会话，再看谁拥有控制权及哪次调用在等待。

**自测**　收到一帧网页画面就能证明 Agent 仍可操作吗？帧传输与控制状态分开维护。

本章接口可按处理器查阅 [browser](../appendices/http.md#gateway-routers-browser) · [browser_governance](../appendices/http.md#aiwp-browser-governance-router)。
