# 智能组织怎样把一项任务拆给多个岗位

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

负责人选一个团队交办供应商复核，成员都说完成了，任务卡仍显示待处理。先查卡片在等待哪个 action，再沿 assignment 和 command 查实际 Run。

## 单元、角色和团队

[`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 检测 organization 键后调用 [`extension.py · install`](../../../../backend/app/aiwp/organization/extension.py#L13)。[`config.py · OrganizationConfig`](../../../../backend/app/aiwp/organization/config.py#L11) 的 enabled、p2_business_write_enabled 和 p2_learning_enabled 分别控制总入口、组织业务写入与学习。[`service.py · initialize`](../../../../backend/app/aiwp/organization/service.py#L56) 检查 PostgreSQL，选取工件持久根目录，检查上传只读能力和多实例共享条件，artifact_ready 影响工件可用性。[`http.py · actor_id`](../../../../backend/app/aiwp/organization/http.py#L14) 要求有效会话及预期用户信息。服务接入模型、业务、知识和 Data Agent，它们的权限仍各自生效。

- [`router_units.py`](../../../../backend/app/aiwp/organization/router_units.py) 管理单元与成员。[`router_catalog.py · asset_routes`](../../../../backend/app/aiwp/organization/router_catalog.py#L43) 同时展开 roles 与 teams。角色、团队都有草稿与版本，定义见 [`models.py`](../../../../backend/app/aiwp/organization/models.py)。从 Agent 导入角色有独立路径，不能认为定义保持实时同步。
- [`catalog.py · list_grant_subjects`](../../../../backend/app/aiwp/organization/catalog.py#L244) 提供 user、unit、role 等可选主体。展示用可见姓名与组织信息，授权保存稳定 ID。[`catalog.py · replace_grants`](../../../../backend/app/aiwp/organization/catalog.py#L263) 写授权，[`permissions.py · visible_assets`](../../../../backend/app/aiwp/organization/permissions.py#L51) 决定列表候选，[`permissions.py · require_invoke`](../../../../backend/app/aiwp/organization/permissions.py#L114) 才判断能否发起。平台账号角色与这里的业务岗位分属不同权限语境。
- [`contract.py`](../../../../backend/app/aiwp/organization/contract.py) 规定任务可为 team 或 single_role，拓扑包括 stage_pipeline、manager_workers、peer_handoff。工作流依赖版本、模型可用性、成员与能力范围。先在 [`catalog.py · preflight`](../../../../backend/app/aiwp/organization/catalog.py#L646) 看 blocker_codes。

## 从 HTTP 到后台指派

|断点|观察与下一跳|
|---|---|
|`POST /api/aiwp/v1/org/tasks` → [`router_tasks.py · create`](../../../../backend/app/aiwp/organization/router_tasks.py#L48)|身份、请求键、任务体进入 service.call。[`tasks.py · create`](../../../../backend/app/aiwp/organization/tasks.py#L19) 比较请求摘要、目标版本和预检结果。键冲突可报 org_idempotency_conflict，版本变化可报 org_target_version_changed|
|[`orchestrator.py · advance`](../../../../backend/app/aiwp/organization/orchestrator.py#L157)、[`orchestrator.py · new_assignment`](../../../../backend/app/aiwp/organization/orchestrator.py#L47)|记录任务、阶段指派、调度命令和事件。关注 aiwp_org_tasks、aiwp_org_task_assignments、aiwp_org_run_commands 的 ID 关联|
|[`service.py · start`](../../../../backend/app/aiwp/organization/service.py#L86) → [`scheduler.py · work_one`](../../../../backend/app/aiwp/organization/scheduler.py#L106)|独立调度循环认领命令，保留 owner、epoch，先 observe。已存在的执行要观察或取消，absent 才准备输入文件和派发|
|[`host.py · dispatch`](../../../../backend/app/aiwp/organization/host.py#L167) → [`services.py · start_run`](../../../../backend/app/gateway/services.py#L1914)|创建或继续托管线程，必要时准备分析绑定和恢复输入。[`host.py · managed_thread_guard`](../../../../backend/app/aiwp/organization/host.py#L75) 保护普通入口。[`runtime.py · prepare`](../../../../backend/app/aiwp/organization/runtime.py#L61) 读取可信指派并生成本轮策略|
|[`runtime.py · OrgCollaboration`](../../../../backend/app/aiwp/organization/runtime.py#L206)|按角色约束工具与模型调用。org_delegate_role、org_list_artifacts、org_request_human_input 分别用于委派、工件和询问。外部读写见 [`business.py`](../../../../backend/app/aiwp/organization/business.py) 和 [`data_routing.py`](../../../../backend/app/aiwp/organization/data_routing.py)|
|[`artifacts.py · finish_outputs`](../../../../backend/app/aiwp/organization/artifacts.py#L304) 或 [`orchestrator.py · finish`](../../../../backend/app/aiwp/organization/orchestrator.py#L436)|收取允许的路径，用租约版本完成命令并推进。孤儿另走 [`recovery.py · recover_orphan`](../../../../backend/app/aiwp/organization/recovery.py#L78)。`GET /api/aiwp/v1/org/tasks/{task_id}/events` 查看业务事件|

## 等待与返工

任务 waiting_human、waiting_business_confirmation 和指派 waiting_children、waiting_clarification、waiting_business_result 解释不同层的阻塞。阶段决定走 [`router_tasks.py · gate`](../../../../backend/app/aiwp/organization/router_tasks.py#L117)，组织写确认走 [`router_tasks.py · confirm_operation`](../../../../backend/app/aiwp/organization/router_tasks.py#L26)。[`tasks.py · _redo`](../../../../backend/app/aiwp/organization/tasks.py#L113) 会处理被影响的旧指派、工件和命令。下载时核对返回的 artifact_id 与有效版本。成功指派状态为 succeeded，任务完成状态为 completed。

学习提案另查 [`learning_worker.py · run`](../../../../backend/app/aiwp/organization/learning_worker.py#L74) 与 [`router_learning.py`](../../../../backend/app/aiwp/organization/router_learning.py)。观察与评分见 [`router_insights.py`](../../../../backend/app/aiwp/organization/router_insights.py)。修改权限、流程或写入时看 [`test_aiwp_org_workflow_postgres.py`](../../../../backend/tests/test_aiwp_org_workflow_postgres.py)、[`test_aiwp_org_rework.py`](../../../../backend/tests/test_aiwp_org_rework.py)、[`test_aiwp_org_p2_business_write.py`](../../../../backend/tests/test_aiwp_org_p2_business_write.py)、[`test_aiwp_org_artifact_bridge.py`](../../../../backend/tests/test_aiwp_org_artifact_bridge.py)。

**要点**　组织任务是跨 Run 的业务状态机，每个指派都有独立责任与结果。

**自测**　一个 Run 为 success 就能把整项任务标完成吗？仍要看其他指派、阶段决定和最终验收。

本章接口可按处理器查阅 [organization](../appendices/http.md#aiwp-organization-router-units)。
