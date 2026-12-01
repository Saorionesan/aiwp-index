---
title: 业务系统连接中心总览
description: 了解如何通过系统连接中心将企业现有 REST、OpenAPI 与远程 MCP 接口纳入统一治理，实现启用、授权与确认三权分离。
sidebar:
  order: 1
---

**系统连接中心（`/workspace/admin/business-systems`）** 是 IntegerAI 连接企业核心业务系统（如采购 ProcureFlow、售后工单 TicketOps、供应商协同 VendorHub、CRM、ERP）的统一管理中枢。

![系统连接中心——全部业务系统视图](../images/business-systems/systems-list.png)

## 顶部风险态势与跨系统视图

进入系统连接中心后，顶部两张态势卡可帮助管理员一眼掌握线上风险：

- **熔断中连接**：因上游连续故障触发熔断保护、暂时停止发请求的连接数量。
- **待核验写入**：请求已发出但上游超时（结果未知）且尚未完成人工核销的写入记录数量，点击可直接定位处理。

左侧跨系统导航提供三个全局入口：
- **全部业务系统**：按业务域展示每个系统的连接健康度、已发布 Tool 数量与入口按钮（**进入工作区 →**）。
- **Connector 插件**：集中登记受管 Custom Connector 插件包（若当前部署未启用 Connector Runtime，将显示只读提示并禁止安装执行）。
- **接入说明**：查看平台内置的协议、凭据与写护栏接入规范。

## 单个业务系统的完整治理工作区

点击任意系统卡片的 **进入工作区 →**，即可进入该系统的专属治理空间（例如 `ProcureFlow 采购与补货系统`）：

![ProcureFlow 业务系统概览页](../images/business-systems/system-overview.png)

每个业务系统工作区均由 7 个标准子视图构成，完整对应从接入到审计的生命周期：

| 子视图 | 路由后缀 | 核心操作 |
| --- | --- | --- |
| **概览** | `/overview` | 查看连接健康、已授权人数、已发布 Tool 汇总与快捷入口 |
| **连接管理** | `/connections` | 新增/测试/编辑/停用 HTTP、MCP、Custom 连接并配置鉴权方式 |
| **API / Operation** | `/http-operations` | 导入 OpenAPI 3.1 或手工录入 HTTP 接口，筛选映射到业务 Tool |
| **业务能力 / Tool** | `/tools` | 发现、启用、停用版本化 Tool，配置 `READ` / `WRITE` 风险策略与写护栏 |
| **用户 Tool 授权** | `/grants` | 按用户精准授予或撤销可用 Tool；未授权 Tool 绝不进入该用户的模型上下文 |
| **执行记录** | `/executions` | 全链路审计每次读写调用的完整性、审批结论、来源连接、耗时与超时核验状态 |
| **系统设置** | `/settings` | 维护系统编码、业务领域、负责人、系统上下文说明与启停状态 |

## 核心设计：启用、授权、确认三权分离

1. **启用权（系统侧）**：接口连入系统并发现为 Tool 后默认可按需启用/停用；未启用的草稿 Tool 对任何用户不可见。
2. **授权权（成员侧）**：即便 Tool 已启用，仍须在 **用户 Tool 授权** 中明确授予给目标成员，服务端才允许将其暴露给该用户的 Agent 会话。
3. **确认/审批权（执行侧）**：对标记为 `WRITE` 的能力，员工调用时先生成参数冻结提案卡，必须经操作人确认（以及按策略要求的跨人审批）后才会向源系统发出唯一写请求。

## 下一步阅读

- [连接接入指南：REST / OpenAPI / MCP / Connector](/docs/business-systems/02-connections-and-protocols/)
- [业务能力（Tool）发布与写入护栏](/docs/business-systems/03-tools-and-write-guardrails/)
- [成员授权、提案冻结确认与跨人审批](/docs/business-systems/04-grants-and-approvals/)
- [全链路执行审计与超时核验](/docs/business-systems/05-execution-audit-and-reconciliation/)
