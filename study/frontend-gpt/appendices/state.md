# 状态、持久化和事件速查

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

先在当前 URL 记下 userId、角色、资源 ID 与组件 key，再查表。Query 的失效、浏览器本地保存和服务端提交是相互独立的动作。

## 页面和缓存

|对象|定位键或状态|写入与失效位置|刷新后如何恢复|
|---|---|---|---|
|服务端身份|access_token 关联的当前账户|[`server.ts · getServerSideUser`](../../../../frontend/src/core/auth/server.ts#L22)、[`AuthProvider.tsx`](../../../../frontend/src/core/auth/AuthProvider.tsx)|新请求重新判断身份，不能将用户信息副本当凭据|
|用户偏好|deerflow.preferences. 加用户 ID，待提交项以 .pending 结尾|[`user-preferences.ts · startUserPreferences`](../../../../frontend/src/core/settings/user-preferences.ts#L64) 与 [`preferences-sync.ts · PreferencesSync`](../../../../frontend/src/core/settings/preferences-sync.ts#L53)|已确认值取本地缓存与远端 GET，未提交项可在同标签页重放|
|全局本地设置|deerflow.local-settings|[`local.ts`](../../../../frontend/src/core/settings/local.ts)、[`store.ts`](../../../../frontend/src/core/settings/store.ts)|受浏览器存储限制和覆盖范围影响|
|语言和界面|locale、sidebar_state、aiwp.ui-skin|[`cookies.ts`](../../../../frontend/src/core/i18n/cookies.ts)、[`workspace-content.tsx`](../../../../frontend/src/app/workspace/workspace-content.tsx)、[`skin.ts`](../../../../frontend/src/core/settings/skin.ts)|语言和侧栏使用 Cookie，皮肤可在首屏脚本中读取本地值|
|模型目录|models、user.id、system_role|[`models/hooks.ts · useModels`](../../../../frontend/src/core/models/hooks.ts#L10)|查询缓存 30 秒新鲜期，发送仍会复查|
|模型收藏|deerflow.model-favorites.v1: 加用户范围|[`favorites-store.ts`](../../../../frontend/src/core/models/favorites-store.ts)|可本地持久化，失败时观察 memory 模式|
|线程模型|thread-model-settings、userId、threadId|[`thread-settings.ts`](../../../../frontend/src/core/model-connections/thread-settings.ts)|读服务器修订。区分旧的本地模型设置和服务器绑定|
|会话草稿|deerflow:composer-draft:v1、用户、助手、线程|[`composer-draft.ts`](../../../../frontend/src/core/threads/composer-draft.ts)、[`input-box.tsx`](../../../../frontend/src/components/workspace/input-box.tsx)|在同标签页恢复。发送完成后只清理对应草稿|
|首页携带的范围|dataBindingEntries 与 knowledgeEntries|[`home-handoff.ts`](../../../../frontend/src/core/threads/home-handoff.ts)|模块内 Map。不同于文本草稿，整页重载可能丢失|
|上传复用|uploadCacheRef 中的线程及文件标识|[`发送时查缓存`](../../../../frontend/src/core/threads/hooks.ts#L3015)|仅本地引用。服务器已接收的文件需另查 uploads/list|
|会话列表|threads/search 与 threads/searchInfinite|[`list-hooks.ts`](../../../../frontend/src/core/threads/list-hooks.ts)|重新查询后端，改名、删除、置顶和移动需同步多个缓存|
|运行中集合|threads/running 加用户范围|[`run-status.ts`](../../../../frontend/src/core/threads/run-status.ts)|读取正在运行的线程。常量为 3 秒，受 enabled 限制|
|活动和未读|threads/activity|[`activity.ts · pollThreadActivity`](../../../../frontend/src/core/threads/activity.ts#L235)|增量读取和已读写回，不能用“正在运行”代替未读|
|重连|lg:stream: 加 threadId|[`api-client.ts · clearReconnectRun`](../../../../frontend/src/core/api/api-client.ts#L307)、[`threads/hooks.ts · readReconnectRun`](../../../../frontend/src/core/threads/hooks.ts#L397)|标签页 sessionStorage，缺失时另查活跃运行|
|消息页|thread-messages 加 threadId|[`threads/hooks.ts · useThreadHistory`](../../../../frontend/src/core/threads/hooks.ts#L3746)|按 before_seq 取历史。与 SDK 状态快照分离|
|成果栏|deerflow:artifacts:v1 与 workspace-files-ui 独立前缀|[`artifacts/context.tsx`](../../../../frontend/src/components/workspace/artifacts/context.tsx)|恢复面板、选择与目录，正式成果以 thread.values.artifacts 为准|
|项目与回收站|projects、trash/documents|[`projects/hooks.ts`](../../../../frontend/src/core/projects/hooks.ts)、[`trash/hooks.ts`](../../../../frontend/src/core/trash/hooks.ts)|分别重取详情、文档、会话和回收列表|
|业务中心|business- 前缀集合，第二项为 viewerId|[`business-center/query-keys.ts`](../../../../frontend/src/core/business-center/query-keys.ts)、[`business-center/cache-boundary.tsx`](../../../../frontend/src/core/business-center/cache-boundary.tsx)|切账号或角色重新隔离，操作卡另查当前投影及中断|
|知识中心|knowledge-center、viewer 和范围|[`center-hooks.ts`](../../../../frontend/src/core/knowledge/center-hooks.ts)、[`center-cache.tsx`](../../../../frontend/src/core/knowledge/center-cache.tsx)|重新验证当前账号与可选库，旧引用按原 handle 查|
|数据源|来源、目标版本、queryId、offset 和 limit 等|[`data-sources/query-keys.ts`](../../../../frontend/src/core/data-sources/query-keys.ts)、[`data-sources/cache-boundary.tsx`](../../../../frontend/src/core/data-sources/cache-boundary.tsx)|区分服务端结果和组件里的未保存 SQL|
|数据分析|绑定 revision、run_id、query_id|[`draft-store.ts`](../../../../frontend/src/core/data-agent/draft-store.ts)、[`data-agent/query-keys.ts`](../../../../frontend/src/core/data-agent/query-keys.ts)|草稿是内存状态，已经生效的选择和历史结果重取|
|业务语义|viewer、scope、draft、job、版本|[`semantic/query-keys.ts`](../../../../frontend/src/core/semantic/query-keys.ts)|重新取得当前范围，兼顾尚在执行的编译|
|组织|按用户的组织资源键与 taskId，页面另存当前单元|[`org/query-keys.ts`](../../../../frontend/src/core/org/query-keys.ts)、[`workspace-prefs.tsx`](../../../../frontend/src/core/org/workspace-prefs.tsx)|当前任务还要重新读取详情与事件游标|
|计划历史|scheduled-tasks、runs、taskId、page|[`run-history.ts`](../../../../frontend/src/core/scheduled-tasks/run-history.ts)|最新页有轮询，历史页按选定偏移读取|
|活动指标|conversation-metrics、用户和统计范围|[`conversation-metrics/query-keys.ts`](../../../../frontend/src/core/conversation-metrics/query-keys.ts)|按实际 thread、turn、attempt 重取，避免混入旧快照|
|浏览器|当前身份、线程、WS 会话和控制状态|[`use-browser-stream.ts`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts)、[`browser-governance/cache-boundary.tsx`](../../../../frontend/src/core/browser-governance/cache-boundary.tsx)|重建连接并等待服务端确认，不能从最后一帧推断控制权|

## 接收到事件后看哪里

|信号|第一处处理|需要区分|
|---|---|---|
|SDK onCreated|[`创建回调`](../../../../frontend/src/core/threads/hooks.ts#L2229)|获得运行标识时可以更新 UI，尚未交付答案|
|metadata|[`元信息`](../../../../frontend/src/core/threads/hooks.ts#L2284)|触发线程相关查询刷新|
|messages|[`message-order.ts · mergeMessages`](../../../../frontend/src/core/threads/message-order.ts#L211) 之前由 SDK 组装|请求模式名是 messages-tuple|
|updates|[`stream-state.ts · reduceThreadStateUpdates`](../../../../frontend/src/core/threads/stream-state.ts#L103)|只合并受支持状态字段|
|business_operation|[`business-cards.tsx · BusinessOperationCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L404)|定位、详情、允许的动作、执行结果分开|
|browser_handoff|[`browser-handoff.tsx`](../../../../frontend/src/components/workspace/messages/browser-handoff.tsx)|仅指控制交接，下一步看 WS|
|task_running|[`steps.ts · messageToStep`](../../../../frontend/src/core/tasks/steps.ts#L58)|当前工具提示与历史步骤需要分别维护|
|gap|[`重放缺口`](../../../../frontend/src/core/api/api-client.ts#L360)|转换成 stream_replay_gap，读持久状态再续接|
|end、onFinish、onError|[`threads/hooks.ts · useThreadStream`](../../../../frontend/src/core/threads/hooks.ts#L1947)|传输结束、客户端清理、Run 终态与外部结果分别判断|
|组织事件页|[`org/hooks.ts · useOrgTaskEvents`](../../../../frontend/src/core/org/hooks.ts#L592)|按 after_seq 轮询，非聊天的 SSE 游标|
|浏览器 Live|[`WebSocket 回调`](../../../../frontend/src/components/workspace/browser-view/use-browser-stream.ts#L559)|二进制帧、标签与控制消息分开检查|

## 暂停和释放时的核对

- Query 的 enabled 为假通常只阻止自动拉取。旧值保留与否另看 key、移除、缓存客户端和组件是否卸载。
- AbortController 用于本地等待中的网络操作，旧 Promise 是否可以 setState 还要看当前版本。对已经接纳的 SQL 或 Run，停止需要特定后端动作。
- Blob URL 的创建与释放要配对。见 [`export-download.ts`](../../../../frontend/src/core/data-agent/export-download.ts)、[`export.ts`](../../../../frontend/src/core/skills/export.ts)、[`registry.ts`](../../../../frontend/src/core/extensions/registry.ts)。持久地址优先保存资源标识，不能把临时对象地址存作长期下载链接。
