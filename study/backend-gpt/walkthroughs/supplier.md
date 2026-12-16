# 供应商 A 是否满足准入条件

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

前提是员工 u-demo 在 th-demo 的 run-4 选择了可访问的 WeKnora 制度库，同时有已发布的供应商读取能力。以下是组合推演，仓库没有在这次核对中证实一个固定的供应商审批流程。输入为“查供应商 A 的记录，对照本次所选准入制度，逐条列出符合项和缺项”。

```mermaid
sequenceDiagram
  participant G as Gateway
  participant K as 知识中间件
  participant P as WeKnora 替身
  participant L as 模型
  participant B as 业务读取替身
  G->>K: 已选范围与本次身份
  K->>K: 条件满足时安排第一次搜索
  K->>P: 授权库内检索与取块
  P-->>K: 片段和版本
  K->>L: 本次允许的证据与工具
  L->>B: 按需发现并读取供应商
  B-->>L: 字段和执行引用
  L-->>G: 最终比较和出处
```

第一轮搜索可以先于真实模型请求。后半段业务工具是否被选择、字段怎样对齐、是否需要澄清由模型和可用合同共同决定。图省略了工具查找回合。

|检查|跟读与虚构快照|
|---|---|
|范围|[`runtime.py · prepare`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L169) 检查所选库、实例和当前用户，[`runtime.py · prepare`](../../../../backend/app/aiwp/business/runtime.py#L194) 独立给出业务可用范围。一个通过不会自动让另一个通过|
|首次搜索|[`runtime.py · KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326) 的 _search 需要有效非委派权限、选库、可用搜索工具、可提取且合法的问题、尚未安排首次检索。它构造带 call_id 的 AIMessage 并记录，直接交给图执行|
|检索|[`retrieval.py · _search`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L428) 取候选、校验并生成证据。假设 citation_id 记作 C1，片段要求许可证有效、质量审核通过。证据只用于本次模拟|
|补充|[`runtime.py · ToolReadInput`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L84) 接受 citation_id，[`runtime.py · ToolSearchInput`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L77) 的 within_citation 可继续找同文档的“例外条款”。发生撤权要重新检查|
|事实|[`service.py · read`](../../../../backend/app/aiwp/business/service.py#L684) 返回 exec-A，假设许可证有效，质量审核字段缺失。此处只做读取，不触发准入写操作|
|答案|应将“有效”关联到 exec-A，将规则关联到 C1，质量项标成资料不足。[`runtime.py · _ensure_source_links`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L368) 在条件满足时补充检索来源，不能据此认定每句话都有逐项论证|

验证先看 [`test_aiwp_knowledge_center_api.py · test_selected_knowledge_is_searched_before_the_model_and_answer_has_a_source`](../../../../backend/tests/test_aiwp_knowledge_center_api.py#L865) 与 [`test_aiwp_knowledge_center_api.py · test_search_and_source_reauthorize_during_inflight_revoke`](../../../../backend/tests/test_aiwp_knowledge_center_api.py#L551)，再单独核对 [通用业务读](tickets.md)。这些证据分别支持子链。若只拿到了制度或只查到供应商资料，应明确缺少另一侧，不能给出确定合规结论。
