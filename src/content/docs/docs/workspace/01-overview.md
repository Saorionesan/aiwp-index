---
title: 员工工作台概览
description: 全面了解 /workspace 下的智能对话、企业知识中心、受控数据源、定时任务、能力中心与我的业务活动。
sidebar:
  order: 1
---

员工工作台（`/workspace`）是企业成员日常使用 IntegerAI 的主入口，提供统一对话交互与多项受控业务工具能力。

## 核心子模块

| 模块 | 前端路径 | 核心能力 |
| --- | --- | --- |
| **智能对话与项目** | `/workspace/chats`、`/workspace/projects` | 支持多轮对话、附件分析、协作模式切换、沙箱产物导出与项目归档 |
| **企业知识中心** | `/workspace/knowledge` | 按部门维护知识库与文档切片、支持范围限定检索、多轮定向补查与原文权限复核 |
| **受控数据源分析** | `/workspace/data-sources` | 连接只读 PostgreSQL / MySQL / Oracle / SQLite，配置可见表、敏感列隐藏与业务口径 |
| **我的业务活动** | `/workspace/business-activity` | 集中查看用户 OAuth 授权状态、待确认写提案、待我审批事项、超时待核验记录与执行回执 |
| **定时任务** | `/workspace/scheduled-tasks` | 配置非交互式周期汇报与固定分析出报任务，支持并发排队与单次启停 |
| **智能体与能力中心** | `/workspace/agents`、`/workspace/capabilities` | 管理个人与组织发布的专职智能体、已发布 Skill 与工具能力目录 |

> 本章节各子模块的详细图文操作手册正在结合实测截图逐篇补充。
