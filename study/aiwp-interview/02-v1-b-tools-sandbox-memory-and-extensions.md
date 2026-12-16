# V1（下）：DeerFlow 原生外围基座与 Extension 扩展架构

> [← 上一篇：V1（上）Gateway、Runtime 与上下文工程](./01-v1-a-gateway-runtime-and-agent-core.md) ｜ [返回面试总纲](./00-overview-and-pitch.md) ｜ [下一篇：V1.5 认证隔离与模型供应商中心 →](./03-v1.5-auth-isolation-and-model-center.md)
>
> 配套源码字典：[core/04 扩展与共享设施](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/core/04-extension-system-and-shared-infra.md) · [modules/03 Agent/项目/记忆](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/03-agents-projects-threads-and-memory.md) · [modules/08 文件与沙箱](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/08-files-workspace-sandbox-and-browser.md) · [modules/09 后台与多智能体](../../../autonomous-ai-work-platform/docs/architecture/aiwp-backend/modules/09-subagents-org-and-background-runtimes.md)

---

## 一、一句话定位与解决的核心痛点

**一句话定位**：V1 上篇解决的是“智能体怎么跑得稳”，V1 下篇解决的是**“智能体靠什么手脚干活（工具/Skill/MCP/沙箱）、怎么记住长期知识（项目文档架/DeerMem 记忆）、怎么脱离浏览器异步干活（子智能体/批处理/定时/IM），以及最关键的——AIWP 企业业务如何零侵入地长在这个底座上（Extension API 0.3.1 与双迁移链）”**。

**解决的 5 个关键工程痛点**：
1. **工具一多就炸上下文**：接上几十个 MCP Server、上百个工具后，光把所有工具 JSON Schema 塞进 System Prompt 就要吃掉上万 Token，还会严重干扰大模型选工具的准确率。
2. **文件与 Shell 越权风险**：让 AI 读写文件、跑 Python 脚本，稍不注意就会通过软链接（symlink）跨目录偷看宿主机密钥或同事文件，或者没看原文件就直接覆盖写坏代码。
3. **长期记忆既要检索快又要防涉密泄露**：传统做法把所有事实塞进单个大 JSON，并发写易损坏、检索慢；更致命的是如果把数据分析或知识库里的机密数据沉淀进了用户长期记忆，下次普通闲聊就会泄露！
4. **后台耗时任务阻塞对话循环**：长耗时 MCP 工具或批量跑 50 条子任务，如果死等在主 Agent 循环里会把上下文和连接全部拖垮。
5. **底座升级与企业业务代码打架**：如果把 103 张 AIWP 业务表、291 个业务接口直接写进开源 DeerFlow 底座核心，日后同步上游引擎改进会变成合并灾难。

---

## 二、白板级技术架构图（V1 外围能力与扩展挂载全景）

```mermaid
flowchart TD
    Lead["Lead Agent 核心循环 (V1 上篇)"]

    subgraph Hands["手脚能力层 (Tools / Skills / Sandbox)"]
        TS["tool_search 延迟发现<br/>+ McpRouting 关键词直提"]
        Skill["Skill 体系: 扫描(skillscan)<br/>+ inode 投影 + allowed-tools 收敛"]
        SB["6 套 Sandbox Provider<br/>虚拟路径 /mnt/user-data/*<br/>+ ReadBeforeWrite + Audit"]
    end

    subgraph Brain["持久资产与记忆层"]
        Proj["Custom Agent + Project 文档架<br/>+ 24h 软删回收站"]
        Mem["DeerMem v2 长期记忆<br/>分片 Markdown + 本地 FTS5 SQLite<br/>+ MemoryWritePolicy 防泄露"]
    end

    subgraph AsyncBG["原生多智能体与后台运行层"]
        Sub["Subagent (task) 双ID隔离<br/>+ Batch (batch_task) SQL 持久批处理"]
        Sched["ScheduledTask 持久队列<br/>+ Notification Outbox + McpTaskService"]
        IM["10 类 IM 渠道 + GitHub Webhook<br/>(助手类型白名单防泄露)"]
    end

    subgraph ExtLayer["Extension API 0.3.1 扩展边界 (V1.5 ~ V4 唯一入口)"]
        API["deerflow-extension-api (21 纯标准库模块)<br/>Routers / Services / RunAdmission / Placement"]
        DualDB["双 Alembic 迁移链<br/>alembic_version (29表)<br/>vs aiwp_alembic_version (103 零外键表)"]
    end

    Lead --> Hands
    Lead --> Brain
    Lead --> AsyncBG
    API -.仅单向依赖, test_harness_boundary 锁定.-> Lead
    API --> DualDB
```

---

## 三、全量功能项详解（5 大板块 · 17 个核心功能项）

### 板块 A：工具生态、MCP 与 Skill 治理

#### 功能 1：工具统一装配、优先级去重与三关权限模型
- **初学者通俗理解**：Agent 能调的工具来自 5 个渠道（运维配置 `config.yaml`、内置工具、MCP、ACP、Plugin 扩展）。如果两个渠道都注册了同名工具怎么办？系统在 [`deerflow/tools/tools.py::get_available_tools()`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/tools/tools.py#L102-L360) 严格按 **`config > builtins > MCP > ACP > plugin`** 去重。
- **核心架构模式（三关分离，面试排障高频）**：
  1. **第一关（看得见 — Layer-1 装配过滤）**：根据用户 RBAC 权限、`RunInteractionPolicy`（如定时任务剔除 `ask_clarification`）、`allow_host_bash` 开关，未授权的工具连 JSON Schema 都不会送进模型。
  2. **第二关（有资格 — Run 准入冻结）**：AIWP 扩展通过 `RunAdmissionPolicy` 在 Run 创建前把用户实时权限冻结成内存策略包 `RunPolicyBundle`。
  3. **第三关（真执行 — Layer-2 `wrap_tool_call` 实时拦截）**：真正执行工具前再经过 `GuardrailMiddleware`、`SkillToolPolicyMiddleware`、`SandboxAuditMiddleware`、`ReadBeforeWriteMiddleware` 及各业务实时门禁。

#### 功能 2：`tool_search` 延迟工具发现与 `McpRoutingMiddleware`
- **解决什么痛点**：假设企业接了 15 个 MCP Server 共 120 个工具，全量把参数 Schema 塞给 LLM，每轮光工具定义就要花 15,000 Token，成本暴涨且模型容易选错。
- **底层实现**（[`tool_search.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/tools/builtins/tool_search.py)、[`deferred_tool_filter_middleware.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/middlewares/deferred_tool_filter_middleware.py)）：
  - 开启 `tool_search.enabled` 后，MCP 工具（以及 V3 业务中心工具）默认进入 `DeferredToolCatalog`，仅在系统提示词 `<available-deferred-tools>` 列出极短的工具名称列表，**不传完整 JSON Schema**。
  - 模型需要时调用 `tool_search(query="...")`，后端检索匹配工具并将其名称写入 `ThreadState.promoted = {catalog_hash, names}`（如果底层工具目录变更导致 `catalog_hash` 改变，`merge_promoted` Reducer 自动清空旧缓存）。
  - `#33 DeferredToolFilterMiddleware` 只把已提升工具的 Schema 放给模型，并拦截模型试图直接硬盲调未提升工具的行为。
  - **体验加速（`#32 McpRoutingMiddleware`）**：支持运维配置 `prefer` 关键词规则，用户消息一旦命中关键词，在 `before_model` 阶段自动把高频工具预先提升进 `promoted`，省掉模型多跑一轮 `tool_search` 的延迟。

#### 功能 3：MCP 共享/个人隔离、`MCPSessionPool` 与托管集成（`lark-cli`）
- **初学者通俗理解**：MCP（Model Context Protocol）就像给 AI 准备的 USB-C 接口，用来连外部工具服务。系统支持三层 MCP：全局共享（`extensions_config.json`）、用户个人私有（`/api/mcp/personal/config`）以及企业业务中心托管（V3，同名时优先屏蔽原生 MCP）。
- **底层实现**：[`MCPSessionPool`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/mcp/session_pool.py) 按 **`(user_id, server_name, config_fingerprint)`** 三元组隔离复用连接，绝不让用户 A 的个人 MCP 会话被用户 B 串用；Gateway 停机时最后一层才调用 `close_all()` 防止中途断流。
- **托管集成（`deerflow/integrations/`）**：支持一键托管外部工具链（如官方 `lark-cli` 集成，附带 27 个官方飞书 Skill），采用 **Pattern B `lark_broker` 凭据隔离侧车模式**——沙箱里的命令行只与 broker 通信，拿不到用户真实的 OAuth Refresh Token，且凭据与启停状态按用户严格隔离。

#### 功能 4：Skill 技能包全生命周期与 `allowed-tools` 收敛
- **初学者通俗理解**：如果说 Tool 是“锤子、螺丝刀”，Skill 就是“一本写好步骤的《修水龙头操作手册》”（`SKILL.md` + 可选辅助脚本）。Skill 本身不执行代码，而是告诉模型规范步骤。
- **完整工程链路**（[`deerflow/skills/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/skills/)）：
  1. **多层发现**：合并 `skills/public/`、`skills/custom/` 及 `.deer-flow/integrations/skills/`，由 `UserScopedSkillStorage` 解析每个用户启用的 Skill。
  2. **离线安全扫描（`skillscan/`）与只读 Review（`skills/review/`）**：安装或上传自定义 Skill 时执行静态规则 + 可选 LLM 安全审查，阻断夹带提示词注入、窃取环境变量或反弹 Shell 的恶意 Skill（内置只读评审工具 `review_skill_package` 还将结果做标签中和防二次注入）。
  3. **inode 稳定投影（`projection.py`）**：沙箱运行时把授权 Skill 投影到独立只读视图目录 `skills_view/`，保持文件 inode 稳定避免缓存抖动。
  4. **按需激活与 `allowed-tools` 安全收敛**：平时系统提示词只展示极简 Skill 摘要；当用户输入 `/skill-name` 或模型用 `read_file` 读了 `SKILL.md` 时，`SkillActivationMiddleware` 复核 `skill:activate` 权限并注入正文；若该 Skill 声明了 `allowed-tools`，`#24 SkillToolPolicyMiddleware` 会强制把当前可用工具收敛为白名单交集——**铁律：Skill 只能收窄权限，绝不能反向提权**！

---

### 板块 B：文件上传、虚拟路径、成果交付与 6 套 Sandbox

#### 功能 5：虚拟路径映射、防穿越与 `.private/` 屏蔽
- **初学者通俗理解**：不管后端跑在 Mac 本机还是 Linux 容器里，大模型和工具代码永远只能看到统一、干净的三个虚拟路径：
  - `/mnt/user-data/uploads/`（用户上传的原始文件）
  - `/mnt/user-data/workspace/`（Agent 写代码、放中间结果的临时工作台）
  - `/mnt/user-data/outputs/`（Agent 最终准备交差给用户下载的成果目录）
- **安全隔离实现**（[`deerflow/config/paths.py::Paths.resolve_virtual_path`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/config/paths.py)）：
  - 宿主机真实映射到 `{DEER_FLOW_HOME}/users/{safe_user_id}/threads/{thread_id}/user-data/...`（生产共享存储支持 `AIWP_THREAD_DATA_ROOT` 与 `AIWP_HOST_THREAD_DATA_ROOT` 双路径映射）。
  - 全链路使用 **`O_NOFOLLOW` 拒绝符号链接穿越**（防模型在沙箱里 `ln -s /etc/passwd /mnt/user-data/outputs/p.txt` 再借下载接口偷文件）。
  - 下载接口经 `file_visibility.py` 强制屏蔽 `.private/` 子目录（例如 Data Agent 落盘的原始数据 CSV），防止绕过安全导出直接下载未脱敏文件。

#### 功能 6：原子文件上传、`markitdown` 大纲转换与成果交付
- **上传完整流程**（[`routers/uploads.py`](../../../autonomous-ai-work-platform/backend/app/gateway/routers/uploads.py)）：
  1. 校验线程归属与大小上限，通过 `run_file_io` 线程池先写入隐藏暂存文件 **`.upload-*.part`**（列表查询、Agent 上下文、沙箱 `ls` 全部自动隐藏 `.part` 文件，防止半截文件被模型误读），重名自动追加 `_1`、`_2`。
  2. 校验通过后执行原子 **`os.replace()`** 正式发布。
  3. 对 PDF/Word/PPT/Excel 自动调用 `markitdown` 生成 Markdown 伴生文件存放在 `upload-companions/`；`UploadsMiddleware` 用线性后缀扫描提取大纲（特意不用复杂正则防 **ReDoS** 攻击），截断标题 200 字、预览 2000 字注入 `<current_uploads>` 让模型秒懂文件结构。
- **成果交付与变更追踪**：模型必须把最终文件放进 `/mnt/user-data/outputs/` 并调 `present_files` 登记到 `ThreadState.artifacts`；`workspace_changes` 对比 Run 前后目录快照统计变更，若模型在工作区生成了文件却忘了交付，`RecursionBudgetMiddleware` 会在最后交付窗口逼它调用 `present_files`。

#### 功能 7：6 套 Sandbox Provider 与命令/写入护栏
- **6 套可插拔实现**（[`deerflow/sandbox/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/sandbox/) + `community/`）：
  1. `LocalSandboxProvider`（默认开发用，**显式默认 `allow_host_bash: false`**，不具容器隔离且禁跑宿主机 Shell）；
  2. `AioSandboxProvider`（AIO 本地容器 / Provisioner 池）；
  3. `OpenSandboxProvider`（及 V4 生产专用的 `deerflow-extension-shared-opensandbox` 共享容器池）；
  4. `E2BSandboxProvider`（云端微虚机）；
  5. `BoxLiteSandboxProvider`；
  6. `TenkiSandboxProvider`。
- **双道执行安全护栏**：
  - **`#16 SandboxAuditMiddleware`**：拦截高危 Shell 命令替换、管道拼接与 `eval` 注入。
  - **`#17 ReadBeforeWriteMiddleware`**：强制模型在 `write_file`/`str_replace` 修改已有文件前必须先调用 `read_file` 读过最新内容哈希，且对同一路径串行化写入——彻底解决模型“盲改文件把原代码覆盖清空”和并发覆写问题。

---

### 板块 C：自定义 Agent、项目文档架、回收站与长期记忆

#### 功能 8：自定义 Agent（Custom Agents）
- **初学者通俗理解**：就像给员工定制不同的“专属智能体岗位”（例如“技术文档写手”“周报助手”），配置专属模型、人设提示词（`SOUL.md`）、允许使用的 Skill 白名单、允许委派的子 Agent 和默认知识库范围。
- **核心架构细节**（[`routers/agents.py`](../../../autonomous-ai-work-platform/backend/app/gateway/routers/agents.py)）：
  - 支持 `file` 和 `db`（`agents` 表）双存储后端（属 `STARTUP_ONLY_FIELDS` 需重启切换）。
  - **并非独立微服务**：每次发起 Run 仍走统一的 `assemble_lead_agent()`，按 `assistant_id` 实时加载该 Agent 定义——因此**改完 Agent 配置下一次新 Run 立刻生效，无需重启**。删除 Agent 时同步取消其待刷盘的记忆提取队列。

#### 功能 9：项目空间（Projects）、项目文档架与 24h 软删回收站
- **与会话 `uploads/` 的区别**：`uploads/` 只属于某一条对话；**项目文档架（`project_documents`）属于该项目下所有对话共享的持久化参考资料库**。
- **核心能力**：支持直接上传、把某条对话里的成果一键**晋升（`/from-thread`）**到项目文档架、把文档附加到指定线程；装配该项目的会话时自动通过 `resolve_project_context()` 注入项目指令并挂上 `list_project_documents` / `read_project_document` 两个只读工具。
- **回收站机制（`/api/trash`）**：删除项目或文档先软删保留 `trash_retention_days`（默认 24 小时），支持一键恢复；清理采用“Gateway 启动时异步清扫一次 + 访问回收站接口时惰性触发对账”双机制，避免无谓常驻空轮询。

#### 功能 10：DeerMem v2 长期记忆、5 后端适配与防泄露铁律
- **初学者通俗理解**：Checkpoint 是“当前这一个聊天窗口里的短期记忆”，关掉窗口新开对话就没了；**长期记忆（Memory）**是跨会话记住“这位用户喜欢用表格汇报、惯用 Python 3.12、负责华东区业务”。
- **DeerMem v2 架构演进（重要亮点）**（[`deerflow/agents/memory/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/memory/)）：
  - **不再全塞单 JSON**：`users/{uid}/memory.json` 只存共享摘要与版本号；每条事实独立存为带 YAML Frontmatter 的分片 Markdown（`users/{uid}/agents/{agent}/facts/{sha256前2位}/{fact_id}.md`），原子替换 + 父目录 `fsync` 抗并发损毁。
  - **本地 SQLite WAL FTS5 检索引擎**：支持可选 `jieba` 中文分词，按 `BM25 × 时间衰减 + confidence × 0.2` 打分，外加无网络 MMR 多样性重排。（**多实例避坑**：Markdown 可放共享盘，但 **SQLite FTS5 WAL 索引严禁放跨主机 NFS 共享盘**以防锁损坏！）
  - **5 后端可插拔**：默认 `deermem`（零外部依赖），同时支持 `mem0`、`openviking`、`honcho`、`noop`。
  - **两种写入模式**：`middleware` 模式在 `after_agent` 将消息投入防抖队列 `MemoryUpdateQueue`，后台线程池以 `call_purpose="background"` 抽取符合 `(user, durable, descriptive)` 门禁的事实；`tool` 模式向模型开放 `memory_search/get/add/update/delete` 5 个工具。停机时执行 `shutdown_flush()` 确保队列不丢。
- **企业级防泄露底线（`MemoryWritePolicyMiddleware`）**：只要某次 Run 命中了 **Data Agent 数据分析、WeKnora 知识中心或智能组织**，其准入策略返回 `memory_write_allowed=False` → 工具层屏蔽记忆写工具 + 本轮全部消息 ID 记入服务端受保护字段 `memory_protected_message_ids`（前端不可擦除）→ 后续哪怕切回普通对话或触发压缩，这些受保护消息及其派生摘要**永远不会被抽进长期记忆**！

---

### 板块 D：原生多智能体与后台执行底座

#### 功能 11：普通子智能体委派（`task` 工具）
- **初学者通俗理解**：当任务特别复杂（如“同时调研三家竞品并写对比报告”）且用户开了 `collaborative` 模式，主 Agent 可以调 `task` 工具把子任务派给内置的 `general-purpose`、`bash` 或受管子 Agent（`managed_subagents` 表）并行去干。
- **4 个硬核工程设计**（[`deerflow/subagents/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/subagents/)）：
  1. **双 ID 刻意拆分**：模型生成的 `tool_call_id` 不可信（不同父 Run 可能重复），只用于回填 `ToolMessage` 和前端进度卡片；后台注册表、取消、超时回收一律用服务端全局唯一的 `execution_id`。
  2. **独立上下文 + 共享磁盘目录**：子 Agent 在持久隔离事件循环中跑独立消息历史（不污染主对话上下文），但继承父线程工作区目录以便直接读写产物。
  3. **权限只缩不扩**：通过 `RunPolicyBundle.for_subagent()` 向下继承并收窄父权限（例如明确禁止子 Agent 发起外部业务写操作），并受 `SubagentExecutionCapacity` 全局容量控制与 `SubagentLimitMiddleware` 限并发。
  4. **验收账本（`acceptance_checks`）**：在 `ThreadState.delegations` 记录 `receipt_verdict` 和 `acceptance_verdict`（最多 50 条且终态不可倒退），防止子 Agent 敷衍交差。

#### 功能 12：持久 SQL 批处理（`batch_task`）
- **解决什么痛点**：普通 `task` 存在进程内存，如果要批量分析 100 份合同，服务一重启就全没了。
- **底层实现**（[`app/subagent_batches/`](../../../autonomous-ai-work-platform/backend/app/subagent_batches/)）：开启 `subagent_batches.enabled` 后，主任务与每个子项分别持久化在 `subagent_batches` 和 `subagent_batch_items` 两张 SQL 表；`SubagentBatchService` 按并发配额和租约逐项推进、崩溃可恢复，最终汇总生成可下载的 JSONL 结果制品。

#### 功能 13：定时任务调度器（`ScheduledTaskService`）与主动通知 Outbox
- **核心设计**（[`app/scheduler/service.py`](../../../autonomous-ai-work-platform/backend/app/scheduler/service.py)）：
  - 支持 Cron 表达式（带 `POST /preview-cron` 预览）、一次性定时与手工 `/trigger`；可选通过 `scheduler.tool_enabled` 向对话开放 `schedule_task` / `stop_scheduled_task` 工具。
  - **忙碌绝不跳过，而是持久排队！** 数据库通过部分唯一索引 `uq_scheduled_task_run_active` 确保同任务同时只有一个活跃 `occurrence`（`queued -> launching -> running`），遇忙碌则落盘 `queued` 排队（受 `queue_timeout_seconds` 限期），同线程 FIFO 串行；多实例下用 PG 咨询锁保护全局并发上限。
  - **扩展点 `task_kind`**：默认走非交互 Agent Run（剔除 `ask_clarification`）；V3 固定业务日报扩展了 `task_kind="business_report"`，改走零幻觉确定性只读图。
  - **通知 Outbox（`NotificationDeliveryWorker`）**：任务跑完后在同一事务写入 `notification_deliveries` 表，由独立 Worker 抢认领令牌可靠推送（**源码实情：目前仅企业微信 `wecom.py` 实现了主动推送 `proactive_notifications`**）。

#### 功能 14：MCP 后台长任务（`McpTaskService`）与 10 类 IM 渠道 + GitHub Webhook
- **MCP 长任务**（[`app/mcp_tasks/service.py`](../../../autonomous-ai-work-platform/backend/app/mcp_tasks/service.py)）：遇到跑 10 分钟以上的远程 MCP 工具，Agent 只管提交拿到句柄立刻返回，把轮询彻底剥离出 LLM 循环，交给 `McpTaskService` 落库 `mcp_tasks` 按租约轮询并在完成后回推线程（`ThreadState.background_tasks` 仅保留最多 20 条有界投影）。
- **10 类 IM 渠道与 GitHub Webhook**（[`app/channels/`](../../../autonomous-ai-work-platform/backend/app/channels/)）：
  - 适配 **飞书、Slack、Telegram、Discord、钉钉、企业微信、微信 iLink、QQ、Buzz(Nostr)、GitHub Webhook** 共 10 类渠道。
  - 统一通过 `MessageBus` → `ChannelManager` → `langgraph-sdk` 携带 `X-DeerFlow-Internal-Auth` 复用 Gateway 主链（**绝不另写第二套 Agent 调用代码**）。
  - **出站防泄露白名单**：流式文本汇总只接受 `ai`/`AIMessageChunk`/`assistant` 类型消息，绝不把系统隐藏的 `<memory>` 或 `<durable_context_data>` 吐到企业微信/飞书群聊！用户通过 `/connect <code>` 完成单一活跃账号绑定转移。

---

### 板块 E：Extension API 0.3.1、双迁移链与共享基础设施

#### 功能 15：`deerflow-extension-api` v0.3.1 插件架构（V1.5–V4 的地基！）
- **先分清初学者最易混的三种“扩展”**：
  - **Skill** = 提示词手册（`extensions_config.json` API 可改）；
  - **MCP** = 外部协议工具服务（`extensions_config.json` API 可改）；
  - **Python Extension** = 直接在 Gateway 进程内 `import` 执行的 Python 代码包，**拥有进程级权限，所以严格只允许运维在只读 `config.yaml -> plugins:` 声明，改完必须重启 Gateway！**
- **21 个零依赖纯标准库契约模块**（[`packages/extension-api/`](../../../autonomous-ai-work-platform/backend/packages/extension-api/deerflow_extension_api/)）：
  - **路由贡献与防遮蔽**：扩展只能注册纯 `APIRouter`（禁止嵌套 `include_router` 合并 lifespan），挂载前宿主校验**禁止遮蔽任何宿主路径、禁止越权声明匿名/免 CSRF 路径**。
  - **生命周期（`ExtensionService` + `startup_hooks`）**：`startup_hooks` 在所有服务启动前强失败运行（AIWP `auto_migrate` 就挂在这里）；Service 按注册序启动、停机逆序各享 30s 排空预算。
  - **`RunAdmissionPolicy`（Fail-closed 强失败准入）**：提供 `prepare`/`committed`/`started`/`finished`/`delegate`/`thread_deleted`/`account_disabled`/`session_ended` 完整回调——AIWP 5 个核心业务域全部靠它在 Run 落库前冻结策略包 `RunPolicyBundle`。
  - **5 个中间件锚点（`Placement`）**：`TOOL_VISIBLE`、`MODEL_LOGICAL`（每次逻辑决策跑一次，不受重试重复触发）、`STANDARD`、`MODEL_PHYSICAL`（每次物理发给厂商前跑一次，适合瞬态证据注入且不写 Checkpoint）、`TOOL_RAW`。
  - **单向依赖看守**：[`test_harness_boundary.py`](../../../autonomous-ai-work-platform/backend/tests/test_harness_boundary.py) 用 AST 扫描确保 `deerflow.*` **绝不反向 `import app.*`**。
- **故障隔离典范**：[`app/aiwp/extension.py::install()`](../../../autonomous-ai-work-platform/backend/app/aiwp/extension.py#L7-L98) 先把 6 个业务子域配置逐个 `pop()` 独立校验，就算 `semantic` 或 `data_sources` 配错了一个字段，也只让该子模块返回 503，**绝不拖垮核心聊天和模型服务**。

#### 功能 16：双 Alembic 迁移链与 103 张 AIWP 表“零物理外键”铁律
- **三组表和平共处于同一 PostgreSQL**：
  1. 宿主链 `alembic_version`（**44 脚本 / 29 表**，启动时 `bootstrap_schema()` 加 PG 咨询锁 `0x0DEE_12F1_0BEE_3682` 自动升级）；
  2. AIWP 业务链 `aiwp_alembic_version`（**24 脚本 / 103 表 + 1 序列 + `pgvector` HNSW**，CLI 或 `auto_migrate: true` 加 PG 事务锁 `714150001` 升级）；
  3. LangGraph Checkpointer/Store 自有表（`.setup()` 建表）。
- **三大数据库设计铁律**：
  1. **`table_prefix: aiwp_` 防互相误删**：宿主 Alembic 排除 `aiwp_*`，AIWP `schema_filter.py` 只认 `aiwp_*`，双方执行 `--autogenerate` 永不误删对方或 LangGraph 的表。
  2. **103 张 AIWP 表全部禁用物理外键**：由单元测试强锁！改用业务 Repository 在短事务中按严格一致锁序（如 `source -> context -> scope`）维护逻辑完整性，并将一切网络 I/O 移出 SQL 事务外。
  3. **按域独立 `schema_ready(engine, feature)` 门禁**（[`app/aiwp/persistence/database.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/persistence/database.py#L232-L301)）：为 15 个功能域维护表/列/索引/序列检查与 TTL 缓存（就绪 5s / 未就绪 1s），某个模块缺迁移只让该模块 fail-closed 报 503，不影响全站。

#### 功能 17：配置优先级、热重载边界与共享基础设施
- **配置优先级**：显式 `config_path` > `AIWP_CONFIG_PATH`/`DEER_FLOW_CONFIG_PATH` > 根目录 `config.yaml` > 兼容路径，展开 `$ENV_VAR` 后合并 `extensions_config.json`。
- **热重载 vs 必须重启边界**（[`reload_boundary.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/config/reload_boundary.py)）：明确锁定 **21 项 `STARTUP_ONLY_FIELDS`**（`plugins`、`database`、`checkpointer`、`run_events`、`stream_bridge`、`sandbox`、`scheduler` 等基础设施项必须重启；特例 `scheduler.recursion_limit` 支持热读），而模型普通参数、提示词、`loop_detection`、`token_budget` 等支持新 Run 热生效。
- **防事件循环阻塞线程池**：磁盘 I/O 统一走 `run_file_io`（传 `ContextVar` 防死锁），Agent 装配走 `run_assembly`（8 线程 + 30s 饥饿告警），由 `make test-blocking-io` 的 Blockbuster 套件自动化看守。
- **防打爆就绪探针**：`GET /health/ready` 在 3 秒超时内并发探测 `database`、`checkpointer`、`stream_bridge`（三项门禁），并用 `_PROBE_GATES` 锁防高频探针打爆数据库连接池。

---

## 四、核心架构设计与技术权衡（Why not X?）

| 架构问题 | AIWP 方案 | 备选方案及放弃原因 |
| --- | --- | --- |
| **为什么 103 张 AIWP 表一律禁用数据库物理外键？** | 逻辑关联 + 业务短事务固定锁序 + 单测锁死禁 FK | ① 跨子域/跨双迁移链加物理 FK 极易在灰度升级和表拆分时锁表报错；② 高并发删除或更新父子表时隐式级联锁极易引发 PG 死锁；③ 符合大规模企业应用解耦惯例。 |
| **为什么 Python Extension 不能放在 API 可写的 `extensions_config.json`？** | 仅限运维只读 `config.yaml -> plugins:`，且必须重启加载 | 加载 Extension 本质是带 Gateway 进程权限执行任意 Python 代码；放入 API 可写配置等于直接开了一个 RCE 远程代码执行后门。 |
| **为什么定时任务遇到忙碌不直接跳过（Skip-on-overlap）？** | 持久化 `queued` 排队 + `queue_timeout_seconds` 超期治理 | 企业日报/巡检一旦恰好撞上临时对话就静默跳过，业务方会漏收关键报表；持久排队既保同线程串行不冲突，又不丢触发。 |
| **为什么普通子 Agent 要把 `tool_call_id` 和 `execution_id` 拆开？** | `tool_call_id` 仅做消息/UI 关联，`execution_id` 做后台生命周期唯一键 | 不同父 Run 或不同模型可能生成碰撞的 `tool_call_id`（如 `call_1`），若直接当后台任务注册表主键会导致跨 Run 误取消或串结果。 |
| **为什么 DeerMem 把单 `memory.json` 改成分片 Markdown + 本地 FTS5？** | 单事实单文件原子替换 + 本地 SQLite FTS5 全文检索 | 单大 JSON 在并发写入时易丢更新且无法增量检索；分片 Markdown 可人类直读审计，本地 FTS5 零外部向量库依赖即可实现毫秒级中文检索 + MMR 去重。 |

---

## 五、关键数据表 / 接口 / 源码速记卡

- **核心宿主表**：`agents`、`projects`、`project_documents`、`managed_subagents`、`subagent_batches`/`subagent_batch_items`、`scheduled_tasks`/`scheduled_task_runs`/`scheduled_task_events`、`notification_deliveries`、`mcp_tasks`、`channel_connections`/`credentials`/`oauth_states`/`conversations`、`webhook_deliveries`。
- **核心路由**：`/api/skills`、`/api/mcp`、`/api/mcp/personal/config`、`/api/threads/{tid}/{uploads,artifacts,files,mcp-tasks,subagent-batches}`、`/api/agents`、`/api/projects`、`/api/trash`、`/api/memory`、`/api/scheduled-tasks`、`/api/channels`、`/api/plugins`。
- **核心源码锚点**：
  - 工具与延迟搜索：[`deerflow/tools/tools.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/tools/tools.py)、[`tool_search.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/tools/builtins/tool_search.py)
  - 虚拟路径与上传：[`deerflow/config/paths.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/config/paths.py)、[`routers/uploads.py`](../../../autonomous-ai-work-platform/backend/app/gateway/routers/uploads.py)
  - 记忆与防泄露：[`deerflow/agents/memory/`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/memory/)、[`memory_write_policy.py`](../../../autonomous-ai-work-platform/backend/packages/harness/deerflow/agents/middlewares/memory_write_policy.py)
  - 扩展契约与边界：[`packages/extension-api/`](../../../autonomous-ai-work-platform/backend/packages/extension-api/deerflow_extension_api/)、[`app/aiwp/extension.py`](../../../autonomous-ai-work-platform/backend/app/aiwp/extension.py)、[`test_harness_boundary.py`](../../../autonomous-ai-work-platform/backend/tests/test_harness_boundary.py)

---

## 六、面试官高频连环追问（3 轮递进实战 Q&A）

### Q1：你们接入了这么多 MCP 和企业工具，上下文怎么扛得住？模型选错工具怎么办？
- **第 1 轮（主回答）**：采用 `tool_search` 延迟发现机制——未加载的 MCP/业务工具不传完整 JSON Schema，只在提示词里放极简名称目录；模型按需搜出后把工具名提升到 `ThreadState.promoted`，`#33 DeferredToolFilterMiddleware` 再动态注入其 Schema；同时对高频工具用 `#32 McpRoutingMiddleware` 按关键词预提升，省掉一轮搜索延迟。
- **第 2 轮（深挖：如果底层工具删了或版本变了，`ThreadState.promoted` 里存着旧名字怎么办？）**：`promoted` 存的是 `{catalog_hash, names}` 结构，`merge_promoted` Reducer 在检测到目录哈希变更时会自动清空旧提升集合，防止调用失效工具；且 `DeferredToolFilterMiddleware` 也会在 `wrap_tool_call` 拦截任何未提升或已失效的直接调用。
- **第 3 轮（极限追问：如果同时激活了一个带 `allowed-tools` 的 Skill，它和 `tool_search` 谁优先级高？）**：`SkillToolPolicyMiddleware`（#24）优先级更高且只能收窄不能提权——`DeferredToolPromotionAuditMiddleware`（#23）刻意排在它外侧，只审计通过 Skill 策略放行的提升结果，即便模型搜索出了不在 Skill 白名单里的工具也会被执行前拦下。

### Q2：你们怎么做企业级插件扩展，才能既满足 10 大业务模块深度接入，又不把底座改得面目全非？
- **第 1 轮（主回答）**：靠“单向依赖 + 纯标准库契约 `deerflow-extension-api (0.3.1)` + 双 Alembic 迁移链”。底座 `deerflow.*` 绝对禁止 `import app.*`（由 AST 单测强看守），AIWP 全部 10 大业务域通过单一入口 `app.aiwp.extension:install` 注册 18 个纯 `APIRouter`、9 个 Service、5 个 `RunAdmissionPolicy` 和带 `Placement` 锚点的中间件。
- **第 2 轮（深挖：怎么防止某个业务扩展配错或者表没迁移拖垮整个平台，或者抢占宿主路由？）**：三道隔离：① 配置解析阶段 `install()` 把各子域独立 `pop()` 校验，单个子域配错只标 `config_error=True` 返回 503；② 路由挂载阶段 `include_contributed_routers()` 原子拒绝任何企图遮蔽宿主路径、注册匿名/免 CSRF 路径或自带 lifespan 的扩展路由；③ 数据库层用 `table_prefix: aiwp_` 隔离双迁移链，并按 15 个功能域用 `schema_ready()` 独立门控。
- **第 3 轮（极限追问：扩展要在一次 Run 执行前做权限检查、并在每次发给 LLM 时临时加一段业务背景但不能污染对话历史，用你们的契约怎么做？）**：分两步——先实现 `RunAdmissionPolicy.prepare()` 在 `RunManager.create_or_reject()` 锁内把权限和范围冻结成不可序列化的 `RunPolicyBundle`；再在 `Placement.MODEL_PHYSICAL` 锚点注册中间件，在 `awrap_model_call` 瞬态拼装物理请求消息（不写回 Checkpoint，并经 `restore_journal_tool_message` 剥离日志）。

### Q3：你们的长期记忆怎么防止把数据分析查出来的公司敏感营收数据给记下来，下次闲聊泄出去？
- **主回答**：这靠的是**全链路服务器受保护标记（`MemoryWritePolicyMiddleware`）**而非单纯靠 Prompt 嘱咐大模型“别记”。凡是 Data Agent、WeKnora 知识中心或智能组织 Run，其 `RunAdmissionPolicy` 一律返回 `memory_write_allowed=False` → ① 隐藏并禁用记忆写工具；② 把本轮所有消息 ID 登记到客户端不可篡改的 `state["memory_protected_message_ids"]`；③ 后续即使切回普通聊天或触发上下文压缩刷盘，`eligible_memory_messages()` 会把受保护消息及其派生摘要全部剥离，彻底切断泄露通道。

### Q4：AI 在沙箱里读写文件、执行代码，你们怎么防它偷看宿主机文件或改坏用户原文件？
- **主回答**：四层防线——① 模型只见 `/mnt/user-data/{uploads,workspace,outputs}` 虚拟路径，宿主机映射用 `O_NOFOLLOW` 严禁软链接穿越，下载接口屏蔽 `.private/`；② 生产环境用容器级 Sandbox（AIO / OpenSandbox / Shared OpenSandbox），本地开发默认 `allow_host_bash: false`；③ `#16 SandboxAuditMiddleware` 拦截高危 Shell 命令注入；④ `#17 ReadBeforeWriteMiddleware` 强制写前必须读过最新文件哈希并同路径串行化，防盲写覆毁。

### Q5：为什么你们定时任务和 IM 渠道都要绕一圈调用 Gateway，而不是直接 `import` LangGraph 函数在后台跑？
- **主回答**：为了**复用单一权威的执行与安全防线**！如果各自直接裸调图，很容易漏掉账号禁用复核（`require_account`）、`RunManager` 同线程防并发、AIWP `RunAdmissionPolicy` 冻结、模型 429 冷却、Token 计量与 `StreamBridge` 事件流。统一走 Gateway 内部准入（带 `X-DeerFlow-Internal-Auth`），既保证全渠道安全基线一致，又避免维护两套执行代码。
