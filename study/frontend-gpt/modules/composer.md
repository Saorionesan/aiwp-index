# 从输入文字到可重试的提交

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

用户从首页带着一句话进入新会话，再选择两份附件。此时草稿、浏览器 File、已经上传的文件和模型将收到的人类消息同时存在。

## 输入框究竟保留什么

[`prompt-input.tsx`](../../../../frontend/src/components/ai-elements/prompt-input.tsx) 提供通用输入与附件能力，[`input-box.tsx`](../../../../frontend/src/components/workspace/input-box.tsx) 协调业务语义。先用 [`composer-draft.ts · buildComposerDraftKey`](../../../../frontend/src/core/threads/composer-draft.ts#L31) 看 userId、agentName、threadId 三个维度。草稿经 getSessionComposerDraftStorage 进入 sessionStorage，浏览器禁用存储时允许返回 null。new 是草稿通道中的有效键，进入 Run 时使用真实线程 ID。

|辅助动作|程序入口|边界|
|---|---|---|
|语音|[`speech-recognition.ts · getSpeechRecognitionConstructor`](../../../../frontend/src/core/voice-input/speech-recognition.ts#L78)、[`speech-recognition.ts · joinTranscriptSegments`](../../../../frontend/src/core/voice-input/speech-recognition.ts#L119)|浏览器能力、语言、标点和中英文拼接，停止识别与确认发送分离|
|润色|[`润色操作`](../../../../frontend/src/components/workspace/input-box.tsx#L2566) → [`input-polish/api.ts · polishInputDraft`](../../../../frontend/src/core/input-polish/api.ts#L16)|处理本地文本和撤销，编辑、切换或中止后检查请求和草稿版本|
|斜杠指令|[`slash.ts`](../../../../frontend/src/core/skills/slash.ts)、[`input-box-helpers.ts`](../../../../frontend/src/components/workspace/input-box-helpers.ts)|区分技能引用、压缩、目标操作和普通消息，命令可能不创建聊天 Run|
|提及和引用|[`metadata.ts`](../../../../frontend/src/core/conversation-references/metadata.ts)、[`reference-metadata.ts`](../../../../frontend/src/core/sidecar/reference-metadata.ts)、[`use-mentions.ts`](../../../../frontend/src/core/extensions/use-mentions.ts)|输入中的显示名、隐藏引用上下文、被允许读取的会话 ID 分开保存|
|项目资料|[`composer-attach.ts · stageProjectAttachment`](../../../../frontend/src/core/projects/composer-attach.ts#L62)|已有虚拟路径可以直接作为待附加资料，不等于新的 File 上传|

## 一次带文件的发送

1. [`输入层 handleSubmit`](../../../../frontend/src/components/workspace/input-box.tsx#L1779) 检查正在提交、压缩、流状态和提及是否仍在加载，终止语音采集。再看 [`提交参数`](../../../../frontend/src/components/workspace/input-box.tsx#L1621)，其中 additionalKwargs 可能含 skill_references、已有文件和引用信息。带引用时还可以有 additionalInputMessages。
2. [`页面 handleSubmit`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L431) 负责知识快照与项目预建。[`sendMessage`](../../../../frontend/src/core/threads/hooks.ts#L2896) 产生共享 humanMessageId，先渲染临时气泡。文件转换失败、部分文件被拒和用户临时换线程在这里有不同分支。
3. [`uploads/api.ts · uploadFiles`](../../../../frontend/src/core/uploads/api.ts#L126) 提交 `POST /api/threads/{thread_id}/uploads`，与 [`uploads.py · upload_files`](../../../../backend/app/gateway/routers/uploads.py#L391) 的 files、success、skipped_files 对照。文件名和可见路径用返回值。[`待上传集合`](../../../../frontend/src/core/threads/hooks.ts#L3026) 只上传本次尚未命中缓存的文件。
4. 确认模型和可选分析预检通过，检查是否仍是原提交。[`onSent 回调`](../../../../frontend/src/components/workspace/input-box.tsx#L1638) 按原始草稿和 composerLifetimeRef 决定清理范围，避免旧发送清掉用户刚输入的新文字。选库路径还可能等 onCreated。实际 payload 见 [`threads/hooks.ts · buildThreadSubmitMessages`](../../../../frontend/src/core/threads/hooks.ts#L260)。
5. 若附件上传已经成功而后续预检失败，先检查 uploadCacheRef 与原文件匹配，再看重试是否复用。不要以“页面没有助手回答”推断上传接口没有写文件。

## 不走普通消息入口的动作

- [`目标命令`](../../../../frontend/src/components/workspace/input-box.tsx#L1310) 根据状态查询、清空或设置使用 `GET`、`DELETE`、`PUT /api/threads/{thread_id}/goal`。设置时传 objective。[`use-active-goal.ts · useActiveGoal`](../../../../frontend/src/components/workspace/use-active-goal.ts#L45) 负责本地目标和服务器返回的对齐。
- [`压缩动作`](../../../../frontend/src/components/workspace/input-box.tsx#L1438) 交给 [`threads/api.ts · compactThreadContext`](../../../../frontend/src/core/threads/api.ts#L185)，只要这项操作仍未完成，正常提交就有 compaction-pending 分支。
- [`suggestions/hooks.ts · useSuggestionsConfig`](../../../../frontend/src/core/suggestions/hooks.ts#L5) 控制后续提问建议。[`建议请求`](../../../../frontend/src/components/workspace/input-box.tsx#L3012) 调用 `POST /api/threads/{thread_id}/suggestions`。建议为空可能来自功能条件或请求失败，不能用它判断主 Run 是否完成。

**断点练习**　用一份本地小文件，对比 UI 文件、上传响应、additional_kwargs.files 和模型接纳时刻。[销售表跟读](../walkthroughs/files.md) 继续到下载。测试见 [`file-validation.test.ts`](../../../../frontend/tests/unit/core/uploads/file-validation.test.ts)、[`speech-recognition.test.ts`](../../../../frontend/tests/unit/core/voice-input/speech-recognition.test.ts)、[`composer-draft.test.ts`](../../../../frontend/tests/unit/core/threads/composer-draft.test.ts)、[`send-message-on-sent.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/send-message-on-sent.dom.test.tsx)。

**要点**　是否可以清理草稿取决于这次发送实际走到哪一步。

**自测**　附件上传到一半时在页面看见了人类消息，Run 一定存在吗？没有这个保证，先看 onCreated 与网络响应。
