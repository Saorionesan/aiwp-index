# 从上传的字节到下载的成果

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

上传 sales.csv 之后，模型说报告已经生成，下载列表却空了。先逐步验证接收、可读、生成、登记和下载，五步有各自的证据。

## 文件进入哪一层

1. `POST /api/threads/{thread_id}/uploads` 进入 [`uploads.py · upload_files`](../../../../backend/app/gateway/routers/uploads.py#L391)。请求是 multipart，先查权限、数量、保留名称和 [`限制`](../../../../backend/app/gateway/routers/uploads.py#L476)。空列表可报 400，超过数量报 413。传给 [`upload_ingestion.py · ThreadUploadIngestionService`](../../../../backend/app/gateway/upload_ingestion.py#L133) 的是服务端有效 user_id、线程和配置。
2. [`upload_ingestion.py · open`](../../../../backend/app/gateway/upload_ingestion.py#L174) 准备目录与必要的租约，[`upload_ingestion.py · ingest_chunks`](../../../../backend/app/gateway/upload_ingestion.py#L230) 消费分块，暂存后通过 `_link_commit_with_retry` 处理同名竞争，必要时同步沙箱。[`upload_ingestion.py · finalize`](../../../../backend/app/gateway/upload_ingestion.py#L389) 处理最终访问条件。失败路径看 cleanup_written，finally 看 aclose。被跳过的文件进入 skipped_files，200 也要检查 success 与 files。
3. [`paths.py · thread_dir`](../../../../backend/packages/harness/deerflow/config/paths.py#L364) 的有用户布局是 `{base}/users/{user_id}/threads/{thread_id}`，旧布局省略用户层。[`paths.py · sandbox_user_data_dir`](../../../../backend/packages/harness/deerflow/config/paths.py#L456) 能选择独立数据根。不要直接拼目录，容器中的 Gateway 路径、宿主绑定路径、沙箱虚拟路径可能彼此不同。
4. [`uploads_middleware.py`](../../../../backend/packages/harness/deerflow/agents/middlewares/uploads_middleware.py) 在图中处理上传信息，[`sandbox_provider.py · get_sandbox_provider`](../../../../backend/packages/harness/deerflow/sandbox/sandbox_provider.py#L202) 按 sandbox.use 解析并缓存提供者。[`middleware.py`](../../../../backend/packages/harness/deerflow/sandbox/middleware.py) 与 [`lease.py`](../../../../backend/packages/harness/deerflow/sandbox/lease.py) 负责运行期间的使用边界。[`tools.py · ls_tool`](../../../../backend/packages/harness/deerflow/sandbox/tools.py#L2586) 可逐步跟到目录初始化、路径校验与 sandbox.list_dir。

|虚拟目录|用途|跟读|
|---|---|---|
|`/mnt/user-data/uploads`|用户输入，采用响应中的实际文件名|[`paths.py · sandbox_uploads_dir`](../../../../backend/packages/harness/deerflow/config/paths.py#L392)|
|`/mnt/user-data/workspace`|中间计算、脚本和草稿|[`paths.py · sandbox_work_dir`](../../../../backend/packages/harness/deerflow/config/paths.py#L384)|
|`/mnt/user-data/outputs`|面向用户的成品|[`present_file_tool.py · _normalize_presented_filepath`](../../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py#L34)|

示例 YAML 为本地 LocalSandboxProvider。本地路径校验不能等同于独立容器隔离。[`AIO`](../../../../backend/packages/harness/deerflow/community/aio_sandbox)、[`E2B`](../../../../backend/packages/harness/deerflow/community/e2b_sandbox)、[`OpenSandbox`](../../../../backend/packages/harness/deerflow/community/opensandbox) 等要分别检查提供者实现与环境。[`Shared 示例扩展`](../../../../examples/deerflow-extension-shared-opensandbox) 和 [`宿主部署挂载`](../../../deploy/docker-compose.yml) 是两种证据，是否真的共享同一份文件仍需目标环境验证。

## 写了文件之后

[`present_file_tool.py · present_file_tool`](../../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py#L91) 的工具名为 `present_files`，接收 filepaths 和注入的调用 ID。校验输出路径后返回 Command，携带工具消息和 artifacts 更新。[`thread_state.py · merge_artifacts`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L104) 合并路径，[`Worker 成果后备处理`](../../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L391) 还有独立交付分支。登记路径与保存文件字节是两个动作。

[`thread_files.py · list_thread_files`](../../../../backend/app/gateway/routers/thread_files.py#L82) 和 [`workspace_files.py · workspace_files_runtime`](../../../../backend/app/gateway/workspace_files.py#L287) 管理文件列表与扫描。[`thread_files.py · _read`](../../../../backend/app/gateway/routers/thread_files.py#L45) 以 owner、线程和目录生成缓存键，等待 service.get 后即使命中缓存也再次检查归属。目录消失与扫描繁忙可分别表现为 404 和 503。[`thread_runs.py · get_run_workspace_changes`](../../../../backend/app/gateway/routers/thread_runs.py#L1857) 查本次变化。`GET /api/threads/{thread_id}/artifacts/{path:path}` 走 [`artifacts.py · get_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L460) → [`artifacts.py · _read_artifact_payload`](../../../../backend/app/gateway/routers/artifacts.py#L324)，复验线程和路径，处理类型、范围、附件和 CSV 输出。[`表格库`](../../../../backend/packages/tabular/integerai_tabular) 提供共享单元格转换。编辑有独立的 [`artifacts.py · update_artifact`](../../../../backend/app/gateway/routers/artifacts.py#L612) 写保护，压缩下载看 [`thread_runs.py · create_run_artifact_archive`](../../../../backend/app/gateway/routers/thread_runs.py#L1758)。

断点比较 files、沙箱实际文件、artifacts 与下载状态。改路径映射同时核对 [`test_uploads_router.py`](../../../../backend/tests/test_uploads_router.py)、[`test_artifacts_router.py`](../../../../backend/tests/test_artifacts_router.py)、[`test_workspace_files_router.py`](../../../../backend/tests/test_workspace_files_router.py)、[`test_artifact_archive.py`](../../../../backend/tests/test_artifact_archive.py) 和 [销售表案例](../walkthroughs/files.md)。

**要点**　用户能成功下载，才证明这条文件交付路径走通。

**自测**　上传响应成功就能从成果 URL 下载报告吗？输入和输出属于不同目录，报告还须计算、落盘、登记并通过读取检查。

本章接口可按处理器查阅 [uploads](../appendices/http.md#gateway-routers-uploads) · [thread_files](../appendices/http.md#gateway-routers-thread-files) · [artifacts](../appendices/http.md#gateway-routers-artifacts)。
