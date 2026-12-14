---
title: IntegerAI（AIWP）使用文档
description: AI 业务中台全模块操作手册、数据分析与语义层指南、私有化部署规范与实测实战案例。
---

IntegerAI（AIWP）AI 业务中台使用文档基于真实业务系统多轮评测与平台源码编写，涵盖日常工作台使用、数据分析与语义层治理、业务系统集成、多岗位智能组织编排和企业私有化部署。

<div class="ia-hub-grid">
  <a class="ia-hub-card" href="/docs/getting-started/01-overview/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">01 · QUICKSTART</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">快速开始</div>
    <div class="ia-hub-card-desc">平台定位、五项治理原则、角色权限体系，以及 10 分钟跑通首条受控写闭环。</div>
  </a>

  <a class="ia-hub-card" href="/docs/workspace/01-overview/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">02 · WORKSPACE</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">员工工作台</div>
    <div class="ia-hub-card-desc">智能对话模式、企业知识中心溯源、业务中心、定时任务与个人能力中心。</div>
  </a>

  <a class="ia-hub-card" href="/docs/data-analysis/01-quickstart/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">03 · DATA ANALYSIS</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">数据分析</div>
    <div class="ia-hub-card-desc">5 分钟快速上手、多引擎数据源接入、语义层 AI 编译与反馈闭环，以及 50 题 SQL 实测报告。</div>
  </a>

  <a class="ia-hub-card" href="/docs/business-systems/01-overview/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">04 · SYSTEMS</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">业务系统连接中心</div>
    <div class="ia-hub-card-desc">REST / OpenAPI 3.1 / HTTP MCP（OAuth）接入、写入护栏、授权、跨人审批与审计。</div>
  </a>

  <a class="ia-hub-card" href="/docs/org-space/01-overview/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">05 · ORG SPACE</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">智能组织空间 /org</div>
    <div class="ia-hub-card-desc">数字岗位、阶段把关与并行团队、单步返工、Token 预算护栏与组织 Skill 自进化。</div>
  </a>

  <a class="ia-hub-card" href="/docs/admin-and-deploy/01-models-and-credentials/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">06 · ADMIN &amp; OPS</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">平台管理与私有部署</div>
    <div class="ia-hub-card-desc">模型连接与紧急撤销、用户与部门、浏览器治理、Docker 私有部署与 Python 扩展。</div>
  </a>

  <a class="ia-hub-card" href="/docs/playbooks/01-overview/">
    <div class="ia-hub-card-top">
      <span class="ia-hub-badge">07 · PLAYBOOKS</span>
      <span class="ia-hub-arrow">→</span>
    </div>
    <div class="ia-hub-card-title">实测场景手册与 FAQ</div>
    <div class="ia-hub-card-desc">四大端到端真实闭环脚本，以及 409 / 412 / 超时禁重发等高频排障指引。</div>
  </a>
</div>

## 按角色快速进入

| 使用角色 | 推荐起点 | 核心目标 |
| --- | --- | --- |
| **首次体验** | [01 · 快速开始](/docs/getting-started/01-overview/) | 理解平台定位、角色权限与 10 分钟端到端闭环 |
| **业务员工** | [02 · 员工工作台](/docs/workspace/01-overview/) | 掌握智能对话、知识中心溯源、定时出报与业务确认 |
| **数据分析师 / 运营** | [03 · 数据分析](/docs/data-analysis/01-quickstart/) | 5 分钟接入数据库、一键编译语义层、自然语言精准问数与查看 SQL 评测 |
| **业务管理员** | [04 · 业务系统连接中心](/docs/business-systems/01-overview/) | 纳管 REST / OpenAPI / HTTP MCP 接口、配置写护栏、授权与跨人审批 |
| **业务主管** | [05 · 智能组织空间 `/org`](/docs/org-space/01-overview/) | 编排多岗位数字团队、设置阶段把关、控制 Token 预算与沉淀 Skill |
| **运维 / 管理员** | [06 · 平台管理与私有部署](/docs/admin-and-deploy/01-models-and-credentials/) | 纳管模型连接与紧急撤销、维护用户与部门、私有化 Docker Compose 部署 |
| **实战落地 / 排障** | [07 · 实测场景手册与 FAQ](/docs/playbooks/01-overview/) | 复现四大真实端到端闭环案例，排查 `409` / `412` / 超时核验等常见问题 |

## 全站文档目录索引

### 01 · 快速开始
- [平台总览与核心治理原则](/docs/getting-started/01-overview/)
- [登录、首次初始化与角色权限](/docs/getting-started/02-login-and-roles/)
- [10 分钟端到端闭环指引](/docs/getting-started/03-quickstart-loop/)

### 02 · 员工工作台
- [员工工作台、智能对话与协作模式](/docs/workspace/01-overview/)
- [企业知识中心：维护、权限与原文溯源](/docs/workspace/02-knowledge-center/)
- [业务中心（我的业务活动）](/docs/workspace/04-business-activity/)
- [定时任务、个人智能体与能力中心](/docs/workspace/05-schedules-agents-capabilities/)

### 03 · 数据分析
- [数据分析快速开始](/docs/data-analysis/01-quickstart/)
- [数据源接入与对话分析](/docs/data-analysis/02-data-sources/)
- [Data Agent 语义层治理](/docs/data-analysis/03-semantic-layer/)
- [Data Agent 语义层 SQL 评测报告](/docs/data-analysis/04-sql-benchmark/)

### 04 · 业务系统连接中心
- [业务系统连接中心总览](/docs/business-systems/01-overview/)
- [连接接入：REST、OpenAPI、MCP 与 Connector](/docs/business-systems/02-connections-and-protocols/)
- [业务能力（Tool）发布与写入护栏](/docs/business-systems/03-tools-and-write-guardrails/)
- [成员授权、提案冻结确认与跨人审批](/docs/business-systems/04-grants-and-approvals/)
- [全链路执行审计与超时人工核验](/docs/business-systems/05-execution-audit-and-reconciliation/)

### 05 · 智能组织空间 `/org`
- [智能组织空间 `/org` 总览](/docs/org-space/01-overview/)
- [数字岗位、协作团队与 Token 预算护栏](/docs/org-space/02-roles-and-teams/)
- [任务执行、阶段把关、单步返工与最终采纳](/docs/org-space/03-tasks-gates-and-rework/)
- [复盘与进化：效能看板与组织 Skill 发布](/docs/org-space/04-insights-and-skill-evolution/)

### 06 · 平台管理与私有部署
- [模型供应商接入与凭据治理](/docs/admin-and-deploy/01-models-and-credentials/)
- [用户管理、部门与业务组、浏览器治理](/docs/admin-and-deploy/02-users-org-units-and-browser/)
- [企业私有化部署与运维指南](/docs/admin-and-deploy/03-private-deployment-and-ops/)
- [Python Extension 扩展契约与受控管理](/docs/admin-and-deploy/04-python-extensions/)

### 07 · 实测场景手册与 FAQ
- [实测闭环全景与验收口径说明](/docs/playbooks/01-overview/)
- [四大实测端到端业务闭环手册](/docs/playbooks/02-end-to-end-playbooks/)
- [安全护栏与高频故障排查 FAQ](/docs/playbooks/03-troubleshooting-and-faq/)
