# 工作区首页、项目资料和回收站

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

在工作区首页写下问题再点继续，浏览器会跳到聊天页。此时先找草稿交接，不要立刻搜 runs/stream。

## 首页怎样把内容交给聊天页

[`workspace/page.tsx · WorkspacePage`](../../../../frontend/src/app/workspace/page.tsx#L14) 在静态模式可直接转到示例会话，普通模式挂载 [`workspace-home.tsx · WorkspaceHome`](../../../../frontend/src/components/workspace/workspace-home.tsx#L352)。最近会话、运行状态、项目、计划和助手来自各自 Hook。检查 canCreateRuns、canReadProjects 与各查询的 enabled，可以解释为什么某个区域没有发送请求。

[`startChat`](../../../../frontend/src/components/workspace/workspace-home.tsx#L486) 对输入 trim 并检查权限。非空文本通过 [`composer-draft.ts · writeComposerDraft`](../../../../frontend/src/core/threads/composer-draft.ts#L100) 写入目标助手的 new 草稿键，路由负责跳转。数据库选择和知识范围另用 [`home-handoff.ts · stageHomeDataBindings`](../../../../frontend/src/core/threads/home-handoff.ts#L39)、[`home-handoff.ts · stageHomeKnowledgeScope`](../../../../frontend/src/core/threads/home-handoff.ts#L83)。它们是模块 Map 中的临时交接，接收方按 viewer 和相应范围 claim。刷新页面后文本尚在而选择丢失，先比较这两种存储。

## 从项目页读取资料

1. `/workspace/projects/[id]` 的 [`详情入口`](../../../../frontend/src/app/workspace/projects/%5Bid%5D/page.tsx#L72) 取 projectId，[`projects/hooks.ts · useProject`](../../../../frontend/src/core/projects/hooks.ts#L95) 建立 detail 查询。[`projects/api.ts · getProject`](../../../../frontend/src/core/projects/api.ts#L121) → [`projects.py · get_project`](../../../../backend/app/gateway/routers/projects.py#L149) 读取 `GET /api/projects/{project_id}`。无访问权与不存在都可能为 404，前端不可据此向用户确认他人项目存在。
2. [`project-threads-section.tsx`](../../../../frontend/src/components/workspace/projects/project-threads-section.tsx) 通过 [`projects/hooks.ts · useInfiniteProjectThreads`](../../../../frontend/src/core/projects/hooks.ts#L116) 读取项目会话，[`project-documents-section.tsx`](../../../../frontend/src/components/workspace/projects/project-documents-section.tsx) 使用文档和线程文件查询。列表分页、文档分页与聊天消息游标彼此独立。
3. [`projects/api.ts · uploadProjectDocument`](../../../../frontend/src/core/projects/api.ts#L288)、[`projects/api.ts · promoteThreadFile`](../../../../frontend/src/core/projects/api.ts#L312) 与 [`projects/api.ts · attachProjectDocument`](../../../../frontend/src/core/projects/api.ts#L344) 分别处理新资料、已有文件转入和资料附加。[`composer-attach.ts · readProjectAttachments`](../../../../frontend/src/core/projects/composer-attach.ts#L84) 在输入区恢复已附加路径。只把文件加进项目不会自动把它作为每轮的人类消息附件。
4. 从项目内开新会话时，[`ensureProjectThread`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L390) 在 sendMessage 前调用 [`threads/api.ts · createThread`](../../../../frontend/src/core/threads/api.ts#L137)，提交项目绑定并写元数据缓存。项目失效会提示错误并抛出，随后提交不应继续。
5. 项目指令和展示字段修改经 [`projects/hooks.ts · usePatchProject`](../../../../frontend/src/core/projects/hooks.ts#L157) 与 [`projects/api.ts · patchProject`](../../../../frontend/src/core/projects/api.ts#L159)。检查保存后项目详情是否更新，以及下一轮运行是否读取新内容。已产生的历史回复没有因此重新计算。

## 回收站

[`trash/page.tsx`](../../../../frontend/src/app/workspace/trash/page.tsx) → [`trash/hooks.ts`](../../../../frontend/src/core/trash/hooks.ts) → [`trash/api.ts · listTrashDocuments`](../../../../frontend/src/core/trash/api.ts#L67) 读 `GET /api/trash/documents`。[`trash/api.ts · restoreTrashDocument`](../../../../frontend/src/core/trash/api.ts#L99) 提交恢复，目标项目不可用或内容缺失要解析冲突再决定展示。永久清理对应不同 API。调试恢复只需使用隔离测试，切勿用真实数据验证清理。

读 [`home-handoff.test.ts`](../../../../frontend/tests/unit/core/threads/home-handoff.test.ts)、[`composer-attach.dom.test.ts`](../../../../frontend/tests/unit/core/projects/composer-attach.dom.test.ts)、[`documents-hooks.dom.test.tsx`](../../../../frontend/tests/unit/core/projects/documents-hooks.dom.test.tsx)、[`hooks.dom.test.tsx`](../../../../frontend/tests/unit/core/trash/hooks.dom.test.tsx)。新增只读字段见 [开发教程](../walkthroughs/change.md)。

**要点**　首页交接的是编辑状态，项目绑定要到服务器确认。

**自测**　项目文件列表有记录，为什么聊天附件仍为空？先查 attach 与暂存记录，再查输入框是否属于相同线程。
