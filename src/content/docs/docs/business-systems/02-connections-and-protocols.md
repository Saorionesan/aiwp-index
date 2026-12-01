---
title: 连接接入：REST、OpenAPI、MCP 与 Connector
description: 详细说明如何在系统连接中心配置手工 REST、选择性 OpenAPI 3.1 导入、远程 Streamable HTTP MCP（含 OAuth 2.0 PKCE）与 Custom Connector。
sidebar:
  order: 2
---

IntegerAI 针对企业异构系统支持 **4 种标准接入模式**，所有连接均按环境标签（如 `TEST 测试 / 预发`、`PROD 生产`）管理，并支持在上线前执行服务端健康探测。

## 1. 手工 HTTP / REST 连接与每用户静态凭据

适用于内部自研 REST API、ERP/采购接口或网关服务，支持共享服务账号凭据以及**每用户个人凭据**（如自定义请求头 `X-Buyer-Key`，确保每个员工在源系统内严格受限于自己的额度与数据范围）。

![HTTP REST 连接管理与每用户 API Key 配置](../images/business-systems/system-connections-rest.png)

### 操作步骤

1. 在目标业务系统下进入 **连接管理**，点击 **新增 HTTP 连接**。
2. 填写连接名称、环境标签、基础 URL（Base URL）与超时/重试护栏参数。
3. 选择 **鉴权方式**（无鉴权、Bearer Token、Basic Auth、自定义请求头 API Key、OAuth 2.0 等）及 **作用域**：
   - **服务账号连接**：由管理员配置统一凭据，供已授权员工共享调用（适合公开只读接口）。
   - **用户授权连接**：凭据按个人隔离存储，每位员工需在 **业务中心** 或点击 **绑定我的凭据** 后才可调用。
4. 点击 **测试** 确认连通性显示 **可达**。

## 2. 选择性 OpenAPI 3.1 导入（`API / Operation`）

当业务系统已提供 Swagger / OpenAPI 3.1 规范时，无需逐条手写 Schema，可在 **API / Operation** 中执行**选择性导入**——只勾选需要开放给 AI 的安全端点，不把整个后台管理 API 盲目暴露给模型。

![TicketOps OpenAPI 3.1 导入端点与 Tool 映射列表](../images/business-systems/system-operations-openapi.png)

### 关键要点

- 支持按 HTTP 方法（`GET` / `POST` / `PUT` / `PATCH` / `DELETE`）筛选接口。
- 可查看每个端点提取出的路径参数、查询参数、乐观锁请求头（例如 `PATCH /api/tickets/v1/tickets/{ticket_no}` 要求的 `If-Match` / `ETag`）及对应的 **映射的 Tool**。
- 导入后的端点默认处于草稿或待发布状态，可补充更贴近业务的中文接口名称与字段说明，再发布为受控业务 Tool。

## 3. 远程 Streamable HTTP MCP + 每用户 OAuth 2.0（PKCE）

对于已实现远程 MCP 协议的现代业务系统（如示例中的 `VendorHub 供应商协同系统`），可直接配置 **远程 Streamable HTTP MCP** 连接并启用每用户 **OAuth 2.0 + PKCE**。

![VendorHub 远程 HTTP MCP 与 OAuth 2.0 个人授权连接](../images/business-systems/system-connections-mcp-oauth.png)

### 接入与同步流程

1. 点击 **新增 MCP 连接**，填写远程 Streamable HTTP 端点 URL 及 OAuth 2.0 Client / 授权端点配置（支持 PKCE）。
2. 保存后点击 **测试** 验证端点可达性；完成管理员或个人 OAuth 授权后点击 **同步 Tools**，将远端 MCP Tool 元数据拉取到本地能力目录。
3. 当作用域配置为 **用户授权连接** 时，界面明确标注 **只使用你本人的授权**——每位员工发起调用时仅使用其本人 OAuth 令牌向源系统取数（例如华东采购员只能读取华东大区供应商数据，跨大区查询会被源系统直接拒绝）。
4. 员工可随时点击 **断开授权** 立即撤回本地保存的个人 OAuth 令牌。

## 4. 受管 Custom Connector 插件

对于无法通过标准 REST/OpenAPI 或远程 MCP 直接对接的专有协议或复杂多步工作流，平台提供 **Connector 插件** 机制（`/workspace/admin/business-systems/connectors`）：

![Custom Connector 插件登记界面](../images/business-systems/connectors.png)

- 该页面仅负责登记和校验由 `aiwp.connector` 模板构建并签名的自定义插件包（包含 Manifest、处理器与依赖锁）。
- 若企业私有部署未开启 Connector Runtime（如上图所示横幅提示），安装与执行按钮保持受控禁用状态，仅允许查看历史与配置。
- 插件包登记完成后，其连接创建、能力授权与执行审计仍统一回归各业务系统工作区管理。
