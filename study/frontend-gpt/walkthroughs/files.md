# 销售表上传到报告下载

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

目标是在 th-demo 中提交 sales.csv，得到一份按地区合计的报告。假设 u-demo 允许上传、模型可用且该助手有可处理 CSV 的工具。这里仅使用虚构数据和阅读测试，没有上传真实表格。

```csv
region,amount
华东,120
华东,30
华南,50
```

输入“按地区合计，输出 sales.md，标明总计”。应分别得到 150、50，合计 200。这个数字可以独立验证模型有没有正确读取文件。

```mermaid
sequenceDiagram
 participant I as InputBox
 participant H as 发送 Hook
 participant G as Gateway
 participant A as ArtifactsProvider
 participant V as 文件详情
 I->>H: text 和 File
 H->>G: multipart 上传
 G-->>H: 文件及可用虚拟路径
 H->>G: 正式消息引用文件
 G-->>H: 工具进度和成果路径
 H-->>A: 更新线程成果
 A->>V: 当前选中路径
 V->>G: 获取文件内容
 G-->>V: 有界预览或下载响应
```

箭头中的“工具进度”和“正式成果”可能先后出现。先写文件的模型输出不足以证明报告已经交付。

|停在哪里|核对什么|
|---|---|
|[`file-validation.ts`](../../../../frontend/src/core/uploads/file-validation.ts)、[`提交选项`](../../../../frontend/src/components/workspace/input-box.tsx#L1621)|浏览器有一份 File，未误把项目中已经附加的资料又转成新上传|
|[`文件转换`](../../../../frontend/src/core/threads/hooks.ts#L2992) → [`uploads/api.ts · uploadFiles`](../../../../frontend/src/core/uploads/api.ts#L126)|`POST /api/threads/th-demo/uploads`，检查响应 success、files、skipped_files。若同名被调整，使用返回的路径|
|[`threads/hooks.ts · buildHumanMessageAdditionalKwargs`](../../../../frontend/src/core/threads/hooks.ts#L246)|消息实际附带本次上传结果。示意输入路径 /mnt/user-data/uploads/sales.csv，记录 run-5|
|[`stream-state.ts · reduceThreadStateUpdates`](../../../../frontend/src/core/threads/stream-state.ts#L103) 与 [`artifacts/context.tsx · ArtifactsProvider`](../../../../frontend/src/components/workspace/artifacts/context.tsx#L208)|示意正式路径 /mnt/user-data/outputs/sales.md。如果只有 write-file: 临时预览，先等登记或查工作区文件|
|[`utils.ts · urlOfArtifact`](../../../../frontend/src/core/artifacts/utils.ts#L81) → [`loader.ts · loadArtifactContent`](../../../../frontend/src/core/artifacts/loader.ts#L50)|`GET /api/threads/th-demo/artifacts/mnt/user-data/outputs/sales.md`，检查范围和返回内容是否被截断|
|[`viewer.ts · buildArtifactViewerURL`](../../../../frontend/src/core/artifacts/viewer.ts#L98) 与 [`view/page.tsx · requireViewerAccess`](../../../../frontend/src/app/artifacts/view/page.tsx#L45)|独立窗口按 path、thread_id 定位，重新检查访问权。确认文件合计为 200|

## 失败如何缩小范围

空文件或格式超限，先查浏览器校验和服务端限制。上传已成功但模型设置冲突，查发送队列与复用缓存。页面显示附件但文件打不开，先看线程 ID、原始文件名、下载路径和后端权限。页面能预览开头但行不全，核对截断与分隔文本 Worker 的边界。若用户把文件名写成 sales%20Q1.csv，它包含字面百分号，不能把它私自改成带空格的文件名。

对照 [`optimistic-upload.dom.test.tsx`](../../../../frontend/tests/unit/core/threads/optimistic-upload.dom.test.tsx)、[`loader.test.ts`](../../../../frontend/tests/unit/core/artifacts/loader.test.ts)、[`artifact-file-detail-editing.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/artifacts/artifact-file-detail-editing.dom.test.tsx) 和 [`artifact-stream-state.spec.ts`](../../../../frontend/tests/e2e/artifact-stream-state.spec.ts)。需要数据库事实时另走 [数据库分析](database.md)，该案例没有必须创建 SQL 查询的步骤。
