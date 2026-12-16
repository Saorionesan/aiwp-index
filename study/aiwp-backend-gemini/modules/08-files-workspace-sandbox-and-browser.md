# 业务模块 08：文件、Workspace、Sandbox 与 Browser Use V4 治理

> [← 上一章：Data Agent 语义引擎](./07-semantic-engine.md) ｜ [返回主文档](../BACKEND_ARCHITECTURE.md) ｜ [下一章：多智能体、智能组织与后台运行时 →](./09-subagents-org-and-background-runtimes.md)

**真实用户动作开场**：场景 A——运营同学上传了一份 `sales_q4.xlsx` 到会话，让 Agent 用 Python 清洗画图并导出成可下载的 `report.pdf`；场景 B——财务同学让 Agent 打开企业内部 BI 网页导出月度报表，Agent 在隔离浏览器中遇到登录页自动触发 **人工接管（Handoff）**，财务在前端 Live 画面中亲自完成 SSO 登录并归还控制权，Agent 随后在平台上限与源端权限交集内导出 CSV 并落入会话 `outputs/`。

---

## 1. 职责与边界

本模块包含紧密协作的两大执行环境子系统：

1. **文件、Workspace 与 Sandbox（宿主核心 + 扩展 Provider）**：管理用户上传文件的原子暂存与 `markitdown` 转换、虚拟路径 `/mnt/user-data/{uploads,workspace,outputs}` 到宿主机/容器的隔离映射、沙箱命令/文件执行（6 套宿主 Provider + `shared-opensandbox` 扩展）、`present_files` 成果交付与防穿越下载、`workspace_changes` 变更追踪及可选 `LocalFsBlobStore`。
2. **Browser Use V4 与企业浏览器治理（`community/browser_automation/` + `routers/browser.py` + `app/aiwp/browser_governance/`）**：提供原生 Chromium 匿名管道（Local）和受管 OpenSandbox 签名转发通道（Managed）两套底层运行时，配合 17 个 `browser_*` 工具、Live v2 实时音画/接管 WebSocket 协议，以及企业级域名出口策略、个人加密登录态、OA 草稿/BI 只读三方权限交集、原生下载双阶段账本和跨 Worker PG+Redis 连续性。

- **依赖边界**：默认 `LocalSandboxProvider` 关闭 `allow_host_bash: false`（不具备容器级安全隔离，也不允许直接跑 shell）；生产环境使用 AIO / OpenSandbox / Shared OpenSandbox 等容器级 Provider。Browser Governance 强依赖 **PostgreSQL（`aiwp_0014`）**，多 Worker 续传强依赖 PostgreSQL + Redis。

---

## 2. 代码地图与首处断点

| 子域 | 关键文件 | 核心类 / 函数 |
| --- | --- | --- |
| **路径、上传、成果与工作区** | [`deerflow/config/paths.py`](../../../../backend/packages/harness/deerflow/config/paths.py)、[`deerflow/uploads/manager.py`](../../../../backend/packages/harness/deerflow/uploads/manager.py)、[`routers/{uploads,artifacts,thread_files}.py`](../../../../backend/app/gateway/routers/)、[`app/gateway/workspace_files.py`](../../../../backend/app/gateway/workspace_files.py)、[`deerflow/workspace_changes/`](../../../../backend/packages/harness/deerflow/workspace_changes/)、[`deerflow/storage/`](../../../../backend/packages/harness/deerflow/storage/) | `Paths.resolve_virtual_path()`、`claim_unique_filename()`、`UploadsMiddleware`、`present_file_tool`、`LocalFsBlobStore` |
| **Sandbox 抽象与 Provider** | [`deerflow/sandbox/{sandbox,sandbox_provider,tools,middleware}.py`](../../../../backend/packages/harness/deerflow/sandbox/)、[`sandbox/local/`](../../../../backend/packages/harness/deerflow/sandbox/local/)、[`community/{aio_sandbox,opensandbox,e2b_sandbox,boxlite,tenki}/`](../../../../backend/packages/harness/deerflow/community/)、[`examples/deerflow-extension-shared-opensandbox/`](../../../../examples/deerflow-extension-shared-opensandbox/) | `Sandbox`、`SandboxProvider`、`SandboxMiddleware`、`bash`/`ls`/`read_file`/`write_file`/`str_replace`、`SharedOpenSandboxProvider` |
| **Browser 底层与 Live WS** | [`deerflow/community/browser_automation/`](../../../../backend/packages/harness/deerflow/community/browser_automation/)（`chromium_pipe.py`, `cdp_transport.py`, `cdp_forwarder.py`, `cdp_session.py`, `egress.py`, `policy.py`, `site_context.py`, `download_spool.py`, `tools.py`）、[`routers/browser.py`](../../../../backend/app/gateway/routers/browser.py)、[`app/gateway/browser_{capability,identity,live,protocol,routing}.py`](../../../../backend/app/gateway/) | `NativeBrowserManager`、`SignedBrowserChannel`、`BrowserForwarder`、`BrowserEgressProxy`、17 个 `browser_*` 工具、`LiveBrowserConnection`、`LiveRestRouter` |
| **AIWP Browser Governance** | [`app/aiwp/browser_governance/`](../../../../backend/app/aiwp/browser_governance/)（`extension.py`, `models.py`, `store.py`, `policy.py`, `site_access.py`, `site_adapters.py`, `bi_scope.py`, `auth_states.py`, `handoffs.py`, `download_ledger.py`, `pg_recovery.py`, `redis_coord.py`, `service.py`, `router.py`） | 8 张 PG 表 + 序列 `aiwp_browser_ref_seq`、`BrowserGovernanceHook`、`SandboxRecoveryHook`、`BrowserContinuityHook`、`BrowserHandoffAdmission`、`BrowserDownloadLedger`、13 个接口 |

> **第一处值得打断点的位置**：文件链路打在 [`deerflow/config/paths.py::Paths.resolve_virtual_path`](../../../../backend/packages/harness/deerflow/config/paths.py) 和 [`routers/uploads.py`](../../../../backend/app/gateway/routers/uploads.py)；浏览器治理链路打在 [`app/aiwp/browser_governance/site_access.py`](../../../../backend/app/aiwp/browser_governance/site_access.py) 与 [`handoffs.py::BrowserHandoffMiddleware`](../../../../backend/app/aiwp/browser_governance/handoffs.py)。  
> **原因**：前者决定所有模型虚拟路径与宿主机磁盘的隔离边界；后者控制企业站点隔离、OA/BI 动作拦截与人工接管中断恢复。

---

## 3. 配置与执行

### 3.1 文件虚拟路径、原子上传与成果交付机制

- **路径映射**：模型永远只见统一虚拟路径 `/mnt/user-data/{uploads,workspace,outputs}`；宿主由 `Paths` 映射至 `{DEER_FLOW_HOME}/users/{safe_user_id}/threads/{thread_id}/user-data/...`（支持通过 `AIWP_THREAD_DATA_ROOT` / `AIWP_HOST_THREAD_DATA_ROOT` 分离共享卷与容器挂载路径）。所有路径解析均经 `O_NOFOLLOW` 拒绝符号链接穿越与跨用户访问。
- **上传流程（[`routers/uploads.py`](../../../../backend/app/gateway/routers/uploads.py)）**：
  1. 校验线程归属与大小上限，通过专用 `run_file_io` 线程池先写入隐藏暂存文件 `.upload-*.part`（上传列表、Agent 上下文与沙箱列目录均屏蔽 `.part` 文件），重名文件自动追加 `_N` 后缀。
  2. 校验通过后原子 `os.replace` 发布，对 PDF/Word/PPT/Excel 调 `markitdown` 生成伴随大纲存放在 `upload-companions/`（ATX 标题线性后缀扫描防正则 ReDoS；`UploadsMiddleware` 截断大纲标题 200 字、预览 2000 字）。
  3. 共享挂载 Provider（`uses_thread_data_mounts=True`）直接跳过同步；非挂载远端 Provider 则通过 `acquire_async()` 并将 `read_bytes + sandbox.update_file` 卸载到工作线程同步。
- **成果交付与下载（[`routers/artifacts.py`](../../../../backend/app/gateway/routers/artifacts.py)）**：模型必须把最终文件写入 `/mnt/user-data/outputs/` 并调用 `present_files` 登记到 `ThreadState.artifacts`；前端下载调用 `GET /api/threads/{tid}/artifacts/{path}` 时强制复查线程归属、限定在 `outputs/` 内且经 `file_visibility.py` 拒绝 `.private/` 目录（如 Data Agent 的原值 CSV）。

### 3.2 Browser Use V4 双运行时架构

```mermaid
flowchart LR
    Agent["Agent browser_* 工具 (17个)"] --> Mgr["NativeBrowserManager"]
    UserLive["前端 Live v2 WebSocket<br/>/api/threads/{tid}/browser/stream"] --> Live["LiveBrowserConnection<br/>(独占控制权 + control_epoch)"]
    Live --> Mgr
    Mgr -->|Local 模式| Pipe["匿名双 os.pipe (fd 3/4)<br/>本机 Chromium --remote-debugging-pipe<br/>+ 回环 SOCKS5 BrowserEgressProxy"]
    Mgr -->|Managed 模式| Signed["SignedBrowserChannel<br/>HMAC action 签名 (10s TTL)<br/>OpenSandbox Proxy WS"]
    Signed --> Worker["OpenSandbox 隔离容器<br/>/opt/aiwp-browser/native_worker.py<br/>RuntimeDispatchGate + DownloadSpool"]
    Mgr -.挂载钩子.-> Gov["AIWP browser_governance<br/>(PG aiwp_0014 + Redis 连续性/策略广播)"]
```

- **Local 模式（无 TCP 调试端口）**：通过 `chromium_pipe.py` 拉起独立 Python 垫片进程将双 `os.pipe` 复制到 fd 3/4 后 `execv` Chromium（`--remote-debugging-pipe`），并强制所有流量走每会话专属回环 SOCKS5 `BrowserEgressProxy`（禁用 QUIC/WebRTC 直连，封锁云元数据与 Postgres/Redis/Gateway/OpenSandbox 保护基础设施，权限失效 250ms 内断流）。
- **Managed 模式（OpenSandbox 签名通道）**：`SharedNativeBrowserRuntime` 为每会话派生 32 字节 HMAC 密钥写入 `0o600` `.browser-proof`，所有 CDP 指令经 `SignedBrowserChannel` 包装为带 `method`/`target`/`req_id`/`intent_digest` 的 10 秒签名 `dispatch` 帧，远端 `BrowserForwarder` 核验严格白名单、`actor != "paused"` 与上传目录限制，**彻底剥离 `X-Execd-Access-Token` 和 Cookie**。
- **多 Worker 连续性与出口修订广播**：
  - `BrowserGovernanceService.start()` 按配置在 `app_store` 注册三个钩子：`BrowserGovernanceHook`、`SandboxRecoveryHook`（`control_backend="postgres_redis"`）和 `BrowserContinuityHook`（Redis CAS 路由、Live 独占锁与 512 KB 签名 DOM Ref 缓存）。
  - 管理员修改任一 `DomainPolicyRow` 时在部署咨询锁 `714160001` 下递增全局 `version`、将旧修订活动会话置为 `CLOSING`、向 Redis Pub/Sub `aiwp:browser:policy:ver` 广播，并由各节点每 **1 秒轮询 PostgreSQL** 兜底防漏通知；只有代理和隔离资源确认回收才返回 `applied`。
  - 多 Worker 下前端调用 `POST .../browser/navigate` 携带 30s `X-Browser-Control-Proof`，由 `LiveRestRouter` 经本机 `0o600` Unix Domain Socket 中继给持有 Live WebSocket 的 Worker，证明令牌永不进 Redis。

---

## 4. 接口与数据

### 4.1 8 张 Browser Governance PG 表 + 1 序列（`aiwp_0014`，PG 专用）

| 表 / 序列 | 核心用途与关键唯一性 |
| --- | --- |
| `aiwp_browser_ref_seq`（`BIGINT` 序列） | 跨 Worker 全局单调分配 DOM 元素引用 ID（防并发重号） |
| `aiwp_sandbox_controllers` / `aiwp_sandbox_operations` | PG 权威沙箱控制器与操作账本（`command`/`file_io`/`browser`/`download_publish`）；部分唯一 `uq_sandbox_download_publish(browser_session_id, generation, remote_resource_id)` |
| `aiwp_browser_sessions` | 隔离会话、控制器代次、`control_state` (`agent`/`user`/`paused`)、`control_epoch`、`policy_version`；部分唯一 `uq_browser_session_active(user_id, thread_id)` |
| `aiwp_browser_domain_policies` | 域名/CIDR/端口策略、`access_mode` (`oa_draft`/`bi_readonly`/`interactive`/`read_only`)、`network_envelope`（平台上限）、`action_rules`（业务管理员子集）、全局递增 `version` |
| `aiwp_browser_auth_states` / `aiwp_browser_session_auth_bindings` | `BoundSecretCipher` 加密的个人 Cookie/localStorage 登录态（绑定 `revocation_epoch` + `state_version` CAS 防晚到写回复活已撤销态）与会话绑定表 |
| `aiwp_browser_handoffs` | 人工接管记录（`waiting`/`queued`/`resumed`/`invalidated`、`checkpoint_id`、`interrupt_id`、`return_control_epoch`）；单会话单挂起 `uq_browser_handoff_pending` |
| `aiwp_browser_audit_logs` | 全操作审计（按可见页批量解析用户名，平台管理员支持 `user_query` 精确筛选） |

### 4.2 全部 HTTP / WebSocket 接口

- **宿主文件与沙箱**：`/api/threads/{tid}/uploads`（4）、`/api/threads/{tid}/artifacts/{path:path}`（GET/PUT）、`/api/threads/{tid}/files{,/directory}`（2）；Shared OpenSandbox 运维路由（`/status`, `/drain`, `/resume`, `/rebuild`, `/recover-rejected-create`）。
- **宿主浏览器**：`WS /api/threads/{tid}/browser/stream`（Live v2）、`POST /api/threads/{tid}/browser/navigate`。
- **员工自服务治理（`/api/aiwp/v1/browser`，4 接口）**：`GET /auth-states`、`DELETE /auth-states`、`DELETE /auth-states/{policy_id}`、`DELETE /systems/{system_id}/auth-states`。
- **管理员治理（`/api/aiwp/v1/admin/browser`，9 接口）**：`GET /meta`、`GET/POST/PATCH/DELETE /policies*`（`business_admin` 仅限本人系统且仅能改 `action_rules`/`notes`/`enabled`）、`GET /sessions`、`POST /sessions/{id}/terminate`、`POST /auth-states/revoke`、`GET /audit-logs`。

---

## 5. 逐步跟读（企业 BI 导出与人工接管成功路径 + 越权提交拒绝分支）

### 5.1 核心成功路径：BI 只读导出遇未登录 → Handoff 接管 → 恢复并安全交付 CSV

| 步 | 调用方 | 被调符号与位置 | 状态变化与安全门禁 | 执行方式 |
| --- | --- | --- | --- | --- |
| 1 | Agent 调 `browser_navigate` | [`cdp_session.py`](../../../../backend/packages/harness/deerflow/community/browser_automation/cdp_session.py) → [`site_access.py`](../../../../backend/app/aiwp/browser_governance/site_access.py) | 命中企业站点适配器 → 销毁任何公网 Profile 启动 `enterprise_isolated` 隔离浏览器；启用 `Fetch.enable` 拦截一切跨域和非 GET 请求；查无有效 `AuthStateRow`，返回 `browser_event.code="needs_human"` | 异步 CDP + DB 读 |
| 2 | `Placement.TOOL_RAW` | [`handoffs.py::BrowserHandoffMiddleware`](../../../../backend/app/aiwp/browser_governance/handoffs.py) | 捕获 `needs_human`，落库 `HandoffRow(status="waiting")`，暂停 `session.control`，发送 `browser_handoff` 自定义事件并调 LangGraph **`interrupt(locator)`** 挂起图 | 协程 + DB 写 + 图挂起 |
| 3 | 用户在前端打开 Live | `WS /api/threads/{tid}/browser/stream` (`live_protocol_version=2`) | 校验严格 Cookie + WS-CSRF Origin + 线程归属 + Redis 独占观众锁；用户发 `take_control` 递增 `control_epoch` 完成企业登录，点击 `return_control` → 验证页面并 CAS 加密保存个人 `AuthStateRow` → `HandoffRow` 置 `queued`、控制权归还 `agent` | WebSocket + 加密 DB 写 |
| 4 | 后台恢复循环 | `BrowserGovernanceService._resume_next()`（1s 轮询） | `SKIP LOCKED` 领取 `queued` 交接 → 调宿主 `resume_thread_interrupt(kind="browser_handoff")` → `BrowserHandoffMiddleware` 消费中断**且不重跑原导航工具**，引导模型检查当前页面继续 | 后台任务 + 内部 Resume |
| 5 | Agent 点击 BI 导出 | `site_access.py::_bi_action` → [`bi_scope.py::authorize_bi_scope`](../../../../backend/app/aiwp/browser_governance/bi_scope.py#L18) | 取 **平台 `network_envelope` ∩ 业务管理员 `action_rules` ∩ 源端隔离世界 `read_identity()` 返回的 `SourceBIEvidence`** 三方交集；导出前/后双重核验范围与代次，调用 `integerai_tabular.csv_cell` 校验公式安全后原子发布至 `/mnt/user-data/outputs/{leaf}` | CDP 隔离世界 Fetch + 磁盘原子写 |

### 5.2 源码可证拒绝分支：OA 草稿模式试图点击“最终提交”按钮

- 在 `access_mode="oa_draft"` 下，Agent 试图点击表单提交按钮。[`site_access.py::allow_oa_action`](../../../../backend/app/aiwp/browser_governance/site_access.py#L342) 核对操作是否在运维 `verified_oa_actions` 与业务规则 `allowed_action_ids` 内，且强制 **`submit=False`、主站同源、精确 DOM `id` 与 `site_version` 匹配**。任何提交动作立刻抛出 **`oa_submit_requires_live`**，自动转入人工接管由本人亲自点击提交，绝不让 Agent 代为落盘审批。
- 同样，公共 `interactive` 模式下载文件走 [`download_ledger.py`](../../../../backend/app/aiwp/browser_governance/download_ledger.py) 的 `STAGING -> STAGED -> PUBLISHING -> ACKNOWLEDGED` 硬链接发布账本（单会话上限 128 个），即使响应丢失也按 `(st_dev, st_ino, st_size, sha256)` 精确幂等对账，绝不重发或丢文件。

---

## 6. 与 Agent 的关系

- **Sandbox 与文件工具**：`SandboxMiddleware` 在 `before_agent` 校验 `sandbox:execute` 并绑定线程沙箱；`bash`/`read_file`/`write_file`/`str_replace`/`ls` 经 `SandboxAuditMiddleware` 与 `ReadBeforeWriteMiddleware` 后落到当前 `Sandbox` 实现。
- **浏览器工具与中断**：17 个 `browser_*` 工具受 `BrowserHandoffAdmission`（注册 `protected_interrupt_kinds={"browser_handoff"}`）与 `BrowserHandoffMiddleware` 保护；任何需要人工登录、隐私阶段或 OA 提交的动作都会在 `TOOL_RAW` 层确定性地把图切入挂起态并推送 Live 卡片。

---

## 7. 调试、改动与自测

- **代表测试**：[`tests/test_uploads_manager.py`](../../../../backend/tests/test_uploads_manager.py)、`test_sandbox_*.py`、[`tests/test_aiwp_browser_governance_api.py`](../../../../backend/tests/test_aiwp_browser_governance_api.py)、[`test_aiwp_browser_enterprise.py`](../../../../backend/tests/test_aiwp_browser_enterprise.py)、[`test_browser_handoffs.py`](../../../../backend/tests/test_browser_handoffs.py)、[`test_browser_download_ledger.py`](../../../../backend/tests/test_browser_download_ledger.py)、[`test_browser_multi_worker_pg_redis.py`](../../../../backend/tests/test_browser_multi_worker_pg_redis.py)。
- **应观察变量**：`state["thread_data"]`、`state["sandbox"]`、`BrowserSessionRow.{status,control_state,control_epoch,policy_version}`、`HandoffRow.status`、`SandboxOperationRow.dispatch_state`。
- **改动同步项**：改动浏览器协议或前端 Live 消息字段须核对 `contracts/browser_use_contract.json`；改动沙箱路径映射须核对 `tests/test_compose_default_bind_host.py` 与 `docs/deployment/shared-opensandbox/` 配置契约。
- **一句话总结**：文件/沙箱层用虚拟路径和原子暂存隔离线程数据，Browser Use V4 则以匿名管道/签名转发通道 + PG 治理账本 + 三方权限交集把“AI 操作企业内网网页”约束在可审计、可瞬时熔断、可人工接管的边界内。
- **源码自测小问题**：如果管理员在运行中修改了一条企业域名出口策略，但此时 Redis 服务暂时不可达，旧会话是否会永久绕过新策略继续访问外部站点？  
  - **参考答案**：**不会**。修改策略时 PostgreSQL 事务内已经递增全局 `DomainPolicyRow.version` 并把旧会话置为 `CLOSING`；虽然 Redis Pub/Sub `aiwp:browser:policy:ver` 的即时广播会缺失，但 [`BrowserGovernanceService._reconcile()`](../../../../backend/app/aiwp/browser_governance/service.py#L309-L326) 每 **1 秒**主动轮询 PostgreSQL 读取已提交修订并调用 `native_browser_manager().revoke_policy_before(revision)` 切断 `BrowserEgressProxy` 隧道（250ms 内断流）。
