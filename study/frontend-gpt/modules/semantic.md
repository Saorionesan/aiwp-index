# 语义工作区、版本和反馈

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

维护者准备给“销售额”补充定义，点击快速编译后请求超时。立刻重新创建任务可能和已受理的作业冲突。先看现有 scope 有没有 active_job_id。

## 从路由到已发布口径

1. `/workspace/data-sources/[data_source_id]/semantic` → [`semantic/page.tsx`](../../../../frontend/src/app/workspace/data-sources/%5Bdata_source_id%5D/semantic/page.tsx) → [`semantic-workspace-page.tsx · SemanticWorkspacePage`](../../../../frontend/src/components/workspace/semantic/semantic-workspace-page.tsx#L136)。DataSourcesLayoutShell 保留身份边界，切换到独立语义视图。先核对 dataSourceId、selectedContext、activeTarget 和当前 viewer。
2. [`semantic/hooks.ts · useSemanticScopeByContext`](../../../../frontend/src/core/semantic/hooks.ts#L156) 取得当前语义空间，结合 capabilities 和权限决定能否编辑。[`semantic/api.ts · semanticApi`](../../../../frontend/src/core/semantic/api.ts#L173) 使用 `/api/aiwp/v1/semantic`。区分 context_id、scope_id、draft 与 published version。能看历史不代表有发布权。
3. [`compile-intent.ts · quickCompile`](../../../../frontend/src/core/semantic/compile-intent.ts#L188) 读取或建立 scope 与草稿，检查是否已有作业，再准备计划、模型、采样策略等。[`compile-intent.ts · compileRequest`](../../../../frontend/src/core/semantic/compile-intent.ts#L103) 根据选择生成请求，submitCompile 对应 `POST /scopes/{scope_id}/compile`。自动发布是可选请求条件，不能凭编译结束直接显示发布完成。
4. [`compile-intent.ts · submitCompile`](../../../../frontend/src/core/semantic/compile-intent.ts#L139) 在具备 client_request_id 且属于指定网络或超时错误时重新获取 scope，复验管理视图、scope 和编辑能力。存在活动任务时读取它，否则使用原请求继续。[`compile-intent.ts · cacheCompileJob`](../../../../frontend/src/core/semantic/compile-intent.ts#L124) 再校验任务与范围，保留较新的状态。[`semantic/hooks.ts · useSemanticCompileJob`](../../../../frontend/src/core/semantic/hooks.ts#L603) 与 [`compile-outcome.ts`](../../../../frontend/src/core/semantic/compile-outcome.ts) 负责进度、暂停、恢复和结果呈现。
5. [`metrics-tab.tsx`](../../../../frontend/src/components/workspace/semantic/metrics-tab.tsx)、[`entities-attributes-tab.tsx`](../../../../frontend/src/components/workspace/semantic/entities-attributes-tab.tsx)、[`relationships-tab.tsx`](../../../../frontend/src/components/workspace/semantic/relationships-tab.tsx)、[`relationships-er-graph.tsx`](../../../../frontend/src/components/workspace/semantic/relationships-er-graph.tsx) 对应不同编辑面。[`conflict-merge.ts · buildMergedPayload`](../../../../frontend/src/core/semantic/conflict-merge.ts#L380) 明确哪些属性可合并。旧草稿发生冲突先查 diff、修订和合并数据，不能以最后一次输入覆盖全部字段。
6. [`semantic/hooks.ts · useDirectPublishSemanticDraft`](../../../../frontend/src/core/semantic/hooks.ts#L936) 和 [`semantic/hooks.ts · usePublishSemanticReview`](../../../../frontend/src/core/semantic/hooks.ts#L953) 是不同操作。服务端 [`governance.py · _check_direct_publish`](../../../../backend/app/aiwp/semantic/governance.py#L144) 决定直接发布是否可行。[`versions-drawer.tsx`](../../../../frontend/src/components/workspace/semantic/versions-drawer.tsx) 查版本，[`vector-index-drawer.tsx`](../../../../frontend/src/components/workspace/semantic/vector-index-drawer.tsx) 查索引，[`preview-search-tab.tsx`](../../../../frontend/src/components/workspace/semantic/preview-search-tab.tsx) 观察检索效果。

## 聊天反馈如何进入维护端

[`feedback-submit-dialog.tsx`](../../../../frontend/src/components/workspace/data-agent/feedback-submit-dialog.tsx) 和 [`semantic/hooks.ts · useCreateFeedbackProposal`](../../../../frontend/src/core/semantic/hooks.ts#L1202) 从查询结果提交纠正意见。[`feedback-proposals-drawer.tsx`](../../../../frontend/src/components/workspace/semantic/feedback-proposals-drawer.tsx)、[`feedback-proposal-detail.tsx`](../../../../frontend/src/components/workspace/semantic/feedback-proposal-detail.tsx) 呈现提案和后续处理。另有 [`semantic/hooks.ts · useStartFeedbackMiningJob`](../../../../frontend/src/core/semantic/hooks.ts#L1370) 触发挖掘。采纳、拒绝、精炼和实际发布分别核对。聊天中的历史口径从 [`semantic-context-run-summary.tsx`](../../../../frontend/src/components/workspace/data-agent/semantic-context-run-summary.tsx) 追当时的运行，不直接读取最新草稿。

第一处断点建议选 submitCompile 的异常分支。比较客户端请求 ID、原 scope 和恢复的 job.id。改动同时检查 [`compile-intent.test.ts`](../../../../frontend/tests/unit/core/semantic/compile-intent.test.ts)、[`compile-continuation.test.ts`](../../../../frontend/tests/unit/core/semantic/compile-continuation.test.ts)、[`conflict-merge.test.ts`](../../../../frontend/tests/unit/core/semantic/conflict-merge.test.ts)、[`er-layout.test.ts`](../../../../frontend/tests/unit/core/semantic/er-layout.test.ts) 和 [`v2-phase3-semantic.test.ts`](../../../../frontend/tests/unit/core/data-agent/v2-phase3-semantic.test.ts)。

**要点**　编辑、编译、发布和索引都有自己的状态。

**自测**　刷新后有 active_job_id 该不该另发新任务？先读取并关联已有作业。
