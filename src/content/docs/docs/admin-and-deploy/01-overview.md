---
title: 平台管理、模型连接与私有部署概览
description: 覆盖模型连接治理、用户与部门管理、浏览器治理、私有化 Docker Compose 部署与 Python Extension 扩展规范。
sidebar:
  order: 1
---

本章节面向平台管理员与运维工程师，覆盖模型治理、组织人员权限、安全运维及企业私有化部署。

## 核心主题

- **模型连接与凭据治理（`/workspace/models`）**：纳管私有与共享模型连接（DeepSeek、阿里云百炼、智谱 GLM、Kimi、OpenAI 兼容网关），支持连接探测、模型发现与能力来源标注（厂商声明 / 官方目录 / 能力实测）、密钥轮换、停用连接与紧急撤销。
- **用户与组织架构（`/workspace/admin/users`、`/workspace/admin/org-units`）**：维护企业用户账号、角色、部门与业务组归属。
- **浏览器治理（`/workspace/admin/browser-use`）**：管理受控浏览器访问策略与审计配置。
- **私有化部署与运维**：基于 Nginx + FastAPI Gateway + Next.js Standalone + PostgreSQL + Redis + Shared OpenSandbox 的单机/私有云部署、升级脚本与日志排查指南。
- **Python Extension 扩展开发**：通过受控扩展契约贡献中间件、路由、数据源适配器与 IM 通道。

> 本章节的逐页操作说明与运维命令清单正在整理完善中。
