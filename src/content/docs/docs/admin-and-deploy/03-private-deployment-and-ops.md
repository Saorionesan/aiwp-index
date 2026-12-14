---
title: 企业私有化部署与运维指南
description: 基于 V4 预构建镜像、Docker Compose、Shared OpenSandbox 与 aiwp.sh 运维脚本的 Linux 单机私有化部署、升级、回退与故障排查手册。
sidebar:
  order: 3
---

IntegerAI 采用单企业私有化部署。生产环境直接运行预构建镜像，宿主机无需安装 Node.js、Python、pnpm，也不需要上传源码。

## 1. V4 推荐服务拓扑

| 组件 | 推荐端口 / 形态 | 角色说明 |
| --- | --- | --- |
| **Nginx（独立部署）** | `443` / `2026` | 统一 HTTPS / 反向代理入口，转发 `/api/*`（含 `/api/langgraph/*`）与前端静态资源；**严禁对 SSE 流式接口开启缓冲或压缩** |
| **Gateway 容器** | `127.0.0.1:8001`（单 Worker） | FastAPI Gateway + 嵌入式 LangGraph 兼容运行时，采用 Linux `host` 网络（如需内网直连可显式设 `APP_BIND_HOST=0.0.0.0` 并配合安全组限流） |
| **Frontend 容器** | `127.0.0.1:3000` | Next.js Standalone 生产镜像（`node server.js`），与 Gateway 同处应用 Compose |
| **PostgreSQL & Redis（独立）** | `127.0.0.1:5432` / `6379` | 持久化业务数据、迁移版本表与 Redis Streams 实时流桥接（启用语义层混合检索需安装支持 HNSW 的 `pgvector` 扩展） |
| **Shared OpenSandbox（独立）** | `127.0.0.1:18090` | 独立控制面与受隔离沙箱执行运行时（承载数据分析、产物导出与受管浏览器） |

### 标准宿主机目录结构

```text
/opt/aiwp/
├── app/
│   ├── aiwp.sh                     # POSIX sh 运维脚本（start/restart/stop/update）
│   ├── .env                        # 必填环境变量（chmod 600，勿 source）
│   ├── config.yaml                 # 主应用配置（PostgreSQL/Redis/插件/沙箱）
│   ├── extensions_config.json      # 运行时 MCP 与技能开关配置
│   ├── skills/public/...           # 随版本交付的公共技能包
│   └── docker/docker-compose.yml   # V4 应用 Compose（仅管理 gateway & frontend）
├── data/                           # AIWP_HOME 应用持久化数据与组织成果
├── data-sources/
│   ├── sqlite/                     # 上传的 SQLite 分析文件（不与沙箱共享卷混放）
│   └── results/                    # 数据源分析结果缓存
├── sandbox/shared-opensandbox/
│   ├── user-data/                  # 线程工作区挂载根
│   ├── skills/                     # 沙箱只读技能挂载
│   ├── runtime/                    # 运行时挂载
│   └── control/                    # 仅 Gateway 使用的控制状态目录
├── logs/
│   ├── gateway/gateway.log         # 后端宿主日志文件
│   └── frontend/frontend.log       # 前端宿主日志文件
└── backups/
```

## 2. 核心配置要点

### 2.1 `.env` 关键变量（示例已脱敏）

```dotenv
AIWP_IMAGE_PREFIX=registry.example.com/aiwp
AIWP_IMAGE_TAG=V4_RELEASE_YYYYMMDDHHMMSS
AIWP_SHARED_OPENSANDBOX_IMAGE=registry.example.com/aiwp/shared-opensandbox-runtime@sha256:<digest>

APP_BIND_HOST=127.0.0.1
FRONTEND_PORT=3000
GATEWAY_PORT=8001

AIWP_HOME=/opt/aiwp/data
AIWP_CONFIG_PATH=/opt/aiwp/app/config.yaml
AIWP_EXTENSIONS_CONFIG_PATH=/opt/aiwp/app/extensions_config.json
AIWP_SKILLS_PATH=/opt/aiwp/app/skills
AIWP_HOST_THREAD_DATA_ROOT=/opt/aiwp/sandbox/shared-opensandbox/user-data

OPEN_SANDBOX_DOMAIN=127.0.0.1:18090
OPEN_SANDBOX_API_KEY=<opensandbox-api-key>
AIWP_SHARED_EXECD_ACCESS_TOKEN=<execd-token>
AIWP_BROWSER_CONTROL_SIGNING_KEY=<base64-32-bytes-key>

DATABASE_URL=postgresql://user:pass@127.0.0.1:5432/aiwp
AIWP_STREAM_BRIDGE_REDIS_URL=redis://127.0.0.1:6379/0
AUTH_JWT_SECRET=<jwt-secret>
AIWP_MODEL_MASTER_KEY=<master-key>
AIWP_INTERNAL_AUTH_TOKEN=<internal-token>
GATEWAY_CORS_ORIGINS=https://aiwp.example.com
```

> **安全与升级注意**：
> - 务必执行 `chmod 600 /opt/aiwp/app/.env`，**不要执行 `source .env`**，统一交由 Compose 解析。
> - 升级时必须保留原有的 `DATABASE_URL`、`AUTH_JWT_SECRET`、`AIWP_MODEL_MASTER_KEY` 与 `AIWP_HOST_THREAD_DATA_ROOT`，切勿随意更换模型主密钥导致既有密文不可解密。

### 2.2 `config.yaml` 后端存储声明

确保主配置文件中已显式选择 PostgreSQL 与 Redis，而不是停留在内存模式：

```yaml
database:
  backend: postgres
  postgres_url: $DATABASE_URL
  postgres_schema: work_platform

stream_bridge:
  type: redis
  redis_url: $AIWP_STREAM_BRIDGE_REDIS_URL
```

### 2.3 Data Agent V2 与语义层配置（可选启用）

启用数据分析（`data_sources.agent.enabled: true`）后，**Data Agent V2 执行模式默认开启**（如需关闭或调整单 Run 预算，在 `data_sources.agent.v2` 下覆盖配置）。如需同时启用 [Data Agent 语义层治理](/docs/data-analysis/03-semantic-layer/)，请满足两项前提：

1. **PostgreSQL 控制库就绪**：完成 AIWP 控制库迁移，并安装支持 HNSW 的 `vector`（`pgvector`）扩展，确保迁移与运行数据库角色具备扩展 Schema 与类型的 `USAGE` 权限（未装 `pgvector` 时语义层仍可运行，但在线检索会停留在词法模式）。
2. **合并语义层配置**：在 `config.yaml` 现有 AIWP 扩展的 `config` 段中合并以下配置（不要重复声明扩展），保存后重启或更新 Gateway 生效：

```yaml
data_sources:
  execution_retention_days: 7      # 同步决定历史 SQL 挖掘的最长回溯窗口（调大可解锁 30/90 天）
  agent:
    enabled: true
    max_databases_per_thread: 3    # 单对话最多同时绑定的数据库数（混绑 4 库以上需同步调大）
    v2:
      enabled: true                # 省略时默认开启；设为 false 可退回基础模式
      max_tool_attempts: 24
      max_sql_dispatches: 10
      max_metadata_pages: 12
      run_wall_clock_seconds: 180

semantic:
  enabled: true
  # 两个核心正交治理开关：
  sampling_enabled: true           # 默认开启 Opt-out 智能画像；严禁读取源表行时设为 false
  require_two_person_review: false # 默认单人直发；共享源需双人审批时设为 true
  # 混合检索与编译预算：
  hybrid_retrieval_enabled: true
  # default_embedding_model: <已验证的共享向量模型引用>
  compile_metadata_kb: 96
  compile_model_response_kb: 192
  # 反馈自进化闭环：
  feedback_enabled: true
  feedback_employee_submission_enabled: true
  feedback_mining_enabled: true
  feedback_mining_min_distinct_actors: 1  # 共享源历史挖掘人数门槛，可按需调至 2+
```

### 2.4 旧版 Docker 兼容说明

- 在较早的 Docker Engine（如 Docker 19.03 / API 1.40）上，应用 Compose 中应省略容器级 `platform:` 声明且不要设置 `DOCKER_DEFAULT_PLATFORM`（CI 构建的 `linux/amd64` 镜像可直接运行在原生 `x86_64` 主机上）。
- Compose 中的 `env_file` 统一使用字符串列表写法 `- ../.env`，兼容所有 Compose v2 / v5 独立版本。

## 3. 日常启停、日志与更新脚本（`aiwp.sh`）

所有应用启停与更新操作统一使用 `/opt/aiwp/app/aiwp.sh`（仅管理 `gateway` 与 `frontend` 两个服务，不操作数据库、Redis 或镜像清理）：

| 命令 | 行为说明 |
| --- | --- |
| `sh /opt/aiwp/app/aiwp.sh start` | 按当前 `.env` 与 Compose 启动前后端并等待健康检查通过 |
| `sh /opt/aiwp/app/aiwp.sh restart` | 重启已创建容器并等待健康检查（保持已有容器配置与环境变量不变） |
| `sh /opt/aiwp/app/aiwp.sh stop` | 正常停止前后端容器，保留镜像与挂载数据 |
| `sh /opt/aiwp/app/aiwp.sh update` | 重新加载 `.env` 与 Compose，先拉取两个目标镜像再重建容器并等待健康检查 |

- 默认健康检查超时为 `600` 秒，大版本升级时可按需放大：`AIWP_WAIT_TIMEOUT=900 sh /opt/aiwp/app/aiwp.sh update`。
- 修改 `.env`、镜像标签、Compose 或挂载配置文件后，统一执行 `update`（而非 `restart`）以确保新配置生效。

### 状态检查与日志查看

应用日志直接重定向至宿主机文件，不依赖 `docker-compose logs`：

```bash
# 定义会话诊断函数
dc_aiwp() {
  docker-compose --env-file /opt/aiwp/app/.env -p aiwp-app \
    -f /opt/aiwp/app/docker/docker-compose.yml "$@"
}

# 检查配置、容器状态与本机健康探针
dc_aiwp config -q && dc_aiwp ps -a
curl -sS http://127.0.0.1:8001/health/ready

# 实时查看前后端宿主机日志
tail -F /opt/aiwp/logs/gateway/gateway.log /opt/aiwp/logs/frontend/frontend.log
```

## 4. 升级与回退核心检查清单

1. **升级前备份**：备份 `.env`、`config.yaml`、`docker-compose.yml`、PostgreSQL 数据库（含迁移版本表）、`/opt/aiwp/data` 与组织成果目录。
2. **三件制品成套对齐**：确认 `gateway`、`frontend` 与 `shared-opensandbox-runtime` 来自同一次成功构建，并先将运行镜像预拉至 OpenSandbox 所在 Docker daemon。
3. **排空与停服**：切换 Shared 运行镜像前先排空旧执行容器，再执行 `sh /opt/aiwp/app/aiwp.sh stop`，替换标签与配置后执行 `update`。
4. **上线后验收**：依次检查 `http://127.0.0.1:8001/health/ready`、正式域名登录与流式对话（确认回答逐字流式到达而非末尾一次性蹦出）、模型连接列表、沙箱文件读写与历史组织成果读取。
5. **常见启动异常速查**：
   - **回答最后一次性出现**：检查 Nginx 是否对 `/api/*` 开启了代理缓冲（`proxy_buffering off`）或 Gzip 压缩，以及 Redis Streams 连通性。
   - **`bind source path does not exist`**：先创建 `/opt/aiwp/logs/{gateway,frontend}`、`/opt/aiwp/data-sources/{sqlite,results}` 及 Shared 四个目录。
   - **Gateway 正常但 `/health/ready` 异常**：检查 PostgreSQL/Redis 连通性、AIWP 迁移版本与 `AIWP_MODEL_MASTER_KEY`。
