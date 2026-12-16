# AIWP 后端技术架构与源码阅读指南

**给第一次接手 IntegerAI 的后端同事**　核对于 2026-12-16，分支 `v4_newDataAgent`，提交 `b6af55950ad9`。正文按当前工作区独立撰写。示例 ID、工单、人员、数字和事件帧均为教学数据。源码能证明的流程、配置决定的可用性、需要真实环境验证的结果在文中分别说明。

[一页概览](#overview) · [学习路线](#routes) · [对象与边界](#objects) · [本地启动](#boot) · [Python 读法](#python) · [装配主智能体](#assembly) · [聊天全链路](#chat) · [完整业务案例](#business) · [状态与故障](#debug) · [总目录](#index)

<a id="overview"></a>

## 1　先在白板上画出一条请求

员工在销售项目里问“列出工作区文件”。浏览器在已有线程上提交一条消息。Gateway 检查身份并接纳一次运行，后台任务组装主智能体。模型可以提出 `ls` 调用，工具在该线程的沙箱看目录，把结果交回模型。另一个协程把实时事件逐帧送回页面。即使答案只有一行，也可能已经有两次模型调用、一次工具调用和多个检查点。

```mermaid
flowchart TD
  U[浏览器] --> N[Nginx 2026]
  N -->|页面| F[Next.js 3000]
  N -->|API 和事件流| G
  subgraph P[Gateway Python 进程 8001]
    G[FastAPI 路由] --> R[内嵌 Runtime]
    R --> W[运行任务和执行图]
    G --> E[AIWP 与扩展服务]
    W --> E
    W --> B[流桥接口]
  end
  R --> D[(应用库与图存储)]
  E --> D
  B -.可选.-> C[(Redis)]
  W --> M[模型服务]
  W --> S[线程沙箱和文件]
  S -.按提供者.-> K[Provisioner 8002]
  E -.按能力.-> X[企业接口 数据源 知识服务]
```

实线表示一条常见调用方向，虚线表示条件性依赖。存储符号合并了逻辑实现，可落在多个后端。沙箱可以在本地，也可以由远程系统提供。图中的流桥是进程内接口。浏览器从原 HTTP 响应读 SSE，回程箭头略去。证据见 [`serve.sh`](../../../scripts/serve.sh)、[`nginx.local.conf`](../../../docker/nginx/nginx.local.conf)、[`app.py · lifespan`](../../../backend/app/gateway/app.py#L569) 和 [`deps.py · langgraph_runtime`](../../../backend/app/gateway/deps.py#L567)。

**最短定位法**　已知 URL 先从 [接口索引](appendices/http.md) 找处理器。已知 run_id 先查 [`thread_runs.py · get_run`](../../../backend/app/gateway/routers/thread_runs.py#L1246) 和 [`thread_runs.py · list_run_events`](../../../backend/app/gateway/routers/thread_runs.py#L1817)。知道工具名，先查 [`tools.py · get_available_tools`](../../../backend/packages/harness/deerflow/tools/tools.py#L102)，再检查是否由 AIWP 中间件动态提供。看到业务卡片，改用 operation_id、execution_id、query_id 或 search_id 找状态。

<a id="routes"></a>

## 2　按可用时间选路线

|时间|顺序|结束时自己验证|
|---|---|---|
|半小时|第 1 节画进程，读第 3 节对象表，沿第 7 节追一条消息|合上文档，解释为什么 HTTP 200 后还会失败|
|半天|第 4 至 7 节 → [IDE 跟读](walkthroughs/chat.md) → [运行管理](core/runtime.md) → [工单读写](walkthroughs/tickets.md)|分别找出第一个 Run Worker、实际外部调用点和断线取消条件|
|准备独立改需求|读第 8 节，再看 [扩展宿主](core/extensions.md)、[只读接口教程](walkthroughs/change.md) 与 [测试入口](appendices/entrypoints.md)|给一个查询列出注册点、越权用例、数据访问、失败语义和返回字段|

已熟悉 Spring Boot 的读者，可以先把路由看成 Controller，依赖解析看成一次请求的参数供应，app.state 看成进程共享的对象容器。遇到图循环、异步任务和中断时应放下这些类比，沿协程和持久状态继续读。

<a id="objects"></a>

## 3　进程、包和业务对象

### 3.1 代码依赖怎么画

```mermaid
flowchart TD
  A[backend/app] --> H[deerflow Harness]
  A --> E[deerflow_extension_api]
  A --> T[integerai_tabular]
  H --> E
  H --> L[LangChain 与 LangGraph]
  X[独立 Python 扩展] --> E
  A -.加载入口.-> X
```

实线表示源码依赖方向，虚线是运行时选择。App 内含 Gateway、AIWP、渠道与后台服务。[`uv 工作区`](../../../backend/pyproject.toml#L127) 列出三个成员包。[`pyproject.toml`](../../../backend/packages/harness/pyproject.toml) 显式依赖 Extension API，[`test_harness_boundary.py · test_harness_does_not_import_app`](../../../backend/tests/test_harness_boundary.py#L37) 检查 Harness 不反向导入 App。`app.aiwp` 通过插件入口接入，同时属于应用源码。功能存在于目录中，无法证明部署启用了它。

|边界|由谁创建和调用|状态的寿命|
|---|---|---|
|Gateway|Uvicorn 导入 [`app.py · create_app`](../../../backend/app/gateway/app.py#L991)，处理 HTTP、WebSocket 与生命周期|路由表、服务对象通常跟随进程，request.state 跟随请求|
|Harness|App 导入 [`deerflow`](../../../backend/packages/harness/deerflow) 的配置、工具、模型、存储、Agent 等|既有缓存的 Provider，也有本轮新图。包本身不会监听端口|
|Runtime|[`deps.py · langgraph_runtime`](../../../backend/app/gateway/deps.py#L567) 建立 manager、桥和存储，[`services.py · start_run`](../../../backend/app/gateway/services.py#L1914) 交出任务|Task 属于事件循环，Run 行与图状态取决于存储|
|Extension API|[`contracts.py`](../../../backend/packages/extension-api/deerflow_extension_api/contracts.py) 定义协议，[`registry.py`](../../../backend/packages/harness/deerflow/extensions/registry.py) 收集实现|契约不持有租户数据，注册结果和依赖由宿主托管|
|AIWP|[`extension.py · install`](../../../backend/app/aiwp/extension.py#L7) 声明业务服务、路由、准入策略与中间件|连接、版本、绑定、任务与审计由各业务仓储维护|
|第三方库|FastAPI 解析请求，LangChain 创建 Agent，LangGraph 驱动图与保存检查点|具体持久性由宿主传入的资源决定。[`锁文件`](../../../backend/uv.lock) 记录本基线版本|

### 3.2 一个项目里的标识符

以下用 u-demo、proj-demo、th-demo、run-1 代替真实值。以这些别名串起后续案例。表中“谁能读写”只描述主要入口，其他授权分支见 [身份与隔离](modules/identity.md)。

|概念|谁产生，如何关联|保存位置与读写边界|
|---|---|---|
|用户 User|[`models.py · User`](../../../backend/app/gateway/auth/models.py#L16) 默认 UUID，一个用户可有多个项目、线程和凭据|[`model.py · UserRow`](../../../backend/packages/harness/deerflow/persistence/user/model.py#L44)，登录、账号管理和资源鉴权使用稳定 ID|
|项目 Project|[`sql.py · create`](../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L62) 生成 id，user_id 关联所有者|项目仓储按用户读写。一个项目下可有多条线程，线程也可不分配项目|
|助手定义 Agent Definition|[`agents.py · create_agent_endpoint`](../../../backend/app/gateway/routers/agents.py#L531) 处理 name，assistant_id 与 agent_name 参与选择|[`__init__.py · get_agent_store`](../../../backend/packages/harness/deerflow/persistence/agents/__init__.py#L63) 选择文件或数据库。一次定义可用于多轮执行|
|会话 Thread|[`threads.py · create_thread`](../../../backend/app/gateway/routers/threads.py#L974) 处理 thread_id，未指定由 [`thread_id.py · resolve_thread_id`](../../../backend/packages/harness/deerflow/utils/thread_id.py#L26) 生成 UUID|thread_store、图状态及文件按线程关联。线程资源按有效所有者检查|
|运行 Run|[`manager.py · _admit_thread_operation`](../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1638) 为新执行分配 run_id，同线程可累计多次|[`model.py · RunRow`](../../../backend/packages/harness/deerflow/persistence/run/model.py#L13) 或内存后端。管理器控制并发，用户按权限读或取消|
|图状态 State|模型、工具和中间件向 [`thread_state.py · ThreadState`](../../../backend/packages/harness/deerflow/agents/thread_state.py#L374) 写 messages、artifacts 等|多个节点的写入通过 reducer 合并。通过受控线程状态接口读取或更新|
|检查点 Checkpoint|图执行中由 saver 保存，按 thread_id、命名空间、checkpoint_id 定位某一步|[`async_provider.py · make_checkpointer`](../../../backend/packages/harness/deerflow/runtime/checkpointer/async_provider.py#L220) 选择存储，同一 Run 可产生多个快照|
|工具调用 Tool Call|AIMessage 携带调用 ID，ToolMessage.tool_call_id 与之配对，部分调用由宿主安排|随消息和事件留存，同一轮可以有多次。权限要在执行点重查|
|成果 Artifact|[`present_file_tool.py · present_file_tool`](../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py#L91) 登记路径，业务工具还可附加定位信息|文件、状态字段与业务记录分开。[`artifacts.py · get_artifact`](../../../backend/app/gateway/routers/artifacts.py#L460) 按线程与路径返回|
|追踪 Trace|[`trace_context.py · generate_trace_id`](../../../backend/packages/harness/deerflow/trace_context.py#L52) 生成或沿用规范化请求 ID|HTTP 响应和日志按 trace_id 关联。重连可产生新请求，一次 Run 可有多条模型追踪|

<a id="boot"></a>

## 4　从本地启动走到第一个可用接口

**以下是给读者的命令，本次编写未启动服务。** 第一次安装需先确保开发环境隔离。[`check.py`](../../../scripts/check.py) 检查 Node.js 22 以上、pnpm、uv 与 Nginx，[`pyproject.toml`](../../../backend/pyproject.toml) 需要 Python 3.12 以上。完整入口在仓库根目录。

```bash
make check
make config
make install
# 在本地配置中选择可用模型与隔离存储后继续
make dev
```

[`配置入口`](../../../Makefile#L83) 调脚本准备根目录的 config.yaml 和 extensions_config.json，已有配置先核对。[`config.example.yaml`](../../../config.example.yaml) 中模型段要确认有实际可用项。仅访问页面与健康检查不能验证模型。默认示例使用 SQLite、本地沙箱与内存运行事件。项目新增业务按 PostgreSQL 核对，AIWP 的启动迁移要求 PostgreSQL 和有效插件声明。未选远程沙箱、外部知识服务或 Redis 时，无需为阅读普通路由先搭齐这些依赖。

若只调 Gateway，在已准备好配置和依赖的 `backend/` 执行 `make dev`。直接请求 `http://127.0.0.1:8001/health` 与 `/health/ready`。完整栈从 `http://localhost:2026` 进入。启动失败先查根目录 `logs/gateway.log` 与 `logs/frontend.log`，定位是代理、导入、配置、数据库还是业务服务异常。Docker 的 [`通用组合`](../../../docker/docker-compose.yaml) 与 [`宿主部署文件`](../../deploy/docker-compose.yml) 对应不同运行环境，后者将应用日志重定向至挂载文件。

```mermaid
flowchart TD
  A[导入应用] --> B[加载扩展和路由]
  B --> C[进入 lifespan]
  C --> D[创建运行和存储资源]
  D --> E[扩展启动与运行恢复]
  E --> F[条件启动后台服务]
  F --> G[yield 接受请求]
  G --> H[停止服务和释放资源]
```

顺序由 [`app.py · create_app`](../../../backend/app/gateway/app.py#L991)、[`app.py · lifespan`](../../../backend/app/gateway/app.py#L569) 和 [`deps.py · langgraph_runtime`](../../../backend/app/gateway/deps.py#L567) 共同决定。缺必需配置或启动钩子失败可能阻断启动，普通服务可以记录诊断后继续。订阅和预热不代表可用性。详情看 [启动与关停](core/gateway.md)。

<a id="python"></a>

## 5　先读一个不经过模型的接口

`GET /api/projects/{project_id}` 的真实摘录见 [`projects.py · get_project`](../../../backend/app/gateway/routers/projects.py#L149)。

```python
@router.get("/{project_id}", response_model=ProjectResponse)
@require_permission("projects", "read")
async def get_project(project_id: str, request: Request) -> ProjectResponse:
    row = await get_project_repo(request).get(project_id)
    if row is None:
        raise _not_found()
    return _to_response(row)
```

- Python 导入模块时执行顶层定义。装饰器从靠近函数的一层开始应用，权限包装后的函数交给路由注册。外层的前缀和挂载位置见 [`项目 Router`](../../../backend/app/gateway/routers/projects.py#L18) 和 [`include_router`](../../../backend/app/gateway/app.py#L1321)。
- `project_id: str` 是标注，`-> ProjectResponse` 描述返回类型。FastAPI 还使用 response_model 生成响应约束。[`projects.py · _to_response`](../../../backend/app/gateway/routers/projects.py#L79) 明确选出 id、name、instructions、presentation、状态和时间。相邻的 [`projects.py · get_projects_config`](../../../backend/app/gateway/routers/projects.py#L134) 用 Depends 注入配置。
- `await` 等待异步查询。[`sql.py · get`](../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L88) 进入 `async with self._sf() as session`，读主键并检查 user_id，不属于当前用户也可能返回 None。写入的 [`sql.py · create`](../../../backend/packages/harness/deerflow/persistence/projects/sql.py#L62) 显式 commit 并 refresh。退出会话、提交事务和给用户返回结果是三个时刻。
- 查询结束即有完整响应。流式聊天则会先返回一个正在等待事件的异步迭代器。`async def` 中使用 `yield` 产生异步生成器，消费者通过 `async for` 反复取值。见 [`services.py · sse_consumer`](../../../backend/app/gateway/services.py#L2860)。

<a id="assembly"></a>

## 6　什么让模型成为能执行任务的 Agent

把“列出文件”发给纯模型，只能得到一段生成内容。项目通过 [`agent.py · assemble_lead_agent`](../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L878) 创建包含可选工具、状态与控制逻辑的图。模型每次调用可以提出下一项动作，框架按返回的工具请求继续执行或结束。

1. [`services.py · resolve_agent_factory`](../../../backend/app/gateway/services.py#L978) 默认返回主工厂。[`gateway.py · prepare_run_model`](../../../backend/app/aiwp/gateway.py#L169) 在 AIWP 可用时先处理线程绑定、助手默认、上次选择或允许的后备模型，核对范围。普通配置也可以由 [`factory.py · create_chat_model`](../../../backend/packages/harness/deerflow/models/factory.py#L433) 解析。
2. [`tools.py · get_available_tools`](../../../backend/packages/harness/deerflow/tools/tools.py#L102) 汇集配置、内置和动态实现。工具 Tool 是可调用动作，技能 Skill 是可供使用的说明与资源，MCP 是连接远端工具等资源的协议，Python Extension 在进程内贡献代码。子 Agent 可以独立执行一项委派，有自己的上下文和限制。
3. 主工厂筛选工具和交互策略，构造 [`基础提示`](../../../backend/packages/harness/deerflow/agents/lead_agent/prompt.py#L1145)、[`中间件`](../../../backend/packages/harness/deerflow/agents/lead_agent/agent.py#L500) 和状态 Schema，交给 create_agent。中间件可以改变模型请求、提前返回、检查工具或处理结果。[`stack.py · compose_with_extensions`](../../../backend/packages/harness/deerflow/extensions/stack.py#L134) 还插入扩展。配置修改是否生效要看对象何时创建。
4. 假设模型给出 `ls(path="/mnt/user-data/workspace")`，工具 ID 为 call-1。框架将结构化调用交给工具链，[`tools.py · ls_tool`](../../../backend/packages/harness/deerflow/sandbox/tools.py#L2586) 使用注入的运行身份和沙箱读目录，结果以相同 ID 的 ToolMessage 回到图。下一次模型请求才可能解释这些文件。若权限被拒绝、预算不足或要求澄清，路径改变。详见 [模型工具循环图](core/agent.md) 与 [中间件逐项表](appendices/hooks.md)。

<a id="chat"></a>

## 7　从发送消息到页面收完事件

### 7.1 先看真正送出的请求

[`聊天提交`](../../../frontend/src/core/threads/hooks.ts#L3132) 调用 SDK。[`客户端包装`](../../../frontend/src/core/api/api-client.ts#L486) 在迭代时修正选项。[`选项实现`](../../../frontend/src/core/api/stream-mode.ts#L88) 删除 streamResumable，补入增量模式并去掉 values。[`SDK 基址`](../../../frontend/src/core/config/index.ts#L40) 默认指向 /api/langgraph，[`Nginx`](../../../docker/nginx/nginx.local.conf#L95) 把前缀改成 /api。下例是精简输入，省略认证和界面附加字段。

```http
POST /api/langgraph/threads/th-demo/runs/stream HTTP/1.1
Content-Type: application/json

{"assistant_id":"lead_agent","input":{"messages":[{"role":"user","content":"列出工作区文件"}]},"stream_mode":["messages-tuple","updates","custom"]}
```

线程由 [`threads.py · create_thread`](../../../backend/app/gateway/routers/threads.py#L974) 建立，首次可用 `POST /api/threads` 的 `{"thread_id":"th-demo"}`。已有线程创建流的装饰器明确 require_existing。[`无预建线程的入口`](../../../backend/app/gateway/routers/runs.py) 另有路径。[`run_models.py · RunCreateRequest`](../../../backend/app/gateway/run_models.py#L29) 还接受 checkpoint 或 command 等字段，不能用猜测的选项代替服务端协议。

### 7.2 请求栈在何处交出控制

```mermaid
sequenceDiagram
  participant U as 页面和 SDK
  participant G as Gateway
  participant M as RunManager
  participant W as 后台任务
  participant L as 执行图
  participant B as StreamBridge
  U->>G: 消息和线程
  G->>G: 身份 范围 模型和配置
  G->>M: create_or_reject
  M-->>G: 新记录或复用
  G-)W: 仅新建时 create_task
  G-->>U: 响应头与 Run 地址
  W->>M: try_start
  W->>B: 发布 metadata
  W->>L: 装配后 astream
  loop 模型或工具回合
    L-->>W: 消息与状态变化
    W->>B: 按 run_id 发布
    B-->>G: sse_consumer 订阅取得事件
    G-->>U: SSE 帧
  end
  W->>M: 写入终态
  W->>B: 结束流
  B-->>G: 结束信号
  G-->>U: end
```

图画正常新建路径。响应端和后台端并发，实际调度不保证先收到头再执行第一步。拒绝、已存在记录和断线分支见下表。

|步骤|点开两端看什么|
|---|---|
|① 接入|[`auth_middleware.py · dispatch`](../../../backend/app/gateway/auth_middleware.py#L92) 建立身份，[`authz.py · require_permission`](../../../backend/app/gateway/authz.py#L958) 验动作与归属。[`thread_runs.py · stream_run`](../../../backend/app/gateway/routers/thread_runs.py#L982) 从应用状态取桥和管理器，调用 [`services.py · start_run`](../../../backend/app/gateway/services.py#L1914)|
|② 构造本轮环境|[`services.py · normalize_input`](../../../backend/app/gateway/services.py#L565) 归一化，[`services.py · build_run_config`](../../../backend/app/gateway/services.py#L1093) 限制运行参数，按需选 checkpoint、知识范围、项目和模型。真实身份优先，外部提供的内部标记会被清理|
|③ 接纳|[`manager.py · create_or_reject`](../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1562) → [`manager.py · _admit_thread_operation`](../../../backend/packages/harness/deerflow/runtime/runs/manager.py#L1638)。可通过 [`services.py · admit_extension_policies`](../../../backend/app/gateway/services.py#L2484) 读取策略。默认忙线程拒绝。幂等重试复用前仍要比较请求与意图，差异可返回 409|
|④ 切换协程|[`record.task = asyncio.create_task(worker)`](../../../backend/app/gateway/services.py#L2637) 把 scoped_run_after_metadata 放入事件循环。这是新 Run 的主任务创建点。复用记录提前返回，既不启动第二个模型循环，也不重复申请同一任务|
|⑤ 真正启动|[`services.py · run_after_metadata`](../../../backend/app/gateway/services.py#L2302) 内并发处理线程元数据和中止信号，执行 committed 等准备，再到 [`worker.py · run_agent`](../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L993)。等先前收尾、try_start，取得执行权后才发布 metadata|
|⑥ 消费执行图|Worker 绑定运行上下文、调用工厂并提取 graph，[`worker.py · _stream_once`](../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L1527) 迭代 astream。[`worker.py · _publish_stream_item`](../../../backend/packages/harness/deerflow/runtime/runs/worker.py#L3651) 处理发布，[`journal.py · RunJournal`](../../../backend/packages/harness/deerflow/runtime/journal.py#L300) 跟踪回调事件，图的 saver 单独保存状态|
|⑦ 向浏览器返回|[`services.py · sse_consumer`](../../../backend/app/gateway/services.py#L2860) 订阅相同 run_id，[`services.py · format_sse`](../../../backend/app/gateway/services.py#L207) 输出 event、data 和可选 id。前端 [`onMetadataEvent`](../../../frontend/src/core/threads/hooks.ts#L2284)、onUpdateEvent、onCustomEvent 和 onFinish 处理不同信号|
|⑧ 收尾|Worker 检查中止、异常和交付结果，更新状态并清理资源。[`thread_runs.py · get_run`](../../../backend/app/gateway/routers/thread_runs.py#L1246) 返回 RunResponse。线程标题、历史与事件视图可能在不同步骤更新|

### 7.3 怎样判断确实完成

```text
event: metadata
data: {"run_id":"run-1","thread_id":"th-demo"}
id: 1797408000000-0

event: end
data: null

```

帧为示意，省略中间内容。游标格式以 [`内存桥`](../../../backend/packages/harness/deerflow/runtime/stream_bridge/memory.py#L48) 为例。`Content-Location` 给出 `/api/threads/th-demo/runs/run-1`。一看流有没有正常终止。二看该 Run 的 status 是 success、error 还是 interrupted 等。三看目标证据。文件能否下载、查询返回了多少行、工单是否已写入都要各查各的结果。

- 创建流默认断开取消，本地活跃记录且真正观察到断开等条件成立时才发起。continue 允许继续。观察既有流的 join 断开不会替原创建者取消。[`thread_runs.py · cancel_run`](../../../backend/app/gateway/routers/thread_runs.py#L1258) 可显式提出取消。
- [`thread_runs.py · join_existing_run_stream`](../../../backend/app/gateway/routers/thread_runs.py#L1447) 用已有 Run 继续观察。窗口不完整时 [`services.py · sse_consumer`](../../../backend/app/gateway/services.py#L2860) 可以发 gap。[`客户端恢复`](../../../frontend/src/core/api/api-client.ts#L360) 读取 durable state 再续接。重建图状态和重做外部操作有不同后果。
- [`clarification_middleware.py · _handle_clarification`](../../../backend/packages/harness/deerflow/agents/middlewares/clarification_middleware.py#L580) 能结束本轮并留问题给用户。业务确认使用专门的中断和操作记录。自动执行模式不会跳过资源授权和写确认。继续读 [逐断点教程](walkthroughs/chat.md) 和 [状态图及并发](core/runtime.md)。

<a id="business"></a>

## 8　完整案例，查询我负责的未关闭工单

沿用 u-demo 与 th-demo。假设企业已有配置完成的工单接口，可将当前用户映射到源系统员工。两个字段 owner 与 status、工单 T-17 假定来自这个合同。仓库提供通用连接机制，没有把假设的客户接口当作内置接口。

**先把业务放进进程。** [`app.py · create_app`](../../../backend/app/gateway/app.py#L991) 读取 plugins，[`loader.py · load_extensions`](../../../backend/packages/harness/deerflow/extensions/loader.py#L152) 导入 `app.aiwp.extension:install`。[`extension.py · install`](../../../backend/app/aiwp/extension.py#L7) 把 business_center 的配置交给 [`extension.py · install`](../../../backend/app/aiwp/business/extension.py#L12)。启用后包含业务服务、HTTP 路由、准入和工具贡献。服务通过 [`gateway.py · start_services`](../../../backend/packages/harness/deerflow/extensions/gateway.py#L579) 取得宿主依赖。业务持久化走 [`database.py`](../../../backend/app/aiwp/persistence/database.py) 的独立迁移链。

**让员工真正有权查。** [`service.py · start`](../../../backend/app/aiwp/business/service.py#L121) 要求 PostgreSQL 和可用会话工厂。采用 [`router.py · actor_id`](../../../backend/app/aiwp/business/router.py#L102) 的管理请求需要有效登录会话和匹配的 X-Expected-User-Id。管理者配置系统和连接，建 HTTP 操作或选择性导入 OpenAPI，经 [`router.py · derive_tool`](../../../backend/app/aiwp/business/router.py#L299) 形成能力。[`router.py · publish`](../../../backend/app/aiwp/business/router.py#L477) 发布版本，[`router.py · grants`](../../../backend/app/aiwp/business/router.py#L418) 配置授权。连接若需要个人授权还要完成相应绑定。`GET /api/aiwp/v1/business/available-capabilities` 查看目录，不会执行工单查询。

**将目录变成本轮工具。** 提交聊天后，[`runtime.py · prepare`](../../../backend/app/aiwp/business/runtime.py#L194) 对合适的身份构建本轮能力。[`runtime.py · _scope`](../../../backend/app/aiwp/business/runtime.py#L95) 获取可用版本，模型可在 tool_search 输入业务词。[`search.py · search_and_load`](../../../backend/app/aiwp/business/search.py#L60) 处理候选，[`runtime.py · _prepare`](../../../backend/app/aiwp/business/runtime.py#L327) 将允许的输入合同加入下一轮请求。即使同一条助手消息猜到了工具名，刚加载就调用也有拒绝分支。

**发出读请求。** 假设模型提出 `{"owner":"me","status":"open"}`。[`runtime.py · awrap_tool_call`](../../../backend/app/aiwp/business/runtime.py#L517) 核实可见工具、当前版本、调用预算与范围。[`service.py · read`](../../../backend/app/aiwp/business/service.py#L684) 取得 invocation、检查执行重放，派发前再查连接与凭据。[`sources.py · read`](../../../backend/app/aiwp/business/sources.py#L315) 的 REST 分支走 [`transport.py · request`](../../../backend/app/aiwp/business/transport.py#L192)，MCP 另有协议，自定义连接器另走 connectors.read。员工无权、版本被替换或缺凭据都可能在得到数据前停止。

**把结果交还。** 假设适配器返回一条 T-17。[`service.py · record_read`](../../../backend/app/aiwp/business/service.py#L835) 保存执行与摘要，工具消息携带 execution_id、行预览、完整性和覆盖范围。普通线程还可登记可下载成果。模型据此回答，页面从前述流读取。核对 [`router.py · execution`](../../../backend/app/aiwp/business/router.py#L582)，若有截断就不能把一条预览写成“总共只有一条”。实际可读的跨用户测试是 [`test_aiwp_business_postgres.py · test_manage_publish_read_and_export_across_users`](../../../backend/tests/test_aiwp_business_postgres.py#L569)。

**下一句要求转派会怎样？** 真正写入走 [`service.py · propose_guarded`](../../../backend/app/aiwp/business/service.py#L1036) 冻结提议、[`runtime.py · pause_for_confirmation`](../../../backend/app/aiwp/business/runtime.py#L52) 暂停、[`router.py · thread_decision`](../../../backend/app/aiwp/business/router.py#L611) 绑定用户决定、[`operations.py · claim_dispatch`](../../../backend/app/aiwp/business/operations.py#L630) 竞争派发和 [`operations.py · finish`](../../../backend/app/aiwp/business/operations.py#L666) 保存结果。源系统超时可能留下待核验或未知结果。禁止仅凭流结束或模型回复宣布转派成功。图解与重放见 [连续两轮工单](walkthroughs/tickets.md)。

<a id="debug"></a>

## 9　重启后还剩什么，出错去哪里查

Run 记录回答“执行过吗”，Checkpoint 回答“图走到哪”，Run Event 回答“过程中记录了什么”，StreamBridge 回答“还能实时续读吗”。数据库行、JSONL、文件和长期记忆取决于各自后端和保留策略。进程内任务、连接池和内存桥不能靠重启恢复。[`__init__.py · make_run_event_store`](../../../backend/packages/harness/deerflow/runtime/events/store/__init__.py#L5) 在 db 没有会话工厂时也可能退回内存。详情见 [存储与恢复](core/storage.md)。

|症状|先看|接着判断|
|---|---|---|
|接口可访问却看不到工具|[`extension.py · install`](../../../backend/app/aiwp/extension.py#L7) 的条件和 [`tools.py · get_available_tools`](../../../backend/packages/harness/deerflow/tools/tools.py#L102)|是否贡献、授权、被当前画像或延迟过滤移除|
|看得到但调用失败|[`runtime.py · awrap_tool_call`](../../../backend/app/aiwp/business/runtime.py#L517)、[`service.py · invocation`](../../../backend/app/aiwp/business/service.py#L637)|版本、loaded_from、用户授权、连接和凭据是否在运行中变化|
|对话有回复但工单没变|[`operations.py · get`](../../../backend/app/aiwp/business/operations.py#L376)|有无提议、确认、派发、回执和核验，未知结果先对账|
|流断了仍执行|[`services.py · sse_consumer`](../../../backend/app/gateway/services.py#L2860)|创建还是观察、是否 continue、是否跨 Worker、Run 是否仍活跃|
|有会话却找不到历史|[`threads.py · get_thread_state`](../../../backend/app/gateway/routers/threads.py#L1624) 与 [`thread_runs.py · list_thread_messages_page`](../../../backend/app/gateway/routers/thread_runs.py#L1599)|检查 owner、分支、游标、saver 以及事件存储是否重置|
|知识库有资料无引用|[`runtime.py · prepare`](../../../backend/app/aiwp/knowledge_center/runtime.py#L169)、[`jobs.py · publish`](../../../backend/app/aiwp/knowledge_center/jobs.py#L238)|范围、实例、索引就绪、实际命中、授权和引用复验|
|SQL 在控制台能跑却在分析中失败|[`admission.py · _prepare`](../../../backend/app/aiwp/data_agent/admission.py#L52) → [`query_policy.py · validate`](../../../backend/app/aiwp/data_agent/query_policy.py#L33)|检查绑定修订、对象可见性、隐藏列、预算和业务说明|
|助手给出路径但文件不存在|[`present_file_tool.py · present_file_tool`](../../../backend/packages/harness/deerflow/tools/builtins/present_file_tool.py#L91)|比对实际 outputs、当前线程挂载和下载授权|
|定时任务未收到结果|[`service.py · dispatch_task`](../../../backend/app/scheduler/service.py#L479) 和 [`notification_delivery.py · _deliver`](../../../backend/app/scheduler/notification_delivery.py#L240)|区分未触发、排队、执行失败和投递失败|

<a id="index"></a>

## 10　按开发任务查分册

### 核心机制

[Gateway 与普通查询](core/gateway.md) · [配置与数据寿命](core/storage.md) · [主 Agent 与工具循环](core/agent.md) · [Runtime、并发与重连](core/runtime.md) · [扩展契约与宿主注入](core/extensions.md)

### 业务地图

|你要处理的需求|主要分册|从这里接回运行链|
|---|---|---|
|员工、管理员、会话、角色与资源隔离|[身份与权限](modules/identity.md)|AuthMiddleware、require_permission|
|模型连接、个人密钥、默认模型、视觉|[模型管理](modules/models.md)|prepare_run_model|
|助手定义、项目、会话、历史、摘要与长期偏好|[会话和记忆](modules/conversation.md)|resolve_project_context、ThreadState|
|工具、技能、MCP、OAuth、外部集成|[工具与连接](modules/tools.md)|get_available_tools 与个人 MCP 复验|
|文件上传、沙箱、工作区与成果|[文件交付](modules/files.md)|ThreadUploadIngestionService、present_files|
|企业 HTTP、远程 MCP、连接器、读写授权、报告|[业务连接中心](modules/business.md)|BusinessAdmission、BusinessTools、Operations|
|知识库、检索与引用|[知识中心](modules/knowledge.md)|KnowledgeFirst 与 KnowledgeTools|
|数据库连接、目录、只读查询与取消|[数据源](modules/sources.md)|DataSourceService.submit|
|业务口径、版本、编译、召回与反馈|[语义](modules/semantic.md)|freeze_run_contexts、retrieve_for_run|
|分析绑定、业务资料、SQL、结果与导出|[Data Agent](modules/data-agent.md)|DataRunAdmission、query_data_source|
|网页导航、站点凭据、Live 交接|[浏览器治理](modules/browser.md)|BrowserHandoffMiddleware|
|岗位、团队、审批、返工和学习|[智能组织](modules/organization.md)|OrganizationGatewayHost.dispatch|
|委派、批次、MCP 长任务|[后台执行](modules/background.md)|执行注册表、两类持久仓储|
|周期计划和结果通知|[调度与投递](modules/scheduler.md)|launch_scheduled_thread_run|
|渠道、连接和 Webhook|[渠道](modules/channels.md)|ChannelManager|
|日志、追踪、反馈、指标和运营查询|[观测](modules/observability.md)|RunJournal、MetricsStore|

### 跟读与速查

[聊天断点](walkthroughs/chat.md) · [查工单和转派](walkthroughs/tickets.md) · [供应商与制度](walkthroughs/supplier.md) · [销售表报告](walkthroughs/files.md) · [数据库分析](walkthroughs/database.md) · [周一汇总](walkthroughs/schedule.md) · [新增只读能力](walkthroughs/change.md)

[术语与 Spring 对照](appendices/glossary.md) · [接口全表](appendices/http.md) · [表与迁移](appendices/data.md) · [中间件钩子](appendices/hooks.md) · [后台入口和测试](appendices/entrypoints.md) · [源码覆盖清单](appendices/coverage.md) · [核对记录与证据边界](appendices/verification.md)
