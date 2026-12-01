---
title: 业务系统连接中心概览
description: 将企业既有 REST、OpenAPI、远程 HTTP MCP 与 Custom Connector 接口发布为受控、可审计的业务能力。
sidebar:
  order: 1
---

**业务系统连接中心（`/workspace/admin/business-systems`）** 是 IntegerAI 连接企业核心业务系统（如采购、ERP、CRM、工单系统）的统一治理中枢。

## 标准接入链路

1. **创建系统与连接配置**：选择手工 REST、选择性 OpenAPI 导入、远程 HTTP MCP 或受管 Custom Connector，配置服务账号凭据或用户级 OAuth（PKCE）。
2. **筛选端点与注册 Operation**：仅勾选需要暴露的只读或单条写端点，完成连接健康探测与 Schema 校验。
3. **封装与发布业务能力（Tool）**：定义风险分级、写操作提案冻结规则（15 分钟 TTL）、幂等键策略、确认或跨人审批策略以及写后 GET 回查核验规则。
4. **成员与部门授权**：按用户、部门或业务组授予已发布的版本化能力。
5. **全链路执行审计**：追踪每一次调用的操作人、提案快照、审批决策、源端回执与超时待核验状态。

> 本章节的分步操作指南（含 OAuth、跨人审批、412 冲突与超时人工核验）正在结合实测截图逐篇补充。
