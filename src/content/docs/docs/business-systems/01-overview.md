---
title: 业务系统连接中心总览
description: 了解如何通过系统连接中心将企业现有 REST、OpenAPI 与远程 MCP 接口纳入统一治理，实现启用、授权与确认三权分离。
sidebar:
  order: 1
---

系统连接中心（`/workspace/admin/business-systems`）用来把企业现有的业务系统（如采购 ProcureFlow、售后工单 TicketOps、供应商协同 VendorHub、CRM、ERP）统一接入 IntegerAI 并管理权限与审计。

![系统连接中心——全部业务系统视图](../images/business-systems/systems-list.png)

## 顶部风险态势与跨系统视图

进入系统连接中心后，顶部两张状态卡汇总当前需要处理的异常：

- **熔断中连接**：因上游连续故障触发熔断保护、暂时停止发送请求的连接数。
- **待核验写入**：请求已发出但上游超时（结果未知）且尚未人工核销的写入记录数，点击可直接进入处理。

左侧跨系统导航包含三个入口：
- **全部业务系统**：按业务域列出各系统的连接健康状态、已发布 Tool 数量与“进入工作区 →”入口。
- **Connector 插件**：登记受管的 Custom Connector 插件包。若当前部署未启用 Connector Runtime，页面仅提供只读查看并禁用安装与执行。
- **接入说明**：查看平台内置的协议、凭据与写护栏说明。

## 单个业务系统的完整治理工作区

点击系统卡片上的“进入工作区 →”，可进入该系统的管理页面（例如 `ProcureFlow 采购与补货系统`）：

![ProcureFlow 业务系统概览页](../images/business-systems/system-overview.png)

每个业务系统工作区包含 7 个子视图，对应从接入到审计的各个环节：

| 子视图 | 路由后缀 | 核心操作 |
| --- | --- | --- |
| **概览** | `/overview` | 查看连接健康状态、已授权人数、已发布 Tool 汇总及快捷入口 |
| **连接管理** | `/connections` | 新增、测试、编辑、停用 HTTP、MCP、Custom 连接并配置鉴权方式 |
| **API / Operation** | `/http-operations` | 导入 OpenAPI 3.1 或手工录入 HTTP 接口，筛选后映射到业务 Tool |
| **业务能力 / Tool** | `/tools` | 发现、启用或停用版本化 Tool，配置 `READ` / `WRITE` 风险策略与写护栏 |
| **用户 Tool 授权** | `/grants` | 按用户授予或撤销可用 Tool；未授权的 Tool 不会进入该用户的模型上下文 |
| **执行记录** | `/executions` | 查看每次读写调用的状态、审批结论、来源连接、耗时与超时核验记录 |
| **系统设置** | `/settings` | 维护系统编码、业务领域、负责人、系统上下文说明与启停状态 |

## 核心设计：启用、授权、确认三权分离

1. **启用权（系统侧）**：接口接入并发现为 Tool 后，由管理员按需启用或停用；未启用的草稿 Tool 对任何用户不可见。
2. **授权权（成员侧）**：Tool 启用后，仍需在“用户 Tool 授权”中明确分配给目标成员，服务端才会把它暴露给对应用户的 Agent 会话。
3. **确认/审批权（执行侧）**：对标记为 `WRITE` 的能力，员工调用时先生成参数冻结提案卡，经操作人确认（按策略需要时再经跨人审批）后，服务端才会向源系统发出写请求。

## 下一步阅读

- [连接接入指南：REST / OpenAPI / MCP / Connector](/docs/business-systems/02-connections-and-protocols/)
- [业务能力（Tool）发布与写入护栏](/docs/business-systems/03-tools-and-write-guardrails/)
- [成员授权、提案冻结确认与跨人审批](/docs/business-systems/04-grants-and-approvals/)
- [全链路执行审计与超时核验](/docs/business-systems/05-execution-audit-and-reconciliation/)
