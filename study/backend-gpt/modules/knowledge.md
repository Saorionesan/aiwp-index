# 制度文档怎样变成可核对的引用

[返回主文档](../BACKEND_ARCHITECTURE.md) · [覆盖清单](../appendices/coverage.md) · [接口](../appendices/http.md) · [数据表](../appendices/data.md)

采购上传了准入制度。几分钟后员工问供应商是否合规，回答却没有出处。先确认文件在哪条链路，再看文档是否可检索、这位员工能读哪些库、模型实际拿到了哪段证据。

## 两条检索入口

- [`knowledge.py`](../../../../backend/app/gateway/routers/knowledge.py) 下的 `GET /api/knowledge/retrieval-catalog/datasets` 调用 [`tools.py`](../../../../backend/packages/harness/deerflow/community/ragflow/tools.py) 的数据集与客户端解析。它服务于原有目录。[`LightRAG 实现`](../../../../backend/packages/harness/deerflow/community/lightrag) 的存在也不能证明当前配置选择了它。
- [`extension.py · install`](../../../../backend/app/aiwp/knowledge_center/extension.py#L11) 注册知识中心路由、服务和准入。[`config.py · KnowledgeConfig`](../../../../backend/app/aiwp/knowledge_center/config.py#L75) 默认 enabled 为 false，chat_provider 为 legacy。要走本章聊天分支需 weknora、运行策略注册成功、服务与 Provider 可用、实际选择范围。[`runtime.py · filter_tools`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L164) 在该模式过滤旧知识工具。配置归属在 AIWP 的 knowledge_center，修改构造期配置后重启。

[`service.py · start`](../../../../backend/app/aiwp/knowledge_center/service.py#L62) 在缺少持久会话工厂或平台未使用 PostgreSQL 时记录 KB_POSTGRES_REQUIRED。还要检查 Provider、来源签名配置及本地暂存目录，不能只查远端服务能否访问。只核实配置是否可用，别输出签名材料。

## 文件为什么会停在处理中

下面路径以 `/api/aiwp/v1/knowledge-center` 为根。管理员先查 meta、Provider 健康和建库权限。`POST /bases` 建立本地库与 Job。[`models.py`](../../../../backend/app/aiwp/knowledge_center/models.py) 中 ProviderRow、KnowledgeBaseRow、DocumentRow、GrantRow、JobRow 分别管理部署实例、库、文档映射、授权与后台动作。用本地 UUID 跟读，不把上游 ID 当本地 ID。

1. 在 [`router.py · upload`](../../../../backend/app/aiwp/knowledge_center/router.py#L256) 停住。`POST /bases/{kb_id}/documents/upload` 先经 [`repository.py · authorize_upload`](../../../../backend/app/aiwp/knowledge_center/repository.py#L305)，检查单文件 multipart 的 file、大小、名额、X-Expected-User-Id 与 Idempotency-Key，再由 [`staging.py`](../../../../backend/app/aiwp/knowledge_center/staging.py) 暂存。过大可报 413。未被新任务采用的暂存文件要移除。
2. [`repository.py · accept`](../../../../backend/app/aiwp/knowledge_center/repository.py#L489) 在本地接受 upload_document，返回 202 和 [`schemas.py · Receipt`](../../../../backend/app/aiwp/knowledge_center/schemas.py#L157)，包括 kb_id、document_id、job_id、status、trace_id。此刻尚无可供模型引用的片段。
3. [`jobs.py · step`](../../../../backend/app/aiwp/knowledge_center/jobs.py#L331) 串起认领、准备、校验和 [`jobs.py · _send`](../../../../backend/app/aiwp/knowledge_center/jobs.py#L350)，实际网络接口见 [`provider.py · WeKnora`](../../../../backend/app/aiwp/knowledge_center/provider.py#L104)。派发、远端结果与回写分开。看 claim、租约、文档版本及 process_status，[`jobs.py · publish`](../../../../backend/app/aiwp/knowledge_center/jobs.py#L238) 有 ready 和解除 blocks_retrieval 的路径。关闭 worker 或上游解析失败时看 `GET /jobs/{job_id}`，重试要用现有 Job 的语义。
4. `POST /bases/{kb_id}/grants` 与 [`repository.py · set_grant`](../../../../backend/app/aiwp/knowledge_center/repository.py#L341) 控制共享。建库资格、上传管理和检索许可应分别核对，不能靠数据库里“文档存在”判断。

## 从范围到证据

[`knowledge_scope_admission.py`](../../../../backend/app/gateway/knowledge_scope_admission.py) 与 [`runtime.py · prepare`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L169) 检查 version 2、selected、kb_ids、provider 实例、主体、Agent 范围以及会话绑定，组织任务有专门的指派检查。实例已变可得到 KB_SCOPE_RESELECT_REQUIRED。没有选中范围可直接返回 None。恢复受保护中断也有自己的判定。

[`runtime.py · KnowledgeFirst`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L326) 在主 Agent 具备有效选库范围、搜索工具和可用问题等条件时，会构造首次调用并跳过这一次模型请求。[`runtime.py · _ensure_source_links`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L368) 还可以为缺少有效引用的可见回答补上“检索来源”。这只能证明片段已提供给模型，不能逐句证明结论。

模型可请求 `knowledge_search`，参数见 [`runtime.py · ToolSearchInput`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L77)。[`retrieval.py · search`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L507) 限制并发和超时，[`retrieval.py · _search`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L428) 调上游检索、取块与校验，[`retrieval.py · publish`](../../../../backend/app/aiwp/knowledge_center/retrieval.py#L285) 复查并生成追踪与引用。`knowledge_read` 使用本次 citation_id，within_citation 在同文档内定向寻找缺少的条款。[`runtime.py · RunEvidence`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L98) 管本轮临时证据，[`runtime.py · finished`](../../../../backend/app/aiwp/knowledge_center/runtime.py#L231) 收尾。模型可见正文与持久记录分开，别在聊天历史中找完整知识库副本。

管理检索 `POST /retrieval/search` 返回 [`schemas.py · SearchResult`](../../../../backend/app/aiwp/knowledge_center/schemas.py#L199)。看 status 为 ok 还是 no_hits、truncated、warnings 和 citations。`GET /sources/{source_handle}` 读取来源，`GET /retrieval/traces/{search_id}` 查检索过程。撤权或文档换代后原证据可能失效。参见 [供应商案例](../walkthroughs/supplier.md)、[`test_aiwp_knowledge_center_api.py`](../../../../backend/tests/test_aiwp_knowledge_center_api.py) 与 [`test_aiwp_knowledge_center_provider.py`](../../../../backend/tests/test_aiwp_knowledge_center_provider.py)。

**要点**　从上传回执到引用之间还隔着远端解析、范围选择与证据复验。

**自测**　有 job_id 能推断搜索一定命中吗？不能，先看文档就绪和授权，再看实际查询与返回片段。

本章接口可按处理器查阅 [knowledge](../appendices/http.md#gateway-routers-knowledge) · [knowledge_center](../appendices/http.md#aiwp-knowledge-center-router)。
