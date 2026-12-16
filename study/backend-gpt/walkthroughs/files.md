# 上传销售表，生成并下载报告

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

模拟 u-demo 在 th-demo 的 run-5 提交 sales.csv，首行是 region,amount。预设沙箱能读取 CSV、运行所需计算工具并写 outputs。输入为“按地区汇总销售额，生成 Markdown 报告并给我下载”。没有上传真实数据。

```mermaid
sequenceDiagram
  participant U as 用户
  participant G as 上传与下载路由
  participant W as Agent
  participant S as 线程沙箱
  U->>G: multipart 上传
  G->>S: 落盘并按提供者同步
  G-->>U: files 与 skipped_files
  U->>W: 消息引用已上传文件
  W->>S: 检查列名并计算
  S-->>W: 计算结果及输出路径
  W->>W: present_files 登记
  W-->>U: artifacts
  U->>G: 按线程下载
```

箭头代表文件信息的传递，实际可能共享目录而无需网络复制。模型选择的计算工具并不固定。

|断点|应观察到的快照|
|---|---|
|[`uploads.py · upload_files`](../../../../backend/app/gateway/routers/uploads.py#L391)|POST /api/threads/th-demo/uploads，multipart 字段 files。验证 limits、files 和 skipped_files，保存响应中的实际名称|
|[`upload_ingestion.py · ingest_chunks`](../../../../backend/app/gateway/upload_ingestion.py#L230) 和 [`paths.py · resolve_virtual_path`](../../../../backend/packages/harness/deerflow/config/paths.py#L575)|示意虚拟路径 `/mnt/user-data/uploads/sales.csv`。观察 user、thread 和提供者看到的路径是否对应|
|[`提交文件引用`](../../../../frontend/src/core/threads/hooks.ts#L3138) → [`uploads_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/uploads_middleware.py)|附件引用和当前消息进入图，不能只在提示词里声称已上传|
|[`tools.py · read_file_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2876) 和 [`tools.py · bash_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2442)|仅在本轮授权且被选择时命中。示例两行“华东,120”“华东,30”按数值相加应为 150，检查编码、空白、币种和重复行|
|[`present_file_tool.py · present_file_tool`](../../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py#L91)|示意参数 `{"filepaths":["/mnt/user-data/outputs/sales.md"]}`。检查返回 Command 的 artifacts 和消息。若仍在 workspace，要先将成品写入 outputs|
|[`artifacts.py · get_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L460)|`GET /api/threads/th-demo/artifacts/mnt/user-data/outputs/sales.md?download=true`，核对身份、字节与正文里的 150|

若出现文件名冲突，使用服务器返回的实际名称。若脚本能生成文件但网页无下载，先查输出根和 present_files，再看前端是否收到更新。若点击后 404，检查读取方线程、用户目录及持久挂载。查看 [`test_uploads_router.py`](../../../../backend/tests/test_uploads_router.py)、[`test_artifacts_router.py`](../../../../backend/tests/test_artifacts_router.py)、[`test_artifact_integration.py`](../../../../backend/tests/test_artifact_integration.py) 和 [`test_workspace_files_router.py`](../../../../backend/tests/test_workspace_files_router.py)。本例没有创建 DataSource 或 SQL Query，绑定数据库的报告走 [另一条路径](database.md)。
