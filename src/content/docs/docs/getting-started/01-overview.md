---
title: 平台总览
description: 了解 IntegerAI（AIWP）企业级 AI 业务中台的定位、核心模块架构与服务端强约束治理原则。
sidebar:
  order: 1
---

IntegerAI（Autonomous AI Work Platform，简称 AIWP）是面向企业私有化部署的 AI 业务中台。它将企业既有的业务系统 API、企业知识库、关系型只读数据库、多供应商模型和跨岗位协作流统一纳入 `aiwp-harness`，让员工和数字岗位在明确的权限边界内完成查询、分析、协作以及经确认的业务执行。

![IntegerAI 员工工作台首页](../images/getting-started/workspace-home.png)

## 平台六大核心能力

| 能力域 | 主入口路由 | 核心职责 |
| --- | --- | --- |
| **员工工作台** | `/workspace`、`/workspace/chats` | 统一自然语言入口，支持自动/协作对话模式、文件分析、沙箱产物导出、定时任务与个人智能体 |
| **企业知识中心** | `/workspace/knowledge` | 部门级制度/合同知识库维护、文档索引、成员权限隔离、检索调试与原文权限实时复核 |
| **数据源分析** | `/workspace/data-sources` | 支持 PostgreSQL、MySQL、Oracle 与 SQLite，支持数据源可见表控制、敏感列隐藏与版本化业务语义层 |
| **业务系统连接中心** | `/workspace/admin/business-systems` | 支持业务系统手工 REST、选择性 OpenAPI 3.1、远程 HTTP MCP 与 Custom Connector，发布版本化读写能力并强制写护栏 |
| **智能组织空间** | `/org` | 独立的多岗位数字团队空间，支持串行阶段把关、并行调研汇总、单步定向返工、Token 预算护栏与组织 Skill 沉淀 |
| **模型与平台治理** | `/workspace/models`、`/workspace/admin/*` | 多供应商模型接入与紧急撤销、用户与组织架构管理、浏览器访问治理、私有化部署与 Python 扩展 |

## 五项不可绕过的治理原则

1. **三权分离（启用 / 授权 / 确认）**：系统管理员负责接入系统并发布版本化能力，管理员或业务管理员控制调用权限，任何业务写操作都由操作人本人确认，或按策略升级至跨人审批。
2. **对话模式不豁免业务门禁**：无论是对话中的 `自动执行` 还是 `协作模式`，都不会跳过业务系统的服务端权限校验、提案冻结、确认或审批步骤。
3. **只读默认、写入受控**：业务查询默认直接执行并记录审计；受控写入限定为单条记录变更，执行前先冻结参数快照（含有效期与防重放校验），调用时携带 `Idempotency-Key`，超时后强制 `do_not_retry=true` 禁止自动重发。
4. **真实身份端到端透传**：知识库检索权限、个人 OAuth 2.0 授权、每用户静态请求头凭据和审批人身份均绑定真实登录账号，不通过共享账号代为越权执行。
5. **私有化部署与插件扩展**：核心数据、模型凭据密文和执行沙箱均部署在企业私有环境中；企业定制能力优先通过受控 Python Extension 扩展契约接入，避免把业务代码直接写进核心仓库。

## 推荐下一步阅读

- [登录、首次初始化与角色权限](/docs/getting-started/02-login-and-roles/)
- [10 分钟端到端闭环指引](/docs/getting-started/03-quickstart-loop/)
- [业务系统连接中心总览](/docs/business-systems/01-overview/)
