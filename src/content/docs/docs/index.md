---
title: IntegerAI（AIWP）使用文档中心
description: 企业级 AI 业务中台全模块操作手册、管理员配置指南、私有化部署规范与实测实战案例。
---

欢迎来到 **IntegerAI（AIWP）企业级 AI 业务中台** 官方文档中心。本文档体系基于真实业务系统多轮评测与当前平台源码编写，覆盖从日常员工使用到系统集成、多岗位智能组织编排以及企业私有化部署的全链路操作。

> **文档说明**：全套文档采用标准 Markdown + 相对路径图片编写，原生支持 Astro + Starlight 在线全文检索，同时也支持整体平滑导入语雀或企业内部知识库。当前为简体中文版，站点路由已预留后续英文版扩展结构。

## 按角色快速进入

| 使用角色 | 推荐起点 | 核心目标 |
| --- | --- | --- |
| **首次体验 / 负责人** | [01 · 快速开始](/docs/getting-started/01-overview/) | 理解平台定位、角色权限与 10 分钟端到端闭环 |
| **业务员工 / 分析师** | [02 · 员工工作台](/docs/workspace/01-overview/) | 掌握智能对话、知识中心溯源、受控只读分析、定时出报与业务确认 |
| **系统管理员 / 架构师** | [03 · 业务系统连接中心](/docs/business-systems/01-overview/) | 纳管 REST / OpenAPI / HTTP MCP 接口、配置写护栏、授权与跨人审批 |
| **业务主管 / 流程负责** | [04 · 智能组织空间 `/org`](/docs/org-space/01-overview/) | 编排多岗位数字团队、设置阶段把关、控制 Token 预算与沉淀 Skill |
| **平台运维 / 管理员** | [05 · 平台管理与私有部署](/docs/admin-and-deploy/01-models-and-credentials/) | 纳管模型连接与紧急撤销、维护用户与部门、私有化 Docker Compose 部署 |
| **实战落地 / 排障** | [06 · 实测场景手册与 FAQ](/docs/playbooks/01-overview/) | 复现四大真实端到端闭环案例，排查 `409` / `412` / 超时核验等常见问题 |

## 全站文档目录索引

### 01 · 快速开始
- [平台总览与核心治理原则](/docs/getting-started/01-overview/)
- [登录、首次初始化与角色权限](/docs/getting-started/02-login-and-roles/)
- [10 分钟端到端闭环指引](/docs/getting-started/03-quickstart-loop/)

### 02 · 员工工作台
- [员工工作台、智能对话与协作模式](/docs/workspace/01-overview/)
- [企业知识中心：维护、权限与原文溯源](/docs/workspace/02-knowledge-center/)
- [受控数据源分析](/docs/workspace/03-data-sources/)
- [业务中心（我的业务活动）](/docs/workspace/04-business-activity/)
- [定时任务、个人智能体与能力中心](/docs/workspace/05-schedules-agents-capabilities/)

### 03 · 业务系统连接中心
- [业务系统连接中心总览](/docs/business-systems/01-overview/)
- [连接接入：REST、OpenAPI、MCP 与 Connector](/docs/business-systems/02-connections-and-protocols/)
- [业务能力（Tool）发布与写入护栏](/docs/business-systems/03-tools-and-write-guardrails/)
- [成员授权、提案冻结确认与跨人审批](/docs/business-systems/04-grants-and-approvals/)
- [全链路执行审计与超时人工核验](/docs/business-systems/05-execution-audit-and-reconciliation/)

### 04 · 智能组织空间 `/org`
- [智能组织空间 `/org` 总览](/docs/org-space/01-overview/)
- [数字岗位、协作团队与 Token 预算护栏](/docs/org-space/02-roles-and-teams/)
- [任务执行、阶段把关、单步返工与最终采纳](/docs/org-space/03-tasks-gates-and-rework/)
- [复盘与进化：效能看板与组织 Skill 发布](/docs/org-space/04-insights-and-skill-evolution/)

### 05 · 平台管理与私有部署
- [模型供应商接入与凭据治理](/docs/admin-and-deploy/01-models-and-credentials/)
- [用户管理、部门与业务组、浏览器治理](/docs/admin-and-deploy/02-users-org-units-and-browser/)
- [企业私有化部署与运维指南](/docs/admin-and-deploy/03-private-deployment-and-ops/)
- [Python Extension 扩展契约与受控管理](/docs/admin-and-deploy/04-python-extensions/)

### 06 · 实测场景手册与 FAQ
- [实测闭环全景与验收口径说明](/docs/playbooks/01-overview/)
- [四大实测端到端业务闭环手册](/docs/playbooks/02-end-to-end-playbooks/)
- [安全护栏与高频故障排查 FAQ](/docs/playbooks/03-troubleshooting-and-faq/)
