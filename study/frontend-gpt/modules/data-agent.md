# Data Agent，从勾选数据库到报告证据

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

分析师勾选销售库，发送后出现 SQL 卡片。要回答“用了哪个库”，先查发送时提交的绑定修订，再查运行快照。要回答“执行了哪条 SQL”，从卡片的查询定位反查服务端。数据库选择器现在显示的内容不足以解释上一轮。

## 管理资料和分析范围

- [`agent-analysis-settings.tsx`](../../../../frontend/src/components/workspace/data-sources/agent-analysis/agent-analysis-settings.tsx) 挂载分析设置。[`prepare-section.tsx · PrepareSection`](../../../../frontend/src/components/workspace/data-sources/agent-analysis/prepare-section.tsx#L37) → [`data-agent/hooks.ts · usePrepareContext`](../../../../frontend/src/core/data-agent/hooks.ts#L162) → [`data-agent/api.ts · dataAgentApi`](../../../../frontend/src/core/data-agent/api.ts#L162)。`POST /api/aiwp/v1/data-sources/{source_id}/analysis-contexts/prepare` 受理扫描，[`data-agent/hooks.ts · useScanJob`](../../../../frontend/src/core/data-agent/hooks.ts#L132) 查 job_id，[`prepare.ts`](../../../../frontend/src/core/data-agent/prepare.ts) 处理终态和轮询。核对 snapshot 与是否需要采用候选，避免把扫描成功直接视为可查询。
- 策略、对象说明、关系和差异走 useContextPolicy、useContextSchemaPage、useAnnotationsPage、useSnapshotDiff 等。它们给分析者设置范围和解释，真正的 SQL 权限见 [`query_policy.py · validate`](../../../../backend/app/aiwp/data_agent/query_policy.py#L33)。
- [`business-context-section.tsx · BusinessContextSection`](../../../../frontend/src/components/workspace/data-sources/agent-analysis/business-context-section.tsx#L63) 负责某个 context_id 的业务说明。[`business-context.ts · businessContextSupport`](../../../../frontend/src/core/data-agent/business-context.ts#L32) 判断是否支持，文件上传还有独立的 file_upload_enabled 和 formats。文字草稿通过 buildBusinessContextPut 构造，[`data-agent/hooks.ts · useSaveBusinessContext`](../../../../frontend/src/core/data-agent/hooks.ts#L582) 保存。[`business-context-documents.tsx`](../../../../frontend/src/components/workspace/data-sources/agent-analysis/business-context-documents.tsx) 负责附件，资产解析成功和被某版说明采用需要分开核对。
- 聊天中 [`business-context-run-summary.tsx`](../../../../frontend/src/components/workspace/data-agent/business-context-run-summary.tsx) 经 [`data-agent/hooks.ts · useRunBusinessContextSources`](../../../../frontend/src/core/data-agent/hooks.ts#L940) 读取 `GET /api/threads/{thread_id}/runs/{run_id}/business-context-sources`。prepared 不能解释为模型一定读完内容。知识库检索的来源使用另一份合同。

## 提交前的版本检查

1. [`database-selector.tsx`](../../../../frontend/src/components/workspace/data-agent/database-selector.tsx) 和 [`database-selector-dialog.tsx`](../../../../frontend/src/components/workspace/data-agent/database-selector-dialog.tsx) 选择资源。[`thread-analysis.ts · useThreadAnalysis`](../../../../frontend/src/core/data-agent/thread-analysis.ts#L68) 协调服务端绑定、草稿和当前场景。[`draft-store.ts`](../../../../frontend/src/core/data-agent/draft-store.ts) 保存临时编辑，[`thread-analysis-state.ts`](../../../../frontend/src/core/data-agent/thread-analysis-state.ts) 计算有效选择。初次进入应等读取完成，不以空 UI 覆盖服务端。
2. 普通聊天 [`接入点`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L158) 传入 prepareRun，捕获本次 fence。项目线程、模型设置处理之后，发送逻辑 await [`prepare-run.ts · prepareDataAnalysisRun`](../../../../frontend/src/core/data-agent/prepare-run.ts#L112)。没有分析意图返回 null。模块未启用、schema 未就绪、工具不可用时区分 module_failed 与 module_disabled。
3. 从 `GET /api/threads/{thread_id}/data-sources` 获取权威值。新线程初建只允许已读取到 revision=0，再按需要执行 PUT。已有线程仍有未提交的 dirty 草稿会遇到 draft_conflict。replay 分支只复核当前值，不自动提交编辑。
4. assertAuthoritative 检查不可用绑定、数量和限制，异步间隙反复核对 isStale。生效时返回 `context.data_analysis.expected_binding_revision`。[`admission.py · _prepare`](../../../../backend/app/aiwp/data_agent/admission.py#L52) 会再次检查主体、助手和版本。前端无法自行授予 SQL 执行能力。

## SQL 卡片为什么会继续转圈

```mermaid
flowchart TD
  T[工具消息或历史] --> L[解析定位信息]
  Q[线程查询列表] --> M[按运行与查询匹配]
  L --> M
  M -->|无法唯一确认| U[展示未确认]
  M -->|已匹配| V[查询卡片]
  V --> S{查询或发布仍在进行吗}
  S -->|是| Q
  S -->|否| D[详情与证据条]
  D --> E[按需导出或打开交付物]
```

箭头代表客户端观察，不会重新提交 SQL。[`observer-context.tsx · DataQueryObserverProvider`](../../../../frontend/src/core/data-agent/observer-context.tsx#L27) 把 [`observer.ts · DataQueryObserver`](../../../../frontend/src/core/data-agent/observer.ts#L64) 交给同一区域的卡片。tick 列出本线程查询，已知 ID 去重后每批至多 50 个。nextPollDelayMs 的基础等待至少 1 秒，连续失败会退避。卸载、切线程和过期后的信号与版本检查用于丢弃旧响应。

[`query-projection.ts · matchToolCallToQuery`](../../../../frontend/src/core/data-agent/query-projection.ts#L67) 先校验 run_id。有 query_id 时要求精确相等，缺它时可尝试 tool_occurrence_id，最后只允许本运行下唯一匹配的 tool_call_id。冲突或不唯一返回 unconfirmed。[`query-projection.ts · needsPolling`](../../../../frontend/src/core/data-agent/query-projection.ts#L32) 在 succeeded 且 publication_state=pending 时仍需跟踪。结果有效性又是独立的 result_state。

[`data-query-card.tsx · DataQueryCard`](../../../../frontend/src/components/workspace/data-agent/data-query-card.tsx#L107) 有实时观察与后备详情路径，[`data-evidence-strip.tsx · DataEvidenceStrip`](../../../../frontend/src/components/workspace/data-agent/data-evidence-strip.tsx#L172) 使用 [`evidence-strip.ts · deriveDataEvidenceStrip`](../../../../frontend/src/core/data-agent/evidence-strip.ts#L481) 归纳查询和 submit_analysis 的关系。卡片显示一次执行，不保证它被最终结论采用。语义指标与关联证据另见 [语义治理](semantic.md)。

## 下载和交付

[`exports.ts · downloadDataQueryExport`](../../../../frontend/src/core/data-agent/exports.ts#L183) 请求 `GET /api/threads/{thread_id}/data-queries/{query_id}/export`，带预期用户 ID，支持 csv 和 xlsx，检查返回类型和尺寸。前端定义的上限为 104857600 字节，具体有效限制还要看能力和响应。[`export-download.ts · triggerBlobDownload`](../../../../frontend/src/core/data-agent/export-download.ts#L26) 建临时地址并安排释放。报告通过 [`manifest-loader.ts · loadManifestText`](../../../../frontend/src/core/data-agent/manifest-loader.ts#L20)、[`manifest.ts`](../../../../frontend/src/core/data-agent/manifest.ts) 和 [`deliveries.ts · resolveDelivery`](../../../../frontend/src/core/data-agent/deliveries.ts#L124) 解析来源、产出、可读性和限制，再交 [`analysis-delivery-group.tsx`](../../../../frontend/src/components/workspace/artifacts/analysis-delivery-group.tsx)。

调试先固定 threadId、run_id、query_id、binding revision 和 publication_state。测试 [`prepare-run.test.ts`](../../../../frontend/tests/unit/core/data-agent/prepare-run.test.ts)、[`observer.test.ts`](../../../../frontend/tests/unit/core/data-agent/observer.test.ts)、[`query-detail-fence.dom.test.tsx`](../../../../frontend/tests/unit/core/data-agent/query-detail-fence.dom.test.tsx)、[`business-context-api.test.ts`](../../../../frontend/tests/unit/core/data-agent/business-context-api.test.ts)、[`v2-evidence-strip.test.ts`](../../../../frontend/tests/unit/core/data-agent/v2-evidence-strip.test.ts) 与 [`export-download.dom.test.tsx`](../../../../frontend/tests/unit/core/data-agent/export-download.dom.test.tsx)。[完整案例](../walkthroughs/database.md) 可按调用顺序逐步检查。

**要点**　绑定、执行、发布、采用和下载是五个可分别失败的阶段。

**自测**　SQL 卡片的轮询还在继续，能说明数据库仍在执行吗？先查 publication_state，可能只是在等结果发布。
