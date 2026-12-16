# 数据源连接、元数据和只读执行

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

分析师想先预览 sales.orders 的几行记录。此时完全可以不经过主 Agent。先读这条较短的路径，再跟 [Data Agent](data-agent.md) 在它上面加了哪些约束。

## 管理连接与目录

[`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 将 data_sources.agent 单独取出后构造 [`service.py · DataSourceService`](../../../../backend/app/aiwp/data_sources/service.py#L34)。[`config.py · DataSourceConfig`](../../../../backend/app/aiwp/data_sources/config.py#L23) 控制启用与资源限制。配置错误可保留接口但服务不可用。[`SourceType`](../../../../backend/app/aiwp/data_sources/schemas.py#L9) 声明 postgresql、mysql、oracle、sqlite，这是可查询源的类型。[`service.py · _initialize`](../../../../backend/app/aiwp/data_sources/service.py#L81) 对平台自身要求 PostgreSQL，多个 Gateway 还要核对组织路由。[`service.py · start`](../../../../backend/app/aiwp/data_sources/service.py#L66) 将控制面、远程网络与取消工作分配到不同线程池，初始化异常会将服务置为不可用。调试先观察 unavailable、repository 和实际 worker 数量。

- `POST /api/aiwp/v1/data-sources` → [`router.py · create`](../../../../backend/app/aiwp/data_sources/router.py#L91) → [`repository.py · create`](../../../../backend/app/aiwp/data_sources/repository.py#L172)。读 [`models.py`](../../../../backend/app/aiwp/data_sources/models.py) 中 aiwp_data_sources、aiwp_data_source_secrets 和存储登记表。注意 owner、连接版本和启停状态，个人或共享连接的访问流程看 [`service.py · authorize`](../../../../backend/app/aiwp/data_sources/service.py#L118)。SQLite 文件有独立接收与存储入口，普通会话上传不会自动变成数据源。
- `POST …/data-sources/{source_id}/test` 与未保存连接测试分开。[`router.py · catalog_route`](../../../../backend/app/aiwp/data_sources/router.py#L141) 在循环内安装 databases、schemas、objects、object 四个 GET。[`service.py · metadata`](../../../../backend/app/aiwp/data_sources/service.py#L517) → [`service.py · _metadata`](../../../../backend/app/aiwp/data_sources/service.py#L457) 在线程工作中调用 [`connectors.py · Connector`](../../../../backend/app/aiwp/data_sources/connectors.py#L65) 的目录、列和描述查询。观察 database、schema、kind、connection_version 和请求的刷新选项。缺少依赖的库名可在进驱动前被拒绝。

## 从 202 到实际 SQL

|阶段|同步边界与状态|
|---|---|
|接收|`POST /api/aiwp/v1/data-sources/{source_id}/queries` → [`router.py · query`](../../../../backend/app/aiwp/data_sources/router.py#L171) → [`service.py · _submit`](../../../../backend/app/aiwp/data_sources/service.py#L532)。检查 SQL 字节、行数限制及 existing_query。返回 query_id、state、submitted_at 和 poll_after_ms|
|登记|[`repository.py · admit`](../../../../backend/app/aiwp/data_sources/repository.py#L456) 记录执行、范围与配额。普通新请求由 [`service.py · _launch_query`](../../../../backend/app/aiwp/data_sources/service.py#L569) 创建名为 aiwp-data-query- 加 ID 的 Task。已有请求不重复创建。组织路由分支另走 [`routing.py`](../../../../backend/app/aiwp/data_sources/routing.py)|
|运行|[`service.py · _execute_measured`](../../../../backend/app/aiwp/data_sources/service.py#L753) 将阻塞驱动工作送给 network，[`service.py · _execute_sync_measured`](../../../../backend/app/aiwp/data_sources/service.py#L584) 打开连接。预览按已确认的列、排序和行数生成语句。自由查询走 [`sql.py · validate_sql`](../../../../backend/app/aiwp/data_sources/sql.py#L195)，带分析范围的查询走 [`sql.py · validate_scoped_sql`](../../../../backend/app/aiwp/data_agent/sql.py#L195)|
|执行前|再查 repo.execution 和目标对象。SQLite 有额外授权器。实际语句到 [`cursor.execute`](../../../../backend/app/aiwp/data_sources/service.py#L679)。注意方言、对象范围、隐藏字段和取消句柄|
|完成|[`repository.py · finish`](../../../../backend/app/aiwp/data_sources/repository.py#L632) 保存执行状态，查询结果受 [`storage.py`](../../../../backend/app/aiwp/data_sources/storage.py) 的空间与存续条件限制。`GET /api/aiwp/v1/data-source-queries/{query_id}` 读状态，`…/rows` 读行，`…/cancel` 申请取消|

若校验拒绝，例如 sql_not_readonly，`_execute_measured` 可把它投影为 rejected。驱动超时、用户取消、任务取消分别关注 timeout、cancelled、interrupted。即使 succeeded 也要看 row_count、truncation、warnings。不要在控制库事务中假定外部驱动能一起回滚。

改动先比较 [`test_aiwp_data_sources_policy.py`](../../../../backend/tests/test_aiwp_data_sources_policy.py)、[`test_aiwp_data_sources_postgres.py`](../../../../backend/tests/test_aiwp_data_sources_postgres.py)、[`test_aiwp_data_sources_view_definition.py`](../../../../backend/tests/test_aiwp_data_sources_view_definition.py) 和 [`test_aiwp_data_query_optimizations.py`](../../../../backend/tests/test_aiwp_data_query_optimizations.py)。

**要点**　提交、驱动执行、结果获取各自都有授权和失败窗口。

**自测**　元数据能列出表就能在分析中查任意列吗？还受本次分析上下文、列策略与执行前复查限制。

本章接口可按处理器查阅 [data_sources](../appendices/http.md#aiwp-data-sources-router)。
