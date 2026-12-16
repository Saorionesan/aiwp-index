# AIWP 后端技术架构与源码阅读指南

> **文档定位**：本指南面向具备 **Java Web / Spring Boot** 开发背景、初次接触 Python、FastAPI、LangChain、LangGraph、Agent 以及 DeerFlow / AIWP 的后端工程师。**只读本主文档即可完整理解 AIWP 后端如何启动、如何处理对话与企业业务；需要深挖单个子系统或打断点跟读时，点击对应分册与源码链接即可直达。**
>
> | 审计元信息 | 核实值 |
> | --- | --- |
> | **核对日期** | `2026-12-15` |
> | **源码分支 / 提交号** | `v4_newDataAgent` @ `fdd5d5565f6193e719117c1693fbcc9a65421f2f` |
> | **工作区基线** | 零业务代码改动（仅本次新增文档目录 `docs/architecture/aiwp-backend/`） |
> | **审计边界声明** | 全套文档为**静态源码与配置/测试审查结论**；未启动服务、未连接生产数据库、未调用外部付费 LLM 或业务系统，亦未执行完整测试套件（详见 [附录六：核对记录](./appendices/06-verification-log.md)） |
> | **历史参考基线** | 保留原稿 [`../BACKEND_ARCHITECTURE.md`](../BACKEND_ARCHITECTURE.md)（`2026-10-13`, `5aade9a`），逐章演进差异见 [附录二](./appendices/02-diff-with-legacy-doc.md) |

---

## 导航总目录、学习路线与任务查找索引

### A. 全套 24 份文档总目录

- **主文档（本文）**：全局架构、核心概念、启动流程、流式聊天主链、Harness 内核、AIWP 业务版图、完整工单读写案例与上手排查。
- **核心底座专题（`core/`）**
  - [core/01 — Harness 内核：Lead Agent 装配、模型-工具循环与 47 槽位 Middleware](./core/01-harness-agent-assembly-and-loop.md)
  - [core/02 — Runtime 引擎：RunManager、并发租约、StreamBridge 与 Checkpoint](./core/02-runtime-execution-and-streaming.md)
  - [core/03 — Gateway 网关：FastAPI 生命周期、5 层 HTTP Middleware 与流式入口](./core/03-gateway-lifecycle-and-http-pipeline.md)
  - [core/04 — Extension 契约 0.3.1、双 Alembic 迁移链与共享基础设施](./core/04-extension-system-and-shared-infra.md)
- **业务模块专章（`modules/`）**
  - [modules/01 — 用户、认证、账号生命周期、PAT 白名单与双层授权](./modules/01-auth-users-and-isolation.md)
  - [modules/02 — 模型供应商中心、BYOK/共享叠加与运行时限流路由](./modules/02-model-providers-and-runtime.md)
  - [modules/03 — 自定义 Agent、项目文档架、回收站、线程与长期记忆](./modules/03-agents-projects-threads-and-memory.md)
  - [modules/04 — V3/V4 业务系统中心（REST/OpenAPI/MCP/Connector、写确认与对账）](./modules/04-business-system-center.md)
  - [modules/05 — 知识中心（WeKnora v2）与传统 RAGFlow / LightRAG](./modules/05-knowledge-center-and-rag.md)
  - [modules/06 — 数据源管理（D1）与 Data Agent（D2/D3/V2 + 业务上下文 DBC）](./modules/06-data-sources-and-data-agent.md)
  - [modules/07 — 语义引擎（冷启动编译、画像、pgvector 混合检索与纠偏闭环）](./modules/07-semantic-engine.md)
  - [modules/08 — 文件上传、工作区、成果下载、Sandbox 与 Browser Use V4 治理](./modules/08-files-workspace-sandbox-and-browser.md)
  - [modules/09 — 子智能体、批处理、定时任务、MCP 长任务、10 类 IM 渠道与 V4 智能组织](./modules/09-subagents-org-and-background-runtimes.md)
  - [modules/10 — Trace 追踪、日志审计、运维启动、排障与二次开发指南](./modules/10-observability-ops-and-troubleshooting.md)
- **端到端跨模块实战与断点教程（`walkthroughs/`）**
  - [walkthroughs/01 — 普通流式聊天全链路与 IDE 断点跟读教程](./walkthroughs/01-chat-and-breakpoint-debugging.md)
  - [walkthroughs/02 — 业务工单查询、确认转单（含 `outcome_unknown`）与每周一定时汇总](./walkthroughs/02-business-read-write-and-schedule.md)
  - [walkthroughs/03 — 数据分析（上传销售表 vs 数据库查询）与“业务数据 + 制度检索”混合决策](./walkthroughs/03-data-analysis-and-hybrid-policy.md)
- **参考附录与核对清单（`appendices/`）**
  - [附录一：全仓库后端源码覆盖清单](./appendices/01-coverage-matrix.md)
  - [附录二：与历史架构文档（2026-10-13）逐章差异与规划重核](./appendices/02-diff-with-legacy-doc.md)
  - [附录三：核心术语表与 Java / Spring Boot 概念对照](./appendices/03-glossary-and-java-mapping.md)
  - [附录四：HTTP 接口、Agent 工具与后台入口全景索引](./appendices/04-api-and-entry-index.md)
  - [附录五：数据库表、迁移链与非 SQL 状态存储全景索引](./appendices/05-data-and-state-index.md)
  - [附录六：静态审查核对记录与未验证边界](./appendices/06-verification-log.md)

### B. 三条按时长设计的学习路线

1. **路线一（30 分钟建立系统全貌）**：通读本文第 1、2、3、7 章 + [附录三（Java 对照表）](./appendices/03-glossary-and-java-mapping.md)。读完能在白板上画出 Nginx / Gateway / Embedded Runtime / PG / Redis / AIWP 扩展的清晰边界。
2. **路线二（半天打通一条真实请求并学会打断点）**：读本文第 4、5、6 章 → 跟着 [walkthroughs/01（IDE 断点教程）](./walkthroughs/01-chat-and-breakpoint-debugging.md) 在 `stream_run`、`start_run`、`create_or_reject`、`run_agent`、`assemble_lead_agent` 跑通一遍调用链 → 再读本文第 8 章理解业务写保护。
3. **路线三（独立承接开发与运维排障）**：按需求查下方任务索引进入对应 `modules/*` 专章 → 重点核对 [core/04（Extension 契约与双迁移链）](./core/04-extension-system-and-shared-infra.md) 和 [modules/10（二次开发与排障）](./modules/10-observability-ops-and-troubleshooting.md) → 动笔写代码前查阅 [附录四](./appendices/04-api-and-entry-index.md) 与 [附录五](./appendices/05-data-and-state-index.md)。

### C. 按开发任务查找索引

| 你手头的具体任务 | 第一入口文档 | 必查源码 / 约束 |
| --- | --- | --- |
| 新增一个只读业务查询 API 或 Agent 工具 | 本文 §9.4 + [modules/10](./modules/10-observability-ops-and-troubleshooting.md) | 遵守“扩展优先”，核对 [core/04](./core/04-extension-system-and-shared-infra.md) 与 `test_harness_boundary.py` |
| 排查“能看到工具却执行不了”或“回复了但业务没变” | 本文 §9.3 + [core/01](./core/01-harness-agent-assembly-and-loop.md) + [modules/04](./modules/04-business-system-center.md) | 查 Layer-2 执行拦截器与 `aiwp_business_operations` |
| 修改认证、角色、PAT 白名单或跨用户隔离 | [modules/01](./modules/01-auth-users-and-isolation.md) | `auth_middleware.py`、`auth/pat.py`、`X-Expected-User-Id` |
| 接入新模型供应商、排查 429 冷却或图片输入 | [modules/02](./modules/02-model-providers-and-runtime.md) | `app/aiwp/providers.py`、`request_admission.py`、`image_input.py` |
| 排查 SQL 拦截、Excel 导出乱码或语义引擎召回不准 | [modules/06](./modules/06-data-sources-and-data-agent.md) + [modules/07](./modules/07-semantic-engine.md) | `sql_policy.v1.json`、`integerai_tabular`、`semantic/retrieval.py` |
| 排查 SSE 断连、Run 卡死、Checkpoint 体积暴涨 | 本文 §5 + [core/02](./core/02-runtime-execution-and-streaming.md) | `StreamBridge`、`RunManager`、`delta` 通道模式 |
| 排查定时任务、IM 推送、子 Agent 或智能组织编排 | [modules/09](./modules/09-subagents-org-and-background-runtimes.md) | `app/scheduler/`、`app/channels/`、`app/aiwp/organization/` |
| 新增数据库表或 Alembic 迁移 | [core/04](./core/04-extension-system-and-shared-infra.md) + [附录五](./appendices/05-data-and-state-index.md) | 宿主走 `alembic_version`；AIWP 走 `aiwp_alembic_version` 且**严禁物理外键** |

---

## 第 1 章：一页全局概览与第一个请求预热

### 1.1 今天的 AIWP 后端到底是什么？

AIWP（产品品牌 **IntegerAI**）是一套面向**单企业私有化部署、多用户隔离**的企业级业务 AI 平台。它的后端不是一堆零散微服务，而是清晰的 **“单底座 + 单入口企业扩展套件”** 结构：

1. **通用智能体底座（DeerFlow Core）**：由 `deerflow-harness`（`deerflow.*`）和 FastAPI 网关外壳（`app.gateway.*`、`app.scheduler.*`、`app.channels.*` 等）组成，负责用户认证、会话管理、嵌入式 LangGraph 运行时、41 个 Agent Middleware、文件/沙箱执行、MCP/Skill、子智能体、定时任务、10 类 IM 渠道接入以及 29 张宿主业务/运行表（44 个迁移脚本）。
2. **企业级业务套件（`app.aiwp.extension:install`）**：AIWP 全部企业能力并非硬编码在底座核心循环里，而是通过受控的扩展契约 `deerflow-extension-api`（`0.3.1`），由运维在 `config.yaml -> plugins:` 挂载一个受信任的内置 Python 扩展，一次性接入 **10 大业务子域**（模型供应商中心、对话指标、MCP 交互式 OAuth、数据源管理、Data Agent + 业务上下文、语义引擎、业务系统中心、知识中心 WeKnora v2、浏览器治理、智能组织），自带独立 PostgreSQL 迁移链（`aiwp_alembic_version`，24 个修订，**103 张零物理外键表**）。
3. **可选独立扩展**：如全栈协作插件 `deerflow-extension-agent-teams` 和生产共享容器池扩展 `deerflow-extension-shared-opensandbox`，同样遵循 `config.yaml -> plugins:` 显式装配。

### 1.2 先用 6 步感受一次真实请求

假设员工 `usr_alice_01` 在浏览器打开 `http://localhost:2026`，在一个已打开的会话中发送：**“帮我查一下我负责的未关闭工单。”**

1. **统一入口转发**：前端把请求发到 Nginx（`2026` 端口）的 `POST /api/langgraph/threads/thr_demo_01/runs/stream`，Nginx 将路径重写为 `/api/threads/thr_demo_01/runs/stream` 并关闭缓冲，反代给唯一的 Python 进程 Gateway（`8001` 端口）。
2. **HTTP 管道核身**：请求依次穿过 5 层 ASGI HTTP Middleware（注入 `X-Trace-Id`、校验 CSRF、`AuthMiddleware` 从会话 Cookie 解析出 `request.state.user = usr_alice_01`）。
3. **Run 准入与冻结**：`thread_runs.py::stream_run` 调用 `services.py::start_run()`，校验线程归属后依次调用 5 个已注册的 AIWP `RunAdmissionPolicy`，把该用户此刻有权访问的业务工具集合、知识库集合、数据源策略冻结为内存对象 `RunPolicyBundle`，解析出本轮使用的模型，并在 `RunManager.create_or_reject()` 中原子落库 `runs` 记录。
4. **后台派发零缝隙**：落库后的同一行代码（零 `await` 缝隙）调用 `asyncio.create_task()` 启动后台协程跑 LangGraph 执行图；而当前 HTTP 请求协程立刻返回 `StreamingResponse`，挂载 `sse_consumer()` 订阅 `StreamBridge` 开始实时吐流。
5. **Agent 思考与受控调工具**：后台协程装配 Lead Agent（47 槽位中间件 + 扩展中间件），调用模型；模型先调 `tool_search` 按需发现工单查询工具，再发起工具调用；业务中心中间件 `awrap_tool_call` 执行前实时复核用户授权与凭证、调用外部工单系统、把清洗后的 JSON 结果写回 `ToolMessage`；模型据此整理自然语言回答。
6. **落盘与收尾**：每步状态落入 Checkpointer，结构化事件写入 `RunEventStore`，Token 用量写入 `runs`，最后向 `StreamBridge` 发出终态事件；前端收到 `end` 帧结束本次展示。

---

## 第 2 章：系统全景图（部署边界、源码依赖与运行时序）

> **初学者最容易混淆的一点**：看到 `backend/` 下有几十个子目录，千万不要以为启动了十几个微服务！**默认拓扑中，整个后端核心只有一个 Python 进程（Gateway + Embedded Runtime）。**

### 2.1 部署与进程边界图

```mermaid
flowchart LR
    Browser["浏览器 / IM 平台 / Webhook"] -->|HTTP / SSE / WS| Nginx["Nginx 反向代理 :2026<br/>(统一对外入口, 默认绑定 127.0.0.1)"]
    Nginx -->|/ 页面静态与 SSR| Frontend["Next.js Frontend :3000<br/>(Node.js 独立进程)"]
    Nginx -->|/api/* 与 /api/langgraph/* 重写| Gateway["Gateway + Embedded Runtime :8001<br/>(唯一核心 Python 进程, 单 Worker)<br/>含 FastAPI / LangGraph / 宿主后台服务 / AIWP 9 个 Service"]

    subgraph CoreData["核心持久层 (生产推荐 PostgreSQL + Redis)"]
        PG["PostgreSQL (+ pgvector)<br/>宿主 29 表 + AIWP 103 表 + Checkpointer"]
        Redis["Redis (可选 / 多实例必选)<br/>StreamBridge + 限流冷却 + 策略广播"]
        FS["本地 / 共享文件系统<br/>DEER_FLOW_HOME + 线程目录 + DeerMem"]
    end

    Gateway --> PG
    Gateway -.-> Redis
    Gateway --> FS

    subgraph OptionalExt["按需启用的外部服务与隔离进程"]
        LLM["第三方 / 企业 LLM 与 Embedding / Rerank API"]
        WeKnora["WeKnora v0.9.0 (知识中心启用时)"]
        BizSys["外部企业业务系统 (REST / Remote MCP / 业务数据库)"]
        OpenSB["OpenSandbox Server / Provisioner :8002 (可选)"]
        ConnWorker["connector_worker 容器 (Custom Connector 启用时)"]
        ExpWorker["exports_worker 临时子进程 (Excel/CSV 导出时按需拉起)"]
    end

    Gateway -->|HTTPS 出站| LLM
    Gateway -.-> WeKnora
    Gateway -.-> BizSys
    Gateway -.-> OpenSB
    Gateway -.-> ConnWorker
    Gateway -.-> ExpWorker
```

**图示说明与边界解析**：
- **实线箭头**代表默认核心通信路径；**虚线箭头**代表仅在对应配置开关开启时才参与的外部依赖或子进程。
- **代理重写**：前端源码 [`frontend/src/core/config/index.ts`](../../../frontend/src/core/config/index.ts) 把 LangGraph 兼容接口发往 `/api/langgraph/*`，[`docker/nginx/nginx.conf`](../../../docker/nginx/nginx.conf) 剥离 `/langgraph` 前缀重写为 `/api/*` 发给 Gateway `8001`，同时显式对 SSE、字体和媒体关闭 gzip 压缩以免流被缓冲。
- **本地开发 vs 生产部署**：本地 `make dev` 启动 Nginx(`2026`) + Frontend(`3000`) + Gateway(`8001`) 三个本地进程（默认 SQLite + 内存 StreamBridge）；V4 生产部署（[`docs/deployment/docker-compose.yml`](../../../docs/deployment/docker-compose.yml)）采用宿主机网络、单 Worker Gateway 容器，数据库/Redis/Nginx/OpenSandbox 独立部署，详见 [modules/10](./modules/10-observability-ops-and-troubleshooting.md)。
- **省略项**：图中未画出 `backend/langgraph.json` 对应的可选 LangGraph Studio 独立调试进程（非默认路径）。

### 2.2 源码包依赖图（Monorepo 分层边界）

```mermaid
flowchart TD
    subgraph Workspace["backend/ uv Workspace"]
        ExtAPI["deerflow-extension-api (0.3.1)<br/>导入名: deerflow_extension_api.*<br/>21 个纯标准库契约模块, 零业务依赖"]
        Tabular["integerai-tabular (0.1.0)<br/>导入名: integerai_tabular<br/>CSV/XLSX 公式注入防护与精度守卫"]
        Harness["deerflow-harness (2.1.0)<br/>导入名: deerflow.*<br/>Agent 装配 / 41 中间件 / Runtime / 持久层 / 沙箱 / 记忆"]
        App["Integer-AI 应用层 (2.0.0)<br/>导入名: app.*<br/>Gateway / Scheduler / Channels / McpTasks / Batches"]
        AIWP["AIWP 内置受信任扩展<br/>导入名: app.aiwp.*<br/>10 大企业业务子域 + 独立迁移链"]
    end

    subgraph ExternalExts["独立可选扩展包 (config.yaml -> plugins 显式装入)"]
        Teams["deerflow-extension-agent-teams<br/>(backend/extensions/sources/)"]
        SharedSB["deerflow-extension-shared-opensandbox<br/>(examples/)"]
    end

    Harness -->|单向依赖| ExtAPI
    App -->|依赖底座与契约| Harness
    App --> ExtAPI
    AIWP -->|通过公开契约注册| ExtAPI
    AIWP -->|仅使用导出工具与受控服务接口| Tabular
    AIWP -.->|同属 app 包, 运行时由 Gateway 加载| App
    Teams -->|仅依赖公开契约| ExtAPI
    SharedSB -->|仅依赖公开契约| ExtAPI
```

**图示说明与架构铁律**：
- **核心边界由测试强制看守**：[`backend/tests/test_harness_boundary.py`](../../../backend/tests/test_harness_boundary.py) 静态扫描整个 `deerflow/` 目录，**绝对禁止 `deerflow.*` 反向 `import app.*`**。这样底座不感知任何 AIWP 具体业务，所有业务能力（模型中心、业务系统、知识中心、Data Agent 等）都在启动时通过 `deerflow-extension-api` 反向注入回调钩子给底座调用。
- **区分四种完全不同的概念**：
  1. **Python 包**（`deerflow`、`app`、`deerflow_extension_api`）：代码组织与导入边界，编译/安装后运行在同一个 Python 解释器里。
  2. **操作系统进程**：Gateway 主进程、Nginx、Next.js、`exports_worker` 临时导出子进程、`connector_worker` 独立容器——彼此拥有独立内存空间。
  3. **协程任务（`asyncio.Task`）**：Gateway 进程内由单线程事件循环并发调度的轻量任务（如每条 Run 的后台执行任务、`ScheduledTaskService` 心跳循环、9 个 AIWP Service 的后台 Worker），共享同一进程内存。
  4. **外部独立服务**：PostgreSQL、Redis、WeKnora、OpenSandbox Server、第三方 LLM 与企业业务系统，通过网络协议通信。

### 2.3 一次流式聊天请求的运行时序图

```mermaid
sequenceDiagram
    autonumber
    actor User as 浏览器前端
    participant GW as Gateway HTTP 协程<br/>(thread_runs / services)
    participant RM as RunManager & DB<br/>(runs / threads_meta)
    participant BG as 后台 Worker 协程<br/>(asyncio.create_task)
    participant Graph as LangGraph Lead Agent<br/>(47 槽位中间件 + LLM/Tools)
    participant Bridge as StreamBridge<br/>(Memory 或 Redis Stream)

    User->>GW: POST /api/threads/{tid}/runs/stream (含 Idempotency-Key)
    GW->>GW: 5 层 HTTP Middleware 核身 + 清洗不可信字段 + prepare_run_policies() 冻结 AIWP 策略
    GW->>RM: create_or_reject(thread_id, ...)<br/>检查并发冲突 / 幂等复用 / 写入 runs(pending)
    RM-->>GW: 返回 RunRecord (内存+DB)
    GW->>BG: 零 await 缝隙: record.task = asyncio.create_task(worker)
    GW-->>User: 立即返回 StreamingResponse (text/event-stream)

    par HTTP 协程持续推流
        loop sse_consumer 阻塞等待事件
            Bridge-->>GW: 读取带单调 seq 的事件帧
            GW-->>User: 写出 SSE (id / event / data)
        end
    and 后台协程独立推进执行
        BG->>RM: 置 status=running + 启动租约心跳
        BG->>Graph: assemble_lead_agent() → astream()
        loop 多轮思考与工具调用
            Graph-->>BG: 产出 messages-tuple / updates / custom
            BG->>Bridge: publish() 推给实时流
            BG->>RM: 写入 RunEventStore & Checkpoint 快照
        end
        BG->>RM: 落终态 (success/interrupted/error/cancelled) + 记用量
        BG->>Bridge: publish(终态哨兵) 通知所有消费者收尾
    end
```

**图示说明与关键分支**：
- **核心解耦**：HTTP 请求协程（左侧 `par`）和真正跑模型的后台协程（右侧 `par`）通过 `StreamBridge` 解耦。因此哪怕用户突然合上电脑断网，只要请求参数 `on_disconnect="continue"`（默认前端行为），后台协程依然完整跑完并落盘 Checkpoint；用户回来后带 `Last-Event-ID` 调 `GET /api/threads/{tid}/runs/{rid}/join` 即可无损续接。
- **省略项**：图中省略了 `Idempotency-Key` 命中复用分支（直接跳过 `create_task` 并复用原 `RunRecord`）以及保护性中断恢复（`command.resume`）细节，详见第 5 章与 [core/02](./core/02-runtime-execution-and-streaming.md)。

---

## 第 3 章：核心领域实体与 Java 开发者必备速通

### 3.1 用一个贯穿全书的例子串起 10 大核心实体

假设用户 **Alice**（`usr_alice_01`）创建了一个项目 **运维提效**（`prj_ops_01`），采用默认的 Lead Agent（或自定义 Agent `agt_ops_01`），开启会话 `thr_demo_01`，发出消息触发了执行 `run_demo_01`，模型调用工单工具并生成一份分析报告附件。这 10 个核心实体在源码中的准确身份如下：

| 实体 | 贯穿示例 ID | 生成位置 | 有效期 / 生命周期 | 存储位置 | 读写权限 | 关系基数 |
| --- | --- | --- | --- | --- | --- | --- |
| **User** | `usr_alice_01` | [`auth/user_provisioning.py`](../../../backend/app/gateway/auth/user_provisioning.py) / [`user_management.py`](../../../backend/app/gateway/auth/user_management.py) | 账号存在期（支持禁用与 `token_version` 强制失效） | 宿主表 `users` | 管理员管理；本人读/改密码 | 1 User → N Projects / Threads / PATs |
| **Project** | `prj_ops_01` | [`routers/projects.py`](../../../backend/app/gateway/routers/projects.py) | 软删进回收站保留 24h 后硬清理 | `projects` + `project_documents` | 仅归属 `user_id` 读写 | 1 Project → N Threads / N Documents |
| **Agent 定义** | `agt_ops_01`（或内置 `lead_agent`） | [`routers/agents.py`](../../../backend/app/gateway/routers/agents.py) | 持久化至删除 | `agents` 表或本地目录 | 归属用户或共享只读 | 1 Agent 定义 → N Threads 复用 |
| **Thread** | `thr_demo_01` | [`routers/threads.py`](../../../backend/app/gateway/routers/threads.py) | 持久保存直至用户删除 | 元数据在 `threads_meta`；消息状态在 Checkpointer | 仅 `threads_meta.user_id` 可访问（组织受控线程由 `managed_thread_guard` 隔离） | 1 Thread → N Runs（但同一时刻至多 1 个活跃 Run） |
| **Run** | `run_demo_01` | [`RunManager.create_or_reject()`](../../../backend/packages/harness/deerflow/runtime/runs/manager.py) | 创建至终态后保留历史记录 | 宿主表 `runs` + 内存活跃索引 | 归属用户只读/取消；Worker 写状态与租约 | 1 Run → N 轮模型调用 / N Tool Calls / N Run Events |
| **State & Reducer** | `ThreadState` 字典 | [`deerflow/agents/thread_state.py`](../../../backend/packages/harness/deerflow/agents/thread_state.py#L374-L394) | 单步图计算内存中流转，每步快照落库 | Checkpointer（`full` 或 `delta` 通道） | Agent 节点与 Middleware 读写 | 1 Thread 最新态 = 历次 Reducer 归约结果 |
| **Checkpoint** | `checkpoint_id` (UUID) | LangGraph Checkpointer 每 Superstep 自动写入 | 随 Thread 持久保存 | `checkpoints` / `checkpoint_blobs` / `checkpoint_writes` | 运行时自动读写；前端经 `/state`、`/history` 只读 | 1 Run → 多个按步递增的 Checkpoint |
| **Tool Call** | `call_9f2a...` | 模型输出 `AIMessage.tool_calls` 时生成 | 存在于消息流与 `run_events` | Checkpointer `messages` + `run_events`（业务调用另记 `aiwp_business_executions`/`operations`） | 模型发起、工具层校验执行、结果回写 `ToolMessage` | 1 轮模型输出 → 0..N 并发/串行 Tool Calls |
| **Artifact** | `/mnt/user-data/outputs/report.xlsx` | 工具经 `present_files` 登记（或工具大载荷经 `ArtifactCaptureMiddleware` 转存） | 随 Thread 目录保留 | `users/{uid}/threads/{tid}/user-data/outputs/` + `ThreadState.artifacts` | 仅线程所有者通过 `/api/threads/{tid}/artifacts/*` 下载 | 1 Thread → N Artifacts |
| **Trace** | `trc_7c81...` (`X-Trace-Id`) | [`trace_middleware.py`](../../../backend/app/gateway/trace_middleware.py)（优先沿用合法请求头，否则新生成） | 单次 HTTP 请求与关联 Run 全程 | 响应头、脱敏日志、可选 LangSmith/Langfuse/Monocle | 运维排查与用户反馈关联 | 1 HTTP 请求 → 1 Trace ID（贯穿 Run 与下游调用） |

> **关键认知（V3/V4 演进重点）**：企业级业务写操作（`aiwp_business_operations`）与智能组织任务（`aiwp_org_tasks`）**都是独立于 LangGraph `Run` 的一等公民状态机**。恢复或回退一个 LangGraph Checkpoint **绝对不会回滚已经发往外部业务系统的 HTTP 写入**！

### 3.2 用仓库真实代码速通 Python / FastAPI / 异步核心语法

为了让你不至于在读源码时卡在语言特性上，下面摘录 3 段本项目最核心的真实代码模式，并与 Spring Boot 对比（完整对照表与失效点见 [附录三](./appendices/03-glossary-and-java-mapping.md)）：

**① `TypedDict` + `Annotated` 状态归约（真实摘录：[`thread_state.py:374-386`](../../../backend/packages/harness/deerflow/agents/thread_state.py#L374-L386)）**

```python
class ThreadState(AgentState):
    sandbox: SandboxStateField
    artifacts: Annotated[list[str], merge_artifacts]
    todos: Annotated[list | None, merge_todos]
    promoted: Annotated[PromotedTools | None, merge_promoted]
```
- **输入 / 输出 / 副作用**：声明图状态 Schema，无运行期副作用。当某个工具返回 `Command(update={"artifacts": ["/mnt/user-data/outputs/a.xlsx"]})` 时，LangGraph 自动读取 `Annotated` 里的 `merge_artifacts` 函数，将新路径去重追加到原有列表而不是直接覆盖。
- **Java 避坑**：别把 `TypedDict` 当成带 `@Valid` 的 Java DTO——它运行期就是普通 `dict`，不做字段校验；真正做运行期强校验的是继承 `pydantic.BaseModel` 的请求/配置类。

**② 零 `await` 缝隙的后台协程派发（真实摘录：[`services.py:2630-2638`](../../../backend/app/gateway/services.py#L2630-L2638)）**

```python
worker = scoped_run_after_metadata(record)
try:
    # No await is allowed between durable admission and task attachment.
    record.task = asyncio.create_task(worker)
except Exception as exc:
    worker.close()
    await run_mgr.fail_start_if_pending(record.run_id, error=f"Failed to attach run worker: {exc}")
    raise
```
- **输入 / 输出 / 副作用**：输入已落库的 `RunRecord`，同步在当前事件循环创建 `asyncio.Task` 并挂到 `record.task`；若创建失败则立刻关闭协程对象并把 `runs` 标为失败。
- **Java 避坑**：`asyncio.create_task` **不是** Java 的 `ExecutorService.submit()`——它**不开新线程**，仍在同一个单线程事件循环里协作切换！遇到同步阻塞数据库驱动（如 `oracledb`）必须用 `asyncio.to_thread()`，遇到重内存 Excel 导出必须起独立子进程（`exports_worker.py`）。

**③ FastAPI `Depends` 与双重身份校验（真实摘录：[`semantic/router.py:123-129`](../../../backend/app/aiwp/semantic/router.py#L123-L129)）**

```python
def write_actor(request: Request, actor: Annotated[Principal, Depends(session_actor)]) -> Principal:
    expected = request.headers.getlist("x-expected-user-id")
    if len(expected) != 1 or not expected[0].strip() or "," in expected[0]:
        raise DataAgentError("expected_user_id_required")
    if expected[0] != actor.user_id:
        raise DataAgentError("identity_changed")
    return actor
```
- **输入 / 输出 / 副作用**：每次写请求到来时先经 `session_actor` 确认登录态是浏览器交互 `session`（拒绝 PAT），再核对前端带上的 `X-Expected-User-Id` 是否与服务端会话一致（防多标签页切账号误操作）。
- **Java 避坑**：`Depends()` 不是 Spring 启动期注入的单例 `@Autowired`，而是**每个 HTTP 请求动态执行一次**的依赖解析器；跨协程传递上下文也不用 `ThreadLocal`（会串请求！），而是用 `contextvars.ContextVar`。

---

## 第 4 章：Gateway 启动、生命周期与逆序停机

完整细节与 7 项多实例安全门禁详见 [core/03 — Gateway 生命周期与 HTTP 管道](./core/03-gateway-lifecycle-and-http-pipeline.md)。本节用一张全景图讲清从执行 `uvicorn app.gateway.app:app` 到对外提供服务、再到优雅停机的完整顺序：

```mermaid
flowchart TD
    Boot["uvicorn app.gateway.app:app 启动"] --> CreateApp["create_app() 构建 FastAPI 实例<br/>(backend/app/gateway/app.py)"]
    CreateApp --> LoadCfg["1. 解析 config.yaml 与环境变量<br/>(优先 AIWP_* 兼容 DEER_FLOW_*)"]
    LoadCfg --> LoadExt["2. load_extensions(config.plugins)<br/>导入 app.aiwp.extension:install 等受信任扩展<br/>收集 Routers / Services / RunAdmissions / Middlewares / Hooks"]
    LoadExt --> AddMW["3. 注册 5 层 HTTP Middleware (注意 LIFO 顺序)<br/>最终运行序: Trace -> McpOAuthResponse -> CORS -> CSRF -> Auth"]
    AddMW --> MountR["4. 挂载 41 个内置 Router + 2 探针 (/health, /health/ready)<br/>+ include_contributed_routers() 挂载 18 个 AIWP APIRouter (防路径遮蔽)"]
    MountR --> Lifespan["5. 进入 FastAPI lifespan (AsyncExitStack 管理资源)"]

    subgraph Startup["lifespan 启动阶段 (app/gateway/deps.py::langgraph_runtime)"]
        DBInit["init_engine_from_config() + bootstrap_schema()<br/>宿主 44 迁移 (PG 锁 0x0DEE_12F1_0BEE_3682)"] --> CheckGate["7 项多进程/多实例启动门禁校验<br/>(含 DB/Redis/Checkpoint/Sandbox/Browser/Scheduler)"]
        CheckGate --> RTInit["构造 Checkpointer / Store / StreamBridge / RunManager<br/>ConversationMetrics / 子智能体容量 / Skill 投影"]
        RTInit --> ExtHooks["执行扩展 startup_hooks<br/>(如 AIWP auto_migrate: true 跑 aiwp_0001..0024, PG 锁 714150001)"]
        ExtHooks --> BgStart["启动宿主后台服务 (Scheduler/Outbox/McpTask/Batches/Channels/TrashSweep)<br/>+ 顺序启动 9 个 AIWP ExtensionService"]
    end

    Lifespan --> Startup
    Startup --> Serving["yield — 正式对外接收流量 (GET /health/ready -> 200)"]
    Serving -->|收到 SIGTERM / SIGINT| Shutdown["6. 逆序优雅停机<br/>① 拒绝新 Run 并等待活跃 Run 排空 (drain)<br/>② 逆序停止 9 个 AIWP Service 与宿主后台服务<br/>③ DeerMem shutdown_flush 刷盘<br/>④ AsyncExitStack 逆序关闭 StreamBridge / Checkpointer / DB Engine"]
```

**必须记住的 3 个关键机制**：
1. **启动失败即 Fail-Fast**：配置校验失败、扩展路由企图覆盖宿主路径、`auto_migrate` 失败或多进程部署违反 7 项安全门禁（例如多 Worker 仍配内存 StreamBridge 或 SQLite）时，进程直接抛异常终止启动，不会“带病上线”。
2. **HTTP Middleware 的 LIFO 陷阱**：在 [`app.py`](../../../backend/app/gateway/app.py) 中，后调用 `app.add_middleware(...)` 的反而在最外层。因此实际请求进来的顺序是 **`TraceMiddleware` → `McpOAuthResponseMiddleware` → `CORSMiddleware`（条件）→ `CSRFMiddleware` → `AuthMiddleware` → 路由处理器**。
3. **三层拦截器的分工边界**：
   - **HTTP Middleware**：管每一次 HTTP 进出（身份认证、CSRF、CORS、TraceId、MCP OAuth 401 头注入）。
   - **FastAPI `Depends`**：管单接口级业务前置条件（如 `session` 限制、`X-Expected-User-Id`、权限装饰器 `@require_permission`、提取服务实例）。
   - **Agent Middleware**：完全在后台协程的 LangGraph 执行图内，管单次 Run 里每一轮模型思考与工具调用（见第 6 章）。

---

## 第 5 章：一次完整流式聊天请求的全链路追踪

为了让你建立最扎实的源码直觉，我们先用普通只读接口做个对照，再按 6 个阶段完整追完一次流式聊天请求（更细的断点行号与变量观察请直接跟读 [walkthroughs/01 — 断点跟读教程](./walkthroughs/01-chat-and-breakpoint-debugging.md)）。

### 5.1 对照组：普通只读查询请求（`GET /api/threads`）

1. 浏览器请求 `GET /api/threads?limit=20` → 穿过 5 层 HTTP Middleware，`AuthMiddleware` 验证 Session Cookie 并把当前用户写入 `request.state.user`。
2. 路由进入 [`routers/threads.py`](../../../backend/app/gateway/routers/threads.py)，通过 `Depends` 取得 `user_id` 与 `ThreadMetaStore`。
3. 仓储层拼装 `WHERE user_id = :uid AND ...`（严格按当前用户过滤）查询 `threads_meta` 表，结合 `thread_read_markers` 聚合未读标记，直接返回 JSON 数组。**全程不触发 LangGraph、不创建后台协程、不连模型。**

### 5.2 主链追踪：`POST /api/threads/{thread_id}/runs/stream`

#### 阶段 1：脱敏请求体与路由入口（[`routers/thread_runs.py::stream_run`](../../../backend/app/gateway/routers/thread_runs.py)）

前端发来的典型脱敏请求体（含 `Idempotency-Key` 请求头）：
```json
{
  "assistant_id": "lead_agent",
  "input": { "messages": [{ "role": "user", "content": "帮我查一下我负责的未关闭工单" }] },
  "config": { "configurable": { "model_name": "gpt-4.1", "mode": "auto" } },
  "stream_mode": ["values", "messages-tuple", "updates", "custom"],
  "on_disconnect": "continue",
  "multitask_strategy": "reject"
}
```
`stream_run()` 解析请求体与 `Idempotency-Key`，调用核心编排函数 [`app/gateway/services.py::start_run()`](../../../backend/app/gateway/services.py#L1914)。

#### 阶段 2：准入校验、上下文清洗与 AIWP 策略冻结（[`services.py::start_run()`](../../../backend/app/gateway/services.py#L1914-L2551)）

`start_run()` 在真正创建 Run 前执行 5 道铁门：
1. **线程归属与受控线程隔离**：校验 `thr_demo_01` 属于当前登录用户；调用 `managed_thread_guard` 阻止普通聊天接口越权向“智能组织受控线程”注入消息。
2. **剥离不可信客户端字段**：客户端传入的 `non_interactive`、`disable_clarification`、`github_token` 等特权字段一律被丢弃（仅内部受信任调用方被认可）。
3. **保护性中断恢复校验**：若本次请求是带 `command.resume` 的恢复调用，先核对目标中断是否登记在 `protected_interrupts`，防止伪造确认载荷。
4. **冻结 5 项 AIWP 扩展准入策略（`prepare_run_policies()`）**：依次执行注册的 `DataRunAdmission`、`BusinessAdmission`、`BrowserHandoffAdmission`、`KnowledgeAdmission`、`OrgRunAdmission`。任何一项 fail-closed 失败直接抛出 `RunAdmissionError` 拒绝本次 Run；全部通过后产出**仅存内存、不可序列化落库**的 `RunPolicyBundle`（携带已校验的工具集、授权快照、数据库隐藏列、知识库 ACL 及 `memory_write_allowed` 开关）。
5. **解析运行时模型（`prepare_run_model`）**：通过 `HostModelRuntime` 将 `model_name` 映射到 AIWP 模型中心的具体供应商连接、逻辑模型 Profile 与 `ModelInvocationContext`，同时记住线程上次使用的模型。

#### 阶段 3：原子落库、幂等复用与零缝隙派发（[`services.py:2553-2645`](../../../backend/app/gateway/services.py#L2553-L2645)）

1. 调用 [`RunManager.create_or_reject()`](../../../backend/packages/harness/deerflow/runtime/runs/manager.py) 在 `runs` 表原子写入状态为 `pending` 的 `RunRow`（其中 `kwargs_json` 会先经 `redact_config_secrets()` 脱敏绝不落盘任何请求级密钥）。
   - 若该线程已有活跃 Run 且 `multitask_strategy="reject"` → 抛 `ConflictError` 转 HTTP `409 BusyThreadConflict`。
   - 若命中同一 `Idempotency-Key` → 校验 `assistant_id`、输入指纹与 `admission_intents` 完全一致后直接复用原 `RunRecord`（若载荷不一致则报 `409`）。
2. **全系统第一个后台任务的精确诞生地**：紧接 `create_or_reject()` 返回之后、**没有任何 `await` 间隙**，[`services.py:2637`](../../../backend/app/gateway/services.py#L2637) 执行 `record.task = asyncio.create_task(worker)`，启动 `scoped_run_after_metadata(record)`。这样即使客户端下一毫秒立刻发 `POST /cancel`，也能精准找到 `record.task` 并触发中断，绝不会出现“任务漏网变成僵尸”。

#### 阶段 4：后台 Worker 执行与事件双写（[`deerflow/runtime/runs/worker.py::run_agent()`](../../../backend/packages/harness/deerflow/runtime/runs/worker.py)）

`scoped_run_after_metadata` 先把当前请求快照的 `app_config` 和 `memory_write_allowed` 压入 `ContextVar`，随后进入 `run_agent()`：
1. 将 Run 状态推至 `running`，开启后台租约心跳续期。
2. 调用 `resolve_agent_factory` → `assemble_lead_agent()` 动态装配本次 Run 专属的 LangGraph 可执行图（注入 `RunPolicyBundle` 冻结的扩展中间件与工具）。
3. 循环消费 `graph.astream(...)` 产出的每一个事件：实时推送到 `StreamBridge`（供 SSE 消费者秒级输出）、结构化落入 `RunEventStore`（供历史回放与监控）、自动随 LangGraph 每步写入 Checkpointer。
4. 退出时在 `finally` 块执行 `admitted_policies.finished()` 释放扩展资源、更新 `runs` 终态与 Token 用量、同步对话标题，并向 `StreamBridge` 发送终态哨兵。

#### 阶段 5：SSE 流消费与脱敏帧示例（[`app/gateway/services.py::sse_consumer()`](../../../backend/app/gateway/services.py)）

`stream_run()` 拿到 `RunRecord` 后立刻返回 `StreamingResponse(sse_consumer(...), media_type="text/event-stream")`。前端实际收到的脱敏帧流如下：

```text
id: 1
event: metadata
data: {"run_id": "run_demo_01", "attempt": 1}

id: 2
event: messages/partial
data: [{"type": "ai", "content": "正在为您查询未关闭工单...", "tool_calls": [{"id": "call_9f2a", "name": "tool_search", "args": {"query": "未关闭工单"}}]}]

id: 3
event: updates
data: {"tools": {"messages": [{"type": "tool", "tool_call_id": "call_9f2a", "name": "tool_search", "content": "..."}]}}

id: 18
event: end
data: {"run_id": "run_demo_01", "status": "success", "stop_reason": "completed"}
```

#### 阶段 6：Run 状态机、断线重连与“三层交付判定”

```mermaid
stateDiagram-v2
    [*] --> pending: create_or_reject() 原子落库
    pending --> running: run_agent() 抢占启动屏障
    pending --> cancelled: 启动前收到 cancel
    running --> success: 模型正常输出终态回答
    running --> interrupted: Clarification / 业务写确认 / 浏览器接管
    running --> cancelled: 用户显式取消或 on_disconnect=cancel
    running --> timeout: 超出运行超时阈值
    running --> error: 未捕获异常 / 模型不可用 / 孤儿回收
    interrupted --> [*]: 等待前端带 command.resume 发起新 Run
    success --> [*]
    cancelled --> [*]
    timeout --> [*]
    error --> [*]
```

**图示说明**：每次 `command.resume` 恢复中断会创建一条**新的** `Run`（继承同一 `thread_id` 与 Checkpointer 断点），原有已停在 `interrupted` 的 `RunRow` 不会回退为 `running`。

**作为开发者必须严格区分的三层结果判定**：
1. **SSE 流已结束？** 看是否收到 `event: end` 或 HTTP 连接关闭。若中途断网重连，带 `Last-Event-ID` 调 `GET /api/threads/{tid}/runs/{rid}/join`；若收到 `event: gap`（超出缓冲窗口），前端应改调 `GET .../state` + `GET .../events` 补齐。
2. **Run 已成功？** 不能只看 SSE 断开！必须核对 `GET /api/threads/{tid}/runs/{rid}` 的 `status == "success"` 且检查 `stop_reason`（区分 `completed`、`recursion_limit`、`cancelled` 等）及 `state.protected_interrupts` 是否为空。
3. **外部业务操作已生效？** **绝对不能仅凭模型自然语言说“已为您转单”判断！** 必须查询对应业务事实表（如 `aiwp_business_operations.status == "succeeded"`，见第 8 章）或 `aiwp_org_tasks` 的持久化状态。

---

## 第 6 章：Harness 内部如何装配与驱动 Agent 循环

详细 47 槽位逐项表与源码定位见 [core/01 — Harness 内核](./core/01-harness-agent-assembly-and-loop.md)。

### 6.1 谁负责什么？（AIWP vs DeerFlow vs 第三方框架划界）

- **AIWP 业务代码（`app/aiwp/*`）**：决定企业级模型凭证与限流（`ManagedChatModel`）、哪些业务/数据/知识工具和上下文准入本轮（`RunAdmissionPolicy` + `Placement` 扩展中间件）、以及外部系统写确认/语义校验。
- **DeerFlow Harness（`deerflow/*`）**：负责 [`assemble_lead_agent()`](../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py) —— 根据执行模式（`auto` / `collaborative`）与交互策略（`interactive` / `autonomous` / `webhook` / `scheduled`）组装系统提示词、汇总可用工具（Built-in / Sandbox / MCP / Skills / Subagent / 扩展工具）、构建 `ThreadState`（或 `DeltaThreadState`）、将 41 个内置中间件与扩展中间件按 47 槽位严格排序。
- **第三方框架（`langchain==1.3.14` + `langgraph==1.2.9`）**：`langchain.agents.create_agent()` 将模型、工具和中间件列表编译为 LangGraph `CompiledStateGraph`，负责驱动“模型节点 ↔ 工具节点”的 Superstep 状态机循环、Reducer 归约和 Checkpointer 落盘。

### 6.2 模型—工具循环与五种终止路径

```mermaid
flowchart TD
    In["用户新消息进入 ThreadState.messages"] --> BM["before_model 钩子 (正序)<br/>注入时间/记忆/技能/业务上下文, 触发必要压缩门控"]
    BM --> WM["wrap_model_call 钩子 (嵌套包裹)<br/>延迟工具过滤 + 物理请求临时证据注入 (MODEL_PHYSICAL)<br/>+ ManagedChatModel 实时鉴权/限流/重试"]
    WM --> LLM["LLM 推理输出 AIMessage"]
    LLM --> AM["after_model 钩子 (逆序! Clarification 最先执行)<br/>检查步数预算 / 循环检测 / 安全停止 / 工具回执"]
    AM --> Branch{"AIMessage 是否包含 tool_calls?"}

    Branch -->|否: 纯文本终态回复| Done["正常结束 (status=success)"]
    Branch -->|是: 发起 1..N 个工具调用| WT["wrap_tool_call 钩子 (Layer-2 执行门禁)<br/>Guardrail 鉴权 / Skill allowed-tools / Sandbox 审计<br/>/ AIWP 业务实时复核 / Data Agent SQLGlot 校验"]

    WT --> Gate{"门禁或工具自身是否触发中断/拒绝?"}
    Gate -->|拦截拒绝| ErrMsg["返回结构化错误 ToolMessage 回给模型自纠"]
    Gate -->|触发 interrupt()| Pause["暂停图并落 Checkpoint (status=interrupted)<br/>例: ask_clarification / 业务写确认 / 浏览器接管"]
    Gate -->|放行并执行成功| ToolRes["结果写入 ToolMessage (超大载荷转存 tool_artifacts)"]

    ErrMsg --> LoopCheck{"是否耗尽步数预算 / 被取消 / 异常?"}
    ToolRes --> LoopCheck
    LoopCheck -->|步数到达交付窗口| Deliver["RecursionBudgetMiddleware 收敛工具为仅允许 present_files"] --> BM
    LoopCheck -->|正常继续| BM
    LoopCheck -->|取消 / 超时 / 异常| Abort["终态 cancelled / timeout / error"]
```

**图示说明（一轮工具调用的消息变化）**：
- 回合开始：`[HumanMessage("查未关闭工单")]` → 模型返回 `AIMessage(tool_calls=[{id: "call_1", name: "biz_list_tickets", args: {"assignee": "me"}}])` → 执行通过 Layer-2 校验后追加 `ToolMessage(tool_call_id="call_1", content='{"tickets":[...]}')` → 再次进入模型节点，输出最终面向用户的 `AIMessage("您当前有 2 条未关闭工单...")`。

### 6.3 47 槽位中间件、5 个扩展锚点与“三关分离”

1. **顺序铁律（注册序 ≠ 执行序）**：[`deerflow/extensions/ordering.py`](../../../backend/packages/harness/deerflow/extensions/ordering.py) 将扩展中间件精确锚定到 5 个位置：`TOOL_VISIBLE`（工具可见层）→ `MODEL_LOGICAL`（逻辑请求层，如知识中心首检）→ `STANDARD`（标准业务层）→ `MODEL_PHYSICAL`（物理请求层，仅发给模型不写回历史，如业务上下文/知识证据注入）→ `TOOL_RAW`（原始工具层）。其中 `after_model` 与 `after_agent` 由框架**逆序执行**，因此 `ClarificationMiddleware` 永远被锁定在第 47 槽（列表最末），确保它在 `after_model` 阶段第一个拿到控制权并触发中断。
2. **工具调用的三道独立关口**（排障核心思维模型）：
   - **第一关（看得见 — Layer-1 装配与 `tool_search`）**：装配时按配置、模式、Skill 与扩展目录裁剪工具清单；若开启 `tool_search`，MCP 与业务工具初始隐藏，需模型先搜再提升至 `ThreadState.promoted`。
   - **第二关（有资格 — Run 准入 `RunAdmissionPolicy`）**：Run 创建前按当前用户身份冻结该轮允许使用的业务授权、知识库、数据源，未授权直接拒绝或不注入。
   - **第三关（真执行 — Layer-2 执行前实时拦截 `wrap_tool_call`）**：真正调用外部接口或执行 SQL 前，**再次实时校验**！包括 `GuardrailMiddleware`、`SkillToolPolicyMiddleware`（`allowed-tools` 收敛）、`ReadBeforeWriteMiddleware`、`SandboxAuditMiddleware`，以及 AIWP 业务中心 `awrap_tool_call`（6 重实时复核：同一轮已加载、Grant 未被撤销、能力未下线、凭证/OAuth 有效、熔断未打开、写操作走提案确认）与 Data Agent 的 SQLGlot/隐藏列检查。**因此“模型看到了工具却执行失败”，排查必看第三关！**

---

## 第 7 章：AIWP 10 大企业业务模块如何长在底座上

```mermaid
flowchart LR
    Config["config.yaml -> plugins:<br/>app.aiwp.extension:install (table_prefix: aiwp_)"] --> Install["backend/app/aiwp/extension.py::install()"]

    subgraph Contracts["通过 deerflow-extension-api (0.3.1) 注入底座"]
        C1["startup_hooks<br/>(auto_migrate PG 锁)"]
        C2["18 个 plain APIRouter<br/>(15 源码文件, ~291 端点)"]
        C3["9 个 ExtensionService<br/>(独立生命周期与后台 Worker)"]
        C4["5 个 RunAdmissionPolicy<br/>(Fail-closed 冻结策略)"]
        C5["Agent Middlewares<br/>(Placement 5 锚点)"]
        C6["Runtime Hooks<br/>(HostModel / Browser / Sandbox)"]
    end

    Install --> Contracts

    subgraph Domains["AIWP 10 大业务子域 (103 张 PG 业务表, 零物理 FK, aiwp_0001..0024)"]
        D1["1. 模型供应商中心 (7表)"]
        D2["2. 对话指标 (只读宿主)"]
        D3["3. MCP 交互式 OAuth (2表)"]
        D4["4. 数据源管理 D1 (5表)"]
        D5["5. Data Agent & DBC (13表)"]
        D6["6. 语义引擎 (17表 + pgvector)"]
        D7["7. 业务系统中心 V3/V4 (28表)"]
        D8["8. 知识中心 WeKnora v2 (7表)"]
        D9["9. Browser 治理 V4 (8表+序列)"]
        D10["10. 智能组织 V4 P1/P2 (16表)"]
    end

    Contracts --> Domains
```

**全量业务模块定位速览（含 2 个独立扩展）**：

| 模块 / 扩展 | 核心解决什么企业问题 | 数据归属（表数 / 要求） | 与 Agent 运行链路的交点 | 深度专章 |
| --- | --- | --- | --- | --- |
| **认证、用户与隔离**（宿主） | 本地/OIDC 登录、账号禁用/踢下线、PAT 白名单与双层 RBAC | 宿主 4 表 | `AuthMiddleware` + `GuardrailMiddleware` + `X-Expected-User-Id` | [modules/01](./modules/01-auth-users-and-isolation.md) |
| **AIWP 模型供应商中心** | 15 家厂商目录、BYOK/共享/YAML 三层叠加、限流冷却与多模态签名图 | AIWP 7 表 | 注入 `HostModelRuntime`，包装 `ManagedChatModel` | [modules/02](./modules/02-model-providers-and-runtime.md) |
| **Agent、项目、线程、记忆与指标** | 自定义 Agent、项目文档架与回收站、DeerMem FTS5 长期记忆、轮次指标 | 宿主 8 表 + DeerMem | 系统提示词、项目只读工具、`MemoryWritePolicyMiddleware` | [modules/03](./modules/03-agents-projects-threads-and-memory.md) |
| **AIWP 业务系统中心（V3/V4）** | 接入企业 REST/OpenAPI、远程 MCP 与隔离容器 Connector，安全读写与固定日报 | AIWP 28 表（PG） | `BusinessAdmission` + `tool_search` 冻结发现 + 写提案保护性中断 | [modules/04](./modules/04-business-system-center.md) |
| **AIWP 知识中心（WeKnora v2）** | 企业知识库 ACL、50 MiB 分块上传索引、防幻觉强制首检与引用兜底 | AIWP 7 表（PG） | `KnowledgeAdmission` + `KnowledgeFirst`（`MODEL_LOGICAL`）+ 物理请求证据注入 | [modules/05](./modules/05-knowledge-center-and-rag.md) |
| **数据源 D1 与 Data Agent** | PG/MySQL/Oracle/SQLite 只读 SQLGlot 守卫、隐藏列、`.private` CSV 与安全 Excel 导出 | AIWP 18 表（5+13） | `DataRunAdmission` + `DataToolsContributor` + `MODEL_PHYSICAL` 业务上下文 | [modules/06](./modules/06-data-sources-and-data-agent.md) |
| **AIWP 语义引擎（V2 P2/P3）** | 消除“表太多/口径模糊”：LLM 冷启动编译、受控采样画像、HNSW+BM25+Rerank 检索与反馈闭环 | AIWP 17 表（PG+`pgvector`） | 替换 `describe_data_source` 为 `search_semantics` + 后置 `query_checks` 告警 | [modules/07](./modules/07-semantic-engine.md) |
| **文件、沙箱与 Browser 治理** | 虚拟路径隔离、6 套 Sandbox Provider、原生 CDP 浏览器与企业 OA/BI 策略治理 | AIWP 8 表+序列（PG） | `SandboxMiddleware` + 17 个 `browser_*` 工具 + `browser_handoff` 人工接管 | [modules/08](./modules/08-files-workspace-sandbox-and-browser.md) |
| **多智能体、调度、IM 与智能组织** | 子 Agent/批处理、Cron 调度与主动推送、10 类 IM 渠道、MCP OAuth/长任务、V4 岗位团队 Outbox 编排 | 宿主 14 表 + AIWP 18 表（PG） | `task`/`batch_task`/调度工具 + `OrgRunAdmission` + `OrganizationGatewayHost` | [modules/09](./modules/09-subagents-org-and-background-runtimes.md) |
| **可观测性、配置、运维与独立扩展** | Trace/LangSmith/Langfuse/Monocle、热重载边界、双迁移运维、`agent-teams` & `shared-opensandbox` | 只读宿主 + 独立扩展存储 | `TraceMiddleware` + `BrowserRuntimeResolver` + 全栈插件动作总线 | [modules/10](./modules/10-observability-ops-and-troubleshooting.md) |

---

## 第 8 章：端到端完整业务案例（工单查询 → 确认转单 → 超时防重）

> **说明**：本案例演示如何把底座与 AIWP 业务系统中心（`app/aiwp/business/`）完整贯通；全部 ID 为统一虚构示意数据，仅用于架构阅读与本地理解。完整分步表、定时日报案例以及数据分析/制度混合决策案例详见 [walkthroughs/02](./walkthroughs/02-business-read-write-and-schedule.md) 与 [walkthroughs/03](./walkthroughs/03-data-analysis-and-hybrid-policy.md)。

### 8.1 前置条件与两轮用户输入

- **后台配置**：管理员在 `/api/aiwp/v1/business` 接入了工单系统（`sys_jira_01`），导入 OpenAPI 发布两项编号能力：`biz_jira_list_tickets`（只读 `read`）和 `biz_jira_reassign_ticket`（写操作 `write`，策略要求用户确认），并在 `aiwp_business_tool_grants` 授予员工 `usr_alice_01`。
- **第 1 轮输入**：“帮我查一下我负责的未关闭工单。”
- **第 2 轮输入**：“把刚才那张工单 `INC-2048` 转给小王。”

### 8.2 跨模块全链路时序图

```mermaid
sequenceDiagram
    autonumber
    actor Alice as 员工 Alice (usr_alice_01)
    participant GW as Gateway & RunAdmission<br/>(BusinessAdmission)
    participant Agent as Lead Agent<br/>(tool_search + BusinessTools)
    participant BizDB as PG 业务中心表<br/>(grants / executions / operations)
    participant Jira as 外部工单系统 API

    Note over Alice,Jira: 第 1 轮：只读查询（自动执行，不中断）
    Alice->>GW: POST /runs/stream "查我负责的未关闭工单"
    GW->>BizDB: BusinessAdmission 查询 Grant + 已发布未阻断能力 → 冻结进 RunPolicyBundle
    GW->>Agent: 启动后台 Run
    Agent->>Agent: 模型调 tool_search("未关闭工单") → 提升 biz_jira_list_tickets (单次≤5/Run≤24)
    Agent->>BizDB: BusinessTools.awrap_tool_call 6 重实时复核 (已加载/Grant/版本/凭据/熔断)
    Agent->>Jira: 携带解密的个人 OAuth/静态凭据发 GET 请求
    Jira-->>Agent: 返回 [{id:"INC-2048", status:"open", ...}]
    Agent->>BizDB: 记录只读审计 aiwp_business_executions
    Agent-->>Alice: SSE 输出工单清单 (Run 终态 success)

    Note over Alice,Jira: 第 2 轮：写操作（冻结提案 + 保护性中断 + 确认后幂等执行）
    Alice->>GW: POST /runs/stream "把 INC-2048 转给小王"
    Agent->>BizDB: 模型调 biz_jira_reassign_ticket → 计算语义指纹防重<br/>写入 aiwp_business_operations(status=pending_confirmation)
    Agent-->>Alice: 触发 Protected Interrupt，SSE 推确认卡片 (Run 终态 interrupted)
    Alice->>GW: 点击确认 -> POST /api/aiwp/v1/business/operations/{op_id}/confirm (带 X-Expected-User-Id)
    GW->>BizDB: 校验操作人/指纹/租约 -> 推进状态并由后台 Worker 发 PUT 转单
    GW->>Jira: 真实发起外部写请求

    alt 外部系统返回 200 OK
        Jira-->>GW: 转单成功
        GW->>BizDB: operations.status = succeeded + 写 aiwp_business_audit
    else 外部网络超时 (不确定是否写入成功!)
        Jira--xGW: ReadTimeout
        GW->>BizDB: operations.status = outcome_unknown (锁死防重, 禁止自动重发!)
        Note right of BizDB: 必须经 /reconcile 对账核实，或管理员 /resolve-unknown 人工核销
    end
```

**关键设计拆解（面试与维护高频考点）**：
1. **为什么聊天 `auto` 模式绝不跳过业务确认？** 写确认由 [`app/aiwp/business/runtime.py`](../../../backend/app/aiwp/business/runtime.py) 与 [`operations.py`](../../../backend/app/aiwp/business/operations.py) 在工具执行层硬性拦截并落库 `aiwp_business_operations` + 触发 `Protected Interrupt`，与聊天前端选 `auto` 还是 `collaborative` 完全解耦。
2. **为什么外部超时不能简单重试？** 写工单/转账等外部 HTTP 往往不保证服务端幂等；一旦发生超时，系统将 `OperationRow` 锁入 `outcome_unknown` 并结合 `aiwp_0016` 的活跃效应唯一索引阻止同指纹重复下发，宁可交由对账接口 `/reconcile` 或管理员核销，绝不盲目制造双写事故。
3. **关键安全注记（源码核实）**：当前 [`app/aiwp/business/transport.py`](../../../backend/app/aiwp/business/transport.py#L137-L139) 的默认直连 HTTPS 传输设置了 `verify=False`（临时跳过证书校验），仅当为连接显式配置 `tls_profile_id` 时才启用严格 CA 校验证书——上线公网/高敏外部系统前务必配置 TLS Profile。

---

## 第 9 章：本地启动、持久化边界、排障速查与二次开发指南

### 9.1 本地最短启动路径（文档说明命令，本次静态审查未实际启动）

在仓库根目录执行（工作目录 `/Users/integer/PythonProjects/autonomous-ai-work-platform`）：

```bash
make config      # 复制 config.example.yaml -> config.yaml 与 extensions_config.example.json -> extensions_config.json
make install     # 安装 backend (uv) + frontend (pnpm) 依赖与 pre-commit hooks
make dev         # 启动 Nginx (:2026) + Frontend (:3000) + Gateway (:8001)
```

- **最小可省略依赖**：仅体验通用对话与本地沙箱时，**无需**安装 PostgreSQL、Redis、WeKnora 或 OpenSandbox（默认 SQLite + 内存 StreamBridge + `LocalSandboxProvider`）；但必须至少在 `config.yaml` 或模型中心配置一个可用 LLM 密钥。
- **启用全量 AIWP 企业业务时的前置项**：切换 `database.backend: postgres`（语义引擎需 `pgvector`）、在 `config.yaml -> plugins:` 启用 `app.aiwp.extension:install`（`table_prefix: aiwp_`）、设置加密主密钥 `AIWP_MODEL_MASTER_KEY`、并执行独立业务迁移 `uv run --project backend python -m app.aiwp.persistence.cli --config config.yaml upgrade head`（或配 `auto_migrate: true`）。
- **预期结果与日志位置**：浏览器打开 `http://localhost:2026` 且 `GET http://127.0.0.1:8001/health/ready` 返回 `200`；本地日志在 `logs/gateway.log` 与 `logs/frontend.log`。

### 9.2 六类存储重启/跨进程存活与配置重载边界

| 存储 / 状态类别 | 重启进程后还在吗？ | 切到另一台 Gateway 还能读吗？ | 关键注意事项 |
| --- | --- | --- | --- |
| **宿主 29 表 + AIWP 103 表** | `sqlite`/`postgres` 在；`memory` 丢 | 仅 `postgres` 共享 | 宿主 44 迁移 (`alembic_version`) 与 AIWP 24 迁移 (`aiwp_alembic_version`) 严格隔离 |
| **LangGraph Checkpoint** | `sqlite`/`postgres` 在 | 仅 `postgres` 共享 | 多实例必须统一 `full` 或 `delta` 通道模式 |
| **Run Event** | **`config.example.yaml` 默认 `memory` 重启即丢！** `jsonl`/`db` 在 | 仅 `db` 共享 | 多实例与生产环境必须配 `run_events.backend: db` |
| **SSE `StreamBridge`** | `memory` 丢；`redis` 短窗保留 | 仅 `redis` 共享 | 超出缓冲窗返回 `event: gap`，前端退回 `/state` + `/events` |
| **文件、成果与 `.private` CSV** | 磁盘持久保留 | 需挂载同一共享卷 | 启动会清理未发布 `.upload-*.part` 残片 |
| **长期记忆（DeerMem）** | 保留（停机执行 `shutdown_flush`） | Markdown 可共享；**本地 FTS5 索引禁止放共享盘** | 可选切换 mem0 / OpenViking / Honcho 后端 |

**配置热更新 vs 必须重启边界**：`extensions_config.json`（MCP/Skill 开关）和数据库里的模型/业务/知识库配置支持实时生效；而 `config.yaml` 中受 [`STARTUP_ONLY_FIELDS`](../../../backend/packages/harness/deerflow/config/reload_boundary.py)（21 项）管控的项（如 `database`、`plugins`、`checkpointer`、`run_events`、`sandbox`、`scheduler` 等）以及**任何 Python Extension 的增删改，都必须重启 Gateway 才能生效**。

### 9.3 高频症状驱动排障速查表

| 你遇到的症状 | 第一处检查点 | 判断依据与下一步 |
| --- | --- | --- |
| **接口返回 200，但对话里看不到工具** | 查 `GET /api/capabilities` / 对应目录 + `assemble_lead_agent()` 的 Layer-1 过滤 | 若开启 `tool_search`，MCP/业务工具初始隐藏须靠搜索加载；业务中心要求有 `ToolGrantRow` 且能力为 `published` 未阻断；激活 Skill 的 `allowed-tools` 会收敛工具集。 |
| **模型能看到工具，但调用时被拒绝 / 无法执行** | **同时排查两处**：① 底座 Layer-2 执行拦截器（`GuardrailMiddleware`、`SkillToolPolicyMiddleware`、`ReadBeforeWriteMiddleware`、`SandboxAuditMiddleware`）；② AIWP 业务执行前实时门禁（`BusinessTools.awrap_tool_call` 的 6 重复核或 `DataToolsMiddleware` 的 DBC/隐藏列/SQLGlot 检查） | 看 `run_events` 中该 `tool_call_id` 对应的错误 `ToolMessage` 错误码：若是业务工具未先经同轮 `tool_search` 加载、Grant 刚被撤销、OAuth 过期或 SQL 触碰隐藏列，都会在此被实时拦截。 |
| **对话回复“已处理”，但外部业务系统没变** | 查 `GET /api/threads/{tid}/state` 的 `protected_interrupts` 与 `aiwp_business_operations` 表 | 写工具默认停在 `pending_confirmation` / `pending_approval` 等确认；若网络超时则锁死在 `outcome_unknown`；也可能模型仅口头答复未发起 `tool_calls`（查 `run_events`）。 |
| **SSE 流断了，但后台任务还在跑** | 查 `GET /api/threads/{tid}/runs/{rid}` 与入参 `on_disconnect` | 默认 `on_disconnect="continue"` 或 `/join` 观察连接刻意不杀后台任务；用 `GET .../join` 带 `Last-Event-ID` 续接，要停则显式调 `POST .../cancel`。 |
| **侧边栏能看到会话，但点进去历史消息为空** | 分别查 `threads_meta` 表与 Checkpointer 表（`checkpoints`）及 `checkpoint_channel_mode` | 常见原因：`threads_meta` 指向 PG/SQLite 但 Checkpointer 误配 `memory`（重启清空），或切换了 `full`/`delta` 模式导致读取不兼容。 |
| **知识库已上传文档，但回答没有引用** | 查 `aiwp_kb_job` 解析状态、`aiwp_kb_grant` ACL、`/api/features` 中 `chat_provider` 以及 `aiwp_kb_retrieval_trace` | 确认 `chat_provider` 已切为 `weknora`（默认 `legacy` 不走新知识中心）、文档已完成索引、用户有库级 `reader+` 授权且提问时选中了对应知识库范围。 |

### 9.4 二次开发指南：新增一项业务查询应仿照哪个现有模块？

遵守仓库**“扩展优先（Extension-First）”**原则（先评估能否在 `app/aiwp/` 或独立 Extension 中完成，非核心循环/认证/内存缺陷不侵入 `deerflow/`）。新增只读查询时，按你的需求形态直接对标以下 4 个现成样板（完整操作清单见 [modules/10](./modules/10-observability-ops-and-troubleshooting.md)）：

| 你要新增的业务查询类型 | 直接仿照的现有样板 | 需要改动/新增的关键文件与注册点 | 必核对的授权与测试 |
| --- | --- | --- | --- |
| **1. 纯只读企业 HTTP 报表/聚合查询**（不引入新工具，读现有宿主或 AIWP 表） | [`app/aiwp/conversation_metrics/`](../../../backend/app/aiwp/conversation_metrics/)（极简 3 文件）或 [`app/aiwp/data_sources/router.py`](../../../backend/app/aiwp/data_sources/router.py) | 新建 `router.py`（返回**纯 `APIRouter`**，不嵌套 `include_router`）+ `service.py` → 在 [`app/aiwp/extension.py::install()`](../../../backend/app/aiwp/extension.py#L7-L98) 调 `registry.routers([...])` | ① 加 `session` 鉴权 + 资源归属过滤 + `Cache-Control: no-store`；② 补齐单测并跑路由防遮蔽与隔离校验。 |
| **2. 面向外部企业系统的只读查询能力**（查 ERP/CRM/工单系统） | **无需改核心代码！** 直接走 [`app/aiwp/business/`](../../../backend/app/aiwp/business/) 的 OpenAPI 导入、远程 MCP 或 Custom Connector | 通过 `/api/aiwp/v1/business` 注册系统/连接/只读能力并发布，在 `aiwp_business_tool_grants` 授权给目标用户 | 核对凭据模式（平台/个人静态/用户 OAuth）、TLS Profile 与试跑结果；若确需自定义后端适配，参照 `app/aiwp/business/connectors/`。 |
| **3. 面向企业数据库的自然语言只读分析** | 走 [`app/aiwp/data_sources/`](../../../backend/app/aiwp/data_sources/) + [`data_agent/`](../../../backend/app/aiwp/data_agent/) + [`semantic/`](../../../backend/app/aiwp/semantic/) | 注册数据源 → 扫描分析上下文与配置隐藏列 → 可选编译语义空间并绑定到线程 | 自动享受 SQLGlot AST 只读校验、隐藏列剥离与后置 `query_checks`，无需手写 SQL 接口。 |
| **4. 面向 Agent 对话的新内置/扩展只读工具** | 底座参考 [`deerflow/projects/tools.py`](../../../backend/packages/harness/deerflow/projects/tools.py)；AIWP 业务参考 [`app/aiwp/data_agent/tools.py`](../../../backend/app/aiwp/data_agent/tools.py) | 定义 `@tool` / `StructuredTool` → 若依赖用户权限则配套 `RunAdmissionPolicy` 在 Run 创建前冻结策略 → 通过 `ExtensionRegistry.middlewares()` 注入并在 `awrap_tool_call` 做执行前复核 | ① 核对三关分离（看得见 / 准入冻结 / 执行前复核）；② 核对 `test_harness_boundary.py` 边界与单测；③ 若建新表必须走 `aiwp_` 前缀独立迁移且**零物理外键**。 |
