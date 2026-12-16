# 设置、记忆和通知

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

两部设备同时改语言，刷新后究竟应该显示什么？先区分浏览器本地项、账号同步项、线程参数和 Agent 长期记忆。

## 弹窗从何处打开

[`settings-dialog-store.ts · openSettingsDialog`](../../../../frontend/src/components/workspace/settings/settings-dialog-store.ts#L52) 写入共享弹窗状态，[`settings-dialog-host.tsx`](../../../../frontend/src/components/workspace/settings/settings-dialog-host.tsx) 挂载实际弹窗，[`settings-dialog.tsx`](../../../../frontend/src/components/workspace/settings/settings-dialog.tsx) 选择页面组件。[`workspace-settings-deep-link.tsx · WorkspaceSettingsDeepLink`](../../../../frontend/src/components/workspace/workspace-settings-deep-link.tsx#L38) 将 `?settings=…` 映射到对应分区。旧 models 入口会先执行 retiredModelSettingsUrl 跳转，详见 [模型连接](models.md)。关闭时检查是否移除当前 search 中的 settings，保留其他参数。

## 一次偏好变更

1. [`settings/hooks.ts · useLocalSettings`](../../../../frontend/src/core/settings/hooks.ts#L17) 用外部订阅拿到当前快照和更新函数。[`store.ts · updateLocalSettings`](../../../../frontend/src/core/settings/store.ts#L214) 和 [`local.ts · safeLocalStorage`](../../../../frontend/src/core/settings/local.ts#L54) 处理本地存储，受限浏览器可能拒绝访问。deerflow.local-settings 与线程模型缓存不要当成权限依据。
2. [`user-preferences-boundary.tsx · UserPreferencesBoundary`](../../../../frontend/src/core/settings/user-preferences-boundary.tsx#L13) 选择有效 owner，特殊默认用户和静态模式有单独分支。[`user-preferences.ts · startUserPreferences`](../../../../frontend/src/core/settings/user-preferences.ts#L64) 按用户拼接 deerflow.preferences. 前缀，读取本地已确认信息与 sessionStorage 的 pending 队列。接口为 `GET /api/v1/auth/preferences` 和 PATCH。
3. [`preferences-sync.ts · PreferencesSync`](../../../../frontend/src/core/settings/preferences-sync.ts#L53) 的 edit 合并 pending，publish 让本地先看到结果。flush 复用执行中的 Promise，run 先读远端，再循环提交待写字段。只有一个键在发送期间没有再变，成功后才从 pending 删除。stop 后晚到的结果不能覆盖新身份的状态。
4. 若语言和外观不同步，查 [`user-preferences.ts · preferencesFromSettings`](../../../../frontend/src/core/settings/user-preferences.ts#L53)、[`preferences-sync.ts · parsePreferences`](../../../../frontend/src/core/settings/preferences-sync.ts#L34) 的字段范围和 [`skin.ts`](../../../../frontend/src/core/settings/skin.ts) 的首屏脚本。写请求未确认时不能因 UI 已改变就认为服务器已保存。

## 记忆和通知的边界

[`memory-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/memory-settings-page.tsx) → [`memory/hooks.ts · useMemory`](../../../../frontend/src/core/memory/hooks.ts#L17) → [`memory/api.ts · loadMemory`](../../../../frontend/src/core/memory/api.ts#L84)。读取 `GET /api/memory`、编辑 facts 和导入导出使用各自的 API。[`import-memory.ts`](../../../../frontend/src/core/memory/import-memory.ts) 与 [`normalize.ts`](../../../../frontend/src/core/memory/normalize.ts) 负责输入形状和兼容。服务端 [`memory.py · get_memory`](../../../../backend/app/gateway/routers/memory.py#L263) 可能受当前用户、助手或记忆后端能力限制。删除某条事实和清空整份记忆是不同操作。

[`notification-settings-page.tsx`](../../../../frontend/src/components/workspace/settings/notification-settings-page.tsx) 和 [`notification/hooks.ts`](../../../../frontend/src/core/notification/hooks.ts) 管浏览器通知。[`聊天完成回调`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L329) 还会看 document.hidden 或焦点状态。计划任务向消息渠道投递有独立的后台记录，不能用设备通知权限解释全部通知故障。

验证 [`preferences-sync.test.ts`](../../../../frontend/tests/unit/core/settings/preferences-sync.test.ts)、[`user-preferences.dom.test.tsx`](../../../../frontend/tests/unit/core/settings/user-preferences.dom.test.tsx)、[`import-memory.test.ts`](../../../../frontend/tests/unit/core/memory/import-memory.test.ts)、[`hooks.test.ts`](../../../../frontend/tests/unit/core/notification/hooks.test.ts)。修改一个设置时先决定它的用户范围、存储位置及退出账号后的处理。

**要点**　对同一控件分别确认即时值和已持久化值。

**自测**　旧 PATCH 回来会删掉刚改的新语言吗？比较 pending 与当次 sent 的值即可查到清理条件。
