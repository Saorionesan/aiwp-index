# 供应商 A 是否符合准入制度

[返回主文档](../FRONTEND_ARCHITECTURE.md) · [路由](../appendices/routes.md) · [请求](../appendices/requests.md) · [覆盖清单](../appendices/coverage.md)

输入“请按选中的采购制度逐条核对供应商 A，列出处和缺失材料”。本例假设 u-demo 在 th-demo 上能访问所选 WeKnora 库并有授权读取企业供应商记录。两套资源分别校验。没有证据表明前端会固定执行某个供应商审批流程。

```mermaid
sequenceDiagram
 participant P as 页面
 participant H as useChatKnowledge
 participant G as Gateway
 participant L as 消息分组和链接
 P->>H: 选库并提交问题
 H-->>P: snapshot 与身份检查
 P->>G: 本轮范围随消息提交
 G-->>P: 知识工具与可选业务读消息
 P->>L: 显示回答和引用
 L->>G: 按来源句柄请求片段
 G-->>L: 当前仍允许查看的内容
```

图中业务读是否发生取决于后台可用工具、选择和权限。首次知识搜索存在服务端主动安排的路径。

|位置|示意值与判断|
|---|---|
|[`weknora-scope-selector.tsx`](../../../../frontend/src/components/workspace/knowledge/weknora-scope-selector.tsx) → [`weknora-scope.ts · selectedWeKnoraScope`](../../../../frontend/src/core/knowledge/weknora-scope.ts#L34)|构造 version=2、provider=weknora、mode=selected 与非空 kb_ids。使用本地库 UUID，不能传一个库名代替|
|[`use-chat-knowledge.tsx · useChatKnowledge`](../../../../frontend/src/components/workspace/knowledge/use-chat-knowledge.tsx#L52)|看 provider、viewer、snapshot、issue。awaitAdmission 为真时观察输入框何时触发 onSent|
|[`提交选项`](../../../../frontend/src/components/workspace/chats/chat-page.tsx#L448)|范围放进本次人类消息的 additional_kwargs.knowledge_scope。假设本轮 run-4。预建线程后若用户已变，旧操作应失效|
|[`runtime.py · KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326)|符合条件时服务端先查制度。假设引用 C1 表示需要许可证和质量审核。[`business-cards.tsx · BusinessReadCard`](../../../../frontend/src/components/workspace/messages/business-cards.tsx#L237) 假设只返回了许可证有效|
|[`sources.ts · collectKnowledgeSources`](../../../../frontend/src/core/knowledge/sources.ts#L36) 与 [`markdown-link.tsx`](../../../../frontend/src/components/workspace/messages/markdown-link.tsx)|核对引用和文字是否对应。缺少质量审核证据时只能指出缺项。没有业务执行记录就不能声称核实了供应商现况|
|[`center-api.ts · knowledgeCenterApi`](../../../../frontend/src/core/knowledge/center-api.ts#L40)|点来源时核对 source_handle、返回文档版本与当前授权。已撤权、无命中、缺少引用标识应分开处理|

模拟中要确认两种失败。第一种是选库后权限变化，旧选择应提示重新确认。第二种是返回文字但缺少可用片段，不能伪造引用。验证 [`scope.test.ts`](../../../../frontend/tests/unit/core/knowledge/scope.test.ts)、[`sources.test.ts`](../../../../frontend/tests/unit/core/knowledge/sources.test.ts)、[`knowledge-citations.spec.ts`](../../../../frontend/tests/e2e/knowledge-citations.spec.ts)。E2E 链接供阅读。
