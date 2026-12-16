# 成果、工作区目录和文件预览

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

模型写完 reports/sales.csv，工作区能打开它，成果列表却没有。这三件事分别由文件扫描、当前选中项和对话正式登记控制。

## 一份文件的三种身份

|界面|入口|依据|
|---|---|---|
|正式成果|[`artifacts/context.tsx · ArtifactsProvider`](../../../../frontend/src/components/workspace/artifacts/context.tsx#L208)、[`artifact-file-list.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-file-list.tsx)|来自线程 artifacts。[`utils.ts · extractArtifactsFromThread`](../../../../frontend/src/core/artifacts/utils.ts#L113) 处理路径|
|写入中预览|[`artifact-file-detail.tsx · ArtifactFileDetail`](../../../../frontend/src/components/workspace/artifacts/artifact-file-detail.tsx#L89) → [`loader.ts · loadArtifactContentFromToolCall`](../../../../frontend/src/core/artifacts/loader.ts#L135)|write-file: 形式指向工具调用，可能还在流式生成|
|工作区文件与变化|[`files-panel.tsx`](../../../../frontend/src/components/workspace/files/files-panel.tsx)、[`workspace-files/hooks.ts · useWorkspaceFilesCatalog`](../../../../frontend/src/core/workspace-files/hooks.ts#L73)、[`workspace-changes/api.ts · fetchWorkspaceChanges`](../../../../frontend/src/core/workspace-changes/api.ts#L6)|当前目录、最近文件和某次 Run 的变化可直接打开现有文件，不自动把路径加入正式成果|

[`chat-box.tsx · ChatBoxContent`](../../../../frontend/src/components/workspace/chats/chat-box.tsx#L132) 协调右侧展示空间。[`artifacts/context.tsx · storageKey`](../../../../frontend/src/components/workspace/artifacts/context.tsx#L90) 按 pathname 缓存面板状态，filesUiStorageKey 还带 userId。sessionStorage 中开关和选中项只用于恢复界面。初始空流状态与已完成加载的空清单应区分，防止刷新覆盖恢复信息。

## 选中路径到响应字节

1. [`utils.ts · urlOfArtifact`](../../../../frontend/src/core/artifacts/utils.ts#L81) 与 [`utils.ts · encodeArtifactPath`](../../../../frontend/src/core/artifacts/utils.ts#L48) 针对原始文件名编码。Markdown 目的地址另有 [`utils.ts · resolveMarkdownArtifactPath`](../../../../frontend/src/core/artifacts/utils.ts#L133) 和相对图片解析。literal % 与已编码路径区别很重要，不能在多层反复 decode。
2. [`artifacts/hooks.ts · useArtifactContent`](../../../../frontend/src/core/artifacts/hooks.ts#L8) → [`loader.ts · loadArtifactContent`](../../../../frontend/src/core/artifacts/loader.ts#L50)。通用预览上限常量为 1 MiB，检查 Content-Range 和有界响应。`GET /api/threads/{thread_id}/artifacts/{path}` 在 [`artifacts.py · get_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L460) 复验归属与路径。下载原件和查看预览可能有不同的内容与大小限制。
3. [`artifact-file-preview.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-file-preview.tsx) 按类型选择展示。[`html-preview-frame.ts`](../../../../frontend/src/core/artifacts/html-preview-frame.ts) 为 HTML 完整预览设置独立 5 MiB 上限与 CSP，[`artifact-html-frame.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-html-frame.tsx) 处理 iframe 消息。[`delimited-preview.worker.ts`](../../../../frontend/src/core/artifacts/delimited-preview.worker.ts)、[`artifact-table-preview.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-table-preview.tsx) 处理分隔文本。不要把普通 Markdown 链接的渲染方式照搬到 HTML 内容。
4. [`artifacts/api.ts · updateArtifactContent`](../../../../frontend/src/core/artifacts/api.ts#L39) 使用 PUT，正文含 content 和 expected_sha256。对照 [`artifacts.py · update_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L612) 的并发检查。若文件已变，保留用户编辑并重新核对基线。[`artifacts/api.ts · downloadArtifactArchive`](../../../../frontend/src/core/artifacts/api.ts#L67) 按运行批量下载的路径与单文件不同。
5. 独立查看页 [`view/page.tsx`](../../../../frontend/src/app/artifacts/view/page.tsx) 有自己的身份检查和 [`artifact-viewer.tsx`](../../../../frontend/src/components/workspace/artifacts/artifact-viewer.tsx)。通过聊天页能读到内容，不代表复制 URL 给其他用户也有权。

## 目录和变化

[`workspace-files/api.ts · fetchWorkspaceFilesCatalog`](../../../../frontend/src/core/workspace-files/api.ts#L40) 和 fetchWorkspaceDirectory 读取 files 与 files/directory。[`workspace-files/hooks.ts · useWorkspaceDirectory`](../../../../frontend/src/core/workspace-files/hooks.ts#L123)、[`fence.ts`](../../../../frontend/src/core/workspace-files/fence.ts) 和 [`refresh.ts`](../../../../frontend/src/core/workspace-files/refresh.ts) 控制目录范围、晚到响应与重新扫描。[`thread_files.py · _read`](../../../../backend/app/gateway/routers/thread_files.py#L45) 在扫描或缓存命中后仍检查身份。变化摘要来自 [`summary.ts`](../../../../frontend/src/core/workspace-changes/summary.ts)，打开时要分清历史变化描述和当前实际文件。

核对 [`loader.test.ts`](../../../../frontend/tests/unit/core/artifacts/loader.test.ts)、[`preview-base.dom.test.ts`](../../../../frontend/tests/unit/core/artifacts/preview-base.dom.test.ts)、[`html-preview-frame.test.ts`](../../../../frontend/tests/unit/core/artifacts/html-preview-frame.test.ts)、[`fence.test.ts`](../../../../frontend/tests/unit/core/workspace-files/fence.test.ts)、[`summary.test.ts`](../../../../frontend/tests/unit/core/workspace-changes/summary.test.ts) 和 [销售表案例](../walkthroughs/files.md)。

**要点**　选中文件、文件存在和正式交付需要分别验证。

**自测**　能在变化列表打开未 present_files 的文件合理吗？合理，变化项可以打开当前文件，正式成果依旧来自线程状态。
