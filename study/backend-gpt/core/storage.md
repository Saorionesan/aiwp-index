# 配置、持久化与恢复

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

刚才还看得到消息，重启后线程标题仍在，消息页却空了。先找这两个视图分别依赖的存储。把所有数据都归到一个“聊天数据库”会走错方向。

## 这次进程读到了什么

1. [`app_config.py · resolve_config_path`](../../../../backend/packages/harness/deerflow/config/app_config.py#L470) 按显式路径、`AIWP_CONFIG_PATH`、项目文件、兼容的 backend 与仓库根候选路径查找。显式环境路径错误会报错。[`env.py`](../../../../backend/packages/harness/deerflow/env.py) 处理兼容名称，[`runtime_paths.py`](../../../../backend/packages/harness/deerflow/config/runtime_paths.py) 处理项目目录。配置文件的查找与线程数据目录的解析是两件事。
2. [`装载入口`](../../../../backend/packages/harness/deerflow/config/app_config.py#L511) 读取 YAML、解析环境变量与数据库默认值。[`app_config.py · _from_yaml_text`](../../../../backend/packages/harness/deerflow/config/app_config.py#L516) 先取动态设置，再让 YAML 中显式设置的 extensions 字段覆盖对应值。[`extensions_config.py · ExtensionsConfig`](../../../../backend/packages/harness/deerflow/config/extensions_config.py#L451) 对应可变的 MCP、技能等设置。运营者配置的 Python `plugins` 在构造 Gateway 时加载。不要把 Python 导入写入动态配置。
3. [`app_config.py · get_app_config`](../../../../backend/packages/harness/deerflow/config/app_config.py#L815) 要区分当前作用域配置、测试显式设置、文件签名及托管模型合并。[`services.py · scoped_run_after_metadata`](../../../../backend/app/gateway/services.py#L2609) 为运行绑定上下文并在退出时恢复。修改文件后，新请求有机会取得新配置，执行中的图不会因此重建。
4. 对照 [`启动字段表`](../../../../backend/packages/harness/deerflow/config/reload_boundary.py#L45) 核对 plugins、database、checkpointer、run_events、agent_storage、stream_bridge、sandbox、调度、渠道及日志等。已有对象的生命周期决定重启边界。MCP 普通工具刷新与启动时读取的长任务配置快照也要分开查。

## 状态按什么键读取

|读者想知道的事|写入或读取位置|进程退出后|
|---|---|---|
|有哪些线程，属于哪个项目|[`thread_store`](../../../../backend/app/gateway/deps.py#L765) 选择元数据实现，[`threads.py`](../../../../backend/app/gateway/routers/threads.py) 读列表|查 SQL 或后备 Store 及其目录|
|这次请求有没有完成|[`manager.py · RunRecord`](../../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L217) 与 [`Run 仓储`](../../../../backend/packages/harness/deerflow/persistence/run)|SQL 可留行，`task`、Event、协程栈均消失|
|下一步图从哪继续|[`async_provider.py · make_checkpointer`](../../../../backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py#L220) 保存线程检查点、通道写入和状态|取决于 saver。持久库需要同一命名空间和兼容模式|
|某个命名空间的独立条目|[`provider.py · _resolve_store_config`](../../../../backend/packages/harness/deerflow/runtime/store/provider.py#L54)、[`async_provider.py · make_store`](../../../../backend/packages/harness/deerflow/runtime/store/async_provider.py#L107)|按 Store 后端，和按 checkpoint_id 读图不同|
|某个工具调用了什么|[`journal.py · RunJournal`](../../../../backend/packages/harness/deerflow/runtime/journal.py#L300) → [`事件存储`](../../../../backend/packages/harness/deerflow/runtime/events/store)|[`__init__.py · make_run_event_store`](../../../../backend/packages/harness/deerflow/runtime/events/store/__init__.py#L5) 支持 memory、db、jsonl。示例用 memory，db 缺 session factory 会退回内存|
|浏览器从哪里续读|[`async_provider.py · make_stream_bridge`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/async_provider.py#L51)|默认本机内存。Redis 可跨进程，仍有保留窗口与清理|
|用户上传和生成的字节|[`paths.py`](../../../../backend/packages/harness/deerflow/config/paths.py)、[`存储实现`](../../../../backend/packages/harness/deerflow/storage)|本地持久目录、共享挂载或对应后端要保留，线程字段往往只记路径|
|跨会话偏好|[`manager.py`](../../../../backend/packages/harness/deerflow/agents/memory/manager.py) 与 [`记忆后端`](../../../../backend/packages/harness/deerflow/agents/memory/backends)|按实现、用户和写入策略决定。摘要只面向当前上下文|
|业务变更|[`models.py`](../../../../backend/app/aiwp/business/models.py)、[`models.py`](../../../../backend/app/aiwp/data_agent/models.py) 等服务私有表与外部系统|提交、对账与保留策略独立，不能从对话恢复反推|
|加速读取|[`检查点缓存`](../../../../backend/packages/harness/deerflow/runtime/checkpoint_cache)、[`cache.py`](../../../../backend/packages/harness/deerflow/mcp/cache.py)|要区分缓存未命中和权威记录不存在，先看原始存储|

旧 `checkpointer` 段存在时优先于统一 database，Store 同样沿用这个优先级。否则可选 memory、sqlite、postgres。参见 [`async_provider.py · _select_inner_checkpointer`](../../../../backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py#L192)。`checkpoint_channel_mode` 在启动冻结。full 和 delta 的状态结构由 [`thread_state.py · get_thread_state_schema`](../../../../backend/packages/harness/deerflow/agents/thread_state.py#L516) 区分，后者按消息写入合并和快照频率读回，不能直接拿最后一条增量充当完整历史。

`stream_bridge` 显式配置优先。未设置时 [`async_provider.py · _resolve_config`](../../../../backend/packages/harness/deerflow/runtime/stream_bridge/async_provider.py#L33) 可因 `AIWP_STREAM_BRIDGE_REDIS_URL` 选 Redis。多 Worker 要同时核对 [`deps.py · _enforce_postgres_for_multi_worker`](../../../../backend/app/gateway/deps.py#L132)、运行租约、共享路径与跨进程订阅，单改数据库无法传递另一个进程内的队列。

## 两条迁移链

- [`engine.py · init_engine`](../../../../backend/packages/harness/deerflow/persistence/engine.py#L91) → [`bootstrap.py · bootstrap_schema`](../../../../backend/packages/harness/deerflow/persistence/bootstrap.py#L634)。基础库先取后端锁并检查状态。空库可建表后 stamp，老库仅补基线表再 stamp 和 upgrade，已有版本按当前修订判断。`create_all` 不会替你给任意旧表补列。详见 [`基础迁移环境`](../../../../backend/packages/harness/deerflow/persistence/migrations/env.py)。
- [`extension.py · install`](../../../../backend/app/aiwp/extension.py#L7) 依 `auto_migrate` 注册 [`startup.py · migrate_on_startup`](../../../../backend/app/aiwp/persistence/startup.py#L25)，要求符合声明并使用 PostgreSQL。[`database.py · migrate`](../../../../backend/app/aiwp/persistence/database.py#L321) 走独立环境和 `aiwp_alembic_version`。[`database.py · schema_ready`](../../../../backend/app/aiwp/persistence/database.py#L232) 对照功能表和修订集合，能访问聊天表并不保证业务模块已具备所需列。
- [`schema_filter.py`](../../../../backend/app/aiwp/persistence/schema_filter.py) 与 [`_env_filters.py`](../../../../backend/packages/harness/deerflow/persistence/migrations/_env_filters.py) 是查表归属的起点。[数据表和迁移清单](../appendices/data.md) 记录模型与修订。ORM 外键、迁移产生的实际约束、现网安装结果要分开验证。新增功能以 PostgreSQL 为核对目标，示例 YAML 中的 sqlite 只解释默认示例行为。

排查时先对比 [`test_checkpoint_mode.py`](../../../../backend/tests/test_checkpoint_mode.py)、[`test_reload_boundary.py`](../../../../backend/tests/test_reload_boundary.py) 和 [`test_aiwp_startup_migration.py`](../../../../backend/tests/test_aiwp_startup_migration.py)。本文未执行迁移。即便为调试启动应用，也要先确认使用隔离库，因为启动路径本身包含建表与迁移动作。
