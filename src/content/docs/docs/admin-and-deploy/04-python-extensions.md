---
title: Python Extension 扩展契约与受控管理
description: 了解 IntegerAI 的「扩展优先」架构边界、八大官方扩展贡献点，以及通过 deerflow extensions CLI 安全安装和升级受管扩展的规范。
sidebar:
  order: 4
---

IntegerAI 遵循 **扩展优先（Extension-First）** 原则：核心仓库保持通用、克制、易升级；企业专属中间件、数据源适配器、自定义审批钩子、网关路由或消息通道，均推荐以标准 **Python Extension** 扩展包形态交付，而非直接侵入修改核心代码。

## 1. 安全边界：`config.yaml -> plugins:`

- 扩展加载声明严格放在运维受控的 `config.yaml` 顶层 `plugins:` 列表中，**绝不放在可通过 Gateway API 动态写入的 `extensions_config.json` 中**。
- 扩展构建钩子与运行时代码均以 Gateway 权限执行，因此只应安装来自企业内部或完全受信任源的扩展包。
- 扩展仅在 Gateway 启动时按确定顺序加载；任何安装、升级、启用、停用或移除操作完成后，都**必须重启 Gateway** 方可生效。

## 2. 公共契约包与八大贡献点

所有第三方扩展依赖轻量的公共契约包 `deerflow-extension-api`（导入路径 `deerflow_extension_api.*`），并在 `pyproject.toml` 中声明一个 `deerflow.extensions` 入口点，例如：

```toml
[project.entry-points."deerflow.extensions"]
my_enterprise_ext = "my_enterprise_ext:install"
```

扩展入口函数 `install(registry, config)` 可向平台注册以下八类受控贡献：

1. **Middleware 贡献者**：按声明顺序和语义挂载位（`MODEL_LOGICAL`、`MODEL_PHYSICAL`、`TOOL_VISIBLE` 等）观测或拦截模型与工具请求（不放宽宿主工具/Skill 授权）。
2. **Task-Lifecycle 贡献者**：响应任务生命周期与持久化钩子。
3. **Run-Admission 策略（`registry.run_admission`）**：Fail-closed 的前置准入校验与不可变运行策略注入。
4. **System-Model-Call / Agent-Assembly / Context-Compaction 观察者**：观测系统模型调用、智能体装配与上下文压缩。
5. **Gateway-Lifetime 服务**：随 Gateway 生命周期启停的后台连接池或协程服务（支持声明 `stop_timeout_seconds`）。
6. **Eager FastAPI 路由**：注册企业专属业务 REST API（遵循 `/api/aiwp/v1` 命名规范）。
7. **受管浏览器运行时解析器（`registry.browser_runtime`）**：为 V4 原生 CDP 浏览器会话提供隔离租约与签名命令控制。
8. **实验性全栈插件（`registry.plugin()`）**：同时贡献后端能力与受控前端扩展界面。

## 3. 运维管理命令（`deerflow extensions`）

平台提供带事务回滚、跨进程锁与依赖锁审计（`uv.lock`）的标准管理命令行，以及仓库根目录的 `make extension-*` 便捷封装：

```bash
# 安装并启用受信本地目录快照或公开 HTTPS Git / 索引包
make extension-install SOURCE=/abs/path/to/my-extension

# 升级已安装扩展，自动保留原有的 config / enabled / required 配置
make extension-upgrade SOURCE=/abs/path/to/my-extension

# 查看已配置的 Python 扩展列表
make extension-list

# 启用 / 停用（保留私有配置，重启 Gateway 后生效）
make extension-enable NAME=my_enterprise_ext
make extension-disable NAME=my_enterprise_ext

# 彻底移除包声明、配置条目与本地受管快照
make extension-remove NAME=my_enterprise_ext
```

### 生产构建与锁文件纪律

- 本地目录安装会自动制作可复现快照至 `backend/extensions/sources/<distribution>/`（拒绝符号链接、凭据文件、SSH Git URL 与本地 wheel `file://` 引用），确保后续 Docker 镜像构建完全离线/锁定可复现。
- 生产容器启动统一使用 `uv run --no-sync`，**启动阶段绝不联网解析或临时下载扩展依赖**；变更扩展集合后需重新构建并发布 Gateway 镜像。
- 默认写入 `required: false`（加载失败时 fail-open 并输出归因诊断）；仅当扩展为强依赖底座（如核心认证或业务主链）时，再显式指定 `required: true`（加载失败将中止 Gateway 启动）。
