# 知识库管理、聊天范围和可点击引用

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户上传采购制度，聊天中选择了该库但答案没有引用。先判断文件是否已被接收和索引，再确认这轮实际提交了哪个范围。

## 从文件上传到可检索

1. [`knowledge/layout.tsx`](../../../../frontend/src/app/workspace/knowledge/layout.tsx) → [`knowledge-shell.tsx`](../../../../frontend/src/components/workspace/knowledge/knowledge-shell.tsx)，[`center-state.ts · canWriteKnowledge`](../../../../frontend/src/core/knowledge/center-state.ts#L7) 同时判断 ready、provider_ready 和 worker_running。再从 [`center-feature.ts`](../../../../frontend/src/core/knowledge/center-feature.ts) 和 [`center-hooks.ts · useKnowledgeViewer`](../../../../frontend/src/core/knowledge/center-hooks.ts#L32) 判断功能、用户与范围。[`bases-page.tsx`](../../../../frontend/src/components/workspace/knowledge/bases-page.tsx) 管库列表，[`base-page.tsx`](../../../../frontend/src/components/workspace/knowledge/base-page.tsx) 被库、文件和成员路由复用。Provider 管理和检索调试有单独页面。
2. [`upload-documents.tsx`](../../../../frontend/src/components/workspace/knowledge/upload-documents.tsx) 读取 meta.upload_limits，在本地逐个检查。一次选择多份文件时跟踪每个 entry 的 key、file 与上传状态。[`center-api.ts · knowledgeCenterApi`](../../../../frontend/src/core/knowledge/center-api.ts#L40) 对一次上传只构造一个 file，路径为 `POST /api/aiwp/v1/knowledge-center/bases/{kb_id}/documents/upload`。这里使用预期用户 ID 与幂等键。普通聊天文件走另一条接口。
3. [`router.py · upload`](../../../../backend/app/aiwp/knowledge_center/router.py#L256) 的 202 回执给出 job_id 和资源 ID。[`center-hooks.ts · useRecordKnowledgeJob`](../../../../frontend/src/core/knowledge/center-hooks.ts#L156)、[`center-hooks.ts · useAcceptedKnowledgeJob`](../../../../frontend/src/core/knowledge/center-hooks.ts#L149) 与 [`job-status.tsx`](../../../../frontend/src/components/workspace/knowledge/job-status.tsx) 管理已接收任务。返回 receipt 不能直接把文档写成 ready。失败看允许重试的任务和逐文件结果，避免整组重复上传。
4. [`members.tsx`](../../../../frontend/src/components/workspace/knowledge/members.tsx) 管成员，[`documents.tsx`](../../../../frontend/src/components/workspace/knowledge/documents.tsx) 查看文档与操作。撤权后再看 [`center-cache.tsx`](../../../../frontend/src/core/knowledge/center-cache.tsx) 和 [`center-hooks.ts · useKnowledgeAccessRefresh`](../../../../frontend/src/core/knowledge/center-hooks.ts#L126)，防止把上次可见的选项继续当作当前权限。

## 一次提问是怎样带上范围的

[`use-chat-knowledge.tsx · useChatKnowledge`](../../../../frontend/src/components/workspace/knowledge/use-chat-knowledge.tsx#L52) 区分 legacy 与 weknora，并结合 Agent 允许范围、功能与已选择的库。[`weknora-scope.ts · selectedWeKnoraScope`](../../../../frontend/src/core/knowledge/weknora-scope.ts#L34) 构建 V2 选择，旧范围另见 [`scope.ts`](../../../../frontend/src/core/knowledge/scope.ts)。在页面 [`发送前检查`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L435) 观察 snapshot、issue、captureDispatchFence。异步预建线程后还会调用 assertCurrent。前后身份或范围变化可能终止提交。

范围附在本次消息的 additionalKwargs，由 [`threads/hooks.ts · buildHumanMessageAdditionalKwargs`](../../../../frontend/src/core/threads/hooks.ts#L246) 进入提交结构。WeKnora 相关分支会等待服务端接纳，再处理草稿。错误由 [`run-errors.ts`](../../../../frontend/src/core/knowledge/run-errors.ts) 和 handleRunIssue 区分。不要通过移除范围来偷偷重发一次未限定检索。

## 怎样查到用户点开的证据

- [`sources.ts · collectKnowledgeSources`](../../../../frontend/src/core/knowledge/sources.ts#L36) 只从指定原生工具消息的 artifact.knowledge_sources.sources 归集，关注 knowledge_search 或 task 的工具记录。普通文本里伪造的同名字段不能充当来源，[`sources.ts · citedKnowledgeSources`](../../../../frontend/src/core/knowledge/sources.ts#L117) 处理被引用的对象。RAGFlow 与 WeKnora 的标识结构不同。[`markdown-link.tsx`](../../../../frontend/src/components/workspace/messages/markdown-link.tsx) 解析链接，[`artifact-knowledge-citations.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-knowledge-citations.tsx) 处理成果预览中的知识引用。
- [`debug-page.tsx`](../../../../frontend/src/components/workspace/knowledge/debug-page.tsx) 可检查检索结果，`GET /api/aiwp/v1/knowledge-center/sources/{source_handle}` 仍需服务端授权。[`runtime.py · KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326) 可在满足条件时先于模型检索，[`runtime.py · _ensure_source_links`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L368) 可补检索来源。附有来源也不保证每个结论都逐句引用。
- 若有资料但没有出处，按库选择、文档就绪、搜索命中、返回的 citation_id、前端解析和点击回读顺序检查。对照 [供应商案例](../walkthroughs/supplier.md)。

测试见 [`center.test.ts`](../../../../frontend/tests/unit/core/knowledge/center.test.ts)、[`scope.test.ts`](../../../../frontend/tests/unit/core/knowledge/scope.test.ts)、[`sources.test.ts`](../../../../frontend/tests/unit/core/knowledge/sources.test.ts) 和 [`sources.test.ts`](../../../../frontend/tests/unit/core/citations/sources.test.ts)。

**要点**　上传回执、可检索和本次被引用需要三份证据。

**自测**　可以用当前设置里的库替代旧回答中的引用吗？应按原消息携带的来源标识查询并处理失效。
