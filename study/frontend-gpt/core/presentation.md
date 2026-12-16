# 样式、主题、语言和首屏性能

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

开发中经常遇到一个按钮在设置页正常，搬到聊天里样式缺失。先看当前路由实际导入哪份 CSS，再看 Tailwind 收集了哪些源文件。

## 从样式入口往下找

- [`app/layout.tsx`](../../../../frontend/src/app/layout.tsx) 全局导入 [`globals.css`](../../../../frontend/src/styles/globals.css)。其中包括基础重置、route-theme、Staffdeck tokens、字体、兼容样式、Toast、Markdown 与执行历史。[`staffdeck-surface.tsx`](../../../../frontend/src/components/staffdeck-surface.tsx) 决定业务表面的包裹方式。组件的视觉效果可能来自 CSS 变量和上级作用域。
- [`application.css`](../../../../frontend/src/styles/application.css) 包含较宽的 @source 范围。聊天有 [`conversation.css`](../../../../frontend/src/styles/conversation.css)、[`workspace-shell-sources.css`](../../../../frontend/src/styles/workspace-shell-sources.css) 和 [`streamdown-sources.css`](../../../../frontend/src/styles/streamdown-sources.css)。会话列表另看 [`conversation-list.css`](../../../../frontend/src/styles/conversation-list.css)。新增组件先确认这条路径的源扫描范围。动态拼接的类名还要确认能被静态收集。
- 基础交互控件在 [`components/ui`](../../../../frontend/src/components/ui)，提示输入等在 [`ai-elements`](../../../../frontend/src/components/ai-elements)，业务语义在 [`workspace 组件`](../../../../frontend/src/components/workspace) 或 [`org 组件`](../../../../frontend/src/components/org)。[`utils.ts`](../../../../frontend/src/lib/utils.ts) 里查类名合并。动一个通用弹窗要回看键盘焦点、关闭、窄屏和不同页面中的样式来源。
- [`theme-provider.tsx`](../../../../frontend/src/components/theme-provider.tsx) 与 [`skin.ts · applyUiSkinToDocument`](../../../../frontend/src/core/settings/skin.ts#L41) 是不同机制。根布局使用 class 主题，Staffdeck 皮肤用 data-sd-skin。[`skin.ts · UI_SKIN_INIT_SCRIPT`](../../../../frontend/src/core/settings/skin.ts#L57) 在 React 接管前先读 aiwp.ui-skin，也兼容旧的本地设置。四种皮肤为 obsidian、titanium、glacier、frost，默认 obsidian。初始脚本与后续设置必须认同同一个值。

## 一句中文提示从哪里来

1. [`server.ts · detectLocaleServer`](../../../../frontend/src/core/i18n/server.ts#L6) 读取 locale Cookie，交给 [`locale.ts · normalizeLocale`](../../../../frontend/src/core/i18n/locale.ts#L31)。应用支持 en-US 和 zh-CN，默认 en-US。公共文档的语言路由参数另行转换。
2. [`authenticated-shell.tsx · AuthenticatedShell`](../../../../frontend/src/components/auth/authenticated-shell.tsx#L23) 加载启动标签。[`workspace-provider.tsx · WorkspaceI18nProvider`](../../../../frontend/src/core/i18n/workspace-provider.tsx#L18) 按 locale 保存词典 Promise，使用 React 的 use 读取初始结果，交 [`use-catalog-state.ts`](../../../../frontend/src/core/i18n/use-catalog-state.ts) 处理后续切换。尚未完成的读取可由上级 Suspense 显示回退。
3. [`i18n/hooks.ts · useI18n`](../../../../frontend/src/core/i18n/hooks.ts#L17) 把当前语言和 t 交给组件。新增业务提示先确认 [`locales/types.ts`](../../../../frontend/src/core/i18n/locales/types.ts) 的结构，再维护 [`en-US.ts`](../../../../frontend/src/core/i18n/locales/en-US.ts)、[`zh-CN.ts`](../../../../frontend/src/core/i18n/locales/zh-CN.ts) 和该域拆分词典。登录消息另看 [`auth-messages.ts`](../../../../frontend/src/core/i18n/auth-messages.ts)。
4. [`user-preferences.ts · useSyncLocalePreference`](../../../../frontend/src/core/settings/user-preferences.ts#L39) 与个人偏好同步。切换后刷新又变回去，分别看服务端初始语言、客户端目录和用户偏好回写顺序。不要用页面上某个英文错误字符串作逻辑分支。

## 如何确认一次优化有效

[`performance-budgets.json`](../../../../frontend/performance-budgets.json) 与 [`measure-route-assets.mjs`](../../../../frontend/scripts/measure-route-assets.mjs) 给出路由资源检查入口。先确认构建和加载的路由，再比较脚本、样式和动态加载。[`chat-box.tsx`](../../../../frontend/src/components/workspace/chats/chat-box.tsx) 的动态面板、[`virtual-message-list.tsx`](../../../../frontend/src/components/workspace/messages/virtual-message-list.tsx) 的虚拟列表、[`threads/hooks.ts · decideCoalesce`](../../../../frontend/src/core/threads/hooks.ts#L1604) 的流更新合并分别减少初始载入、挂载节点和更新频率，彼此不能互证。

阅读 [`skin.test.ts`](../../../../frontend/tests/unit/core/settings/skin.test.ts)、[`translations.test.ts`](../../../../frontend/tests/unit/core/i18n/translations.test.ts)、[`data-analysis-parity.test.ts`](../../../../frontend/tests/unit/core/i18n/data-analysis-parity.test.ts)、[`chat-box.dom.test.tsx`](../../../../frontend/tests/unit/components/workspace/chats/chat-box.dom.test.tsx)。本次没有用真实浏览器测量产品首屏或打包体积。
