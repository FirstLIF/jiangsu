# /px-common-authcenter/auth/v2/ 接口参数发现文档

## 概述

本文档记录了在 jiangsu 仓库代码中发现的与 `/px-common-authcenter/auth/v2/` 相关的接口调用和参数。

## 发现的接口

### 1. 菜单树接口 - `/px-common-authcenter/auth/v2/menu/tree`

#### 位置
- **文件**: `src/utils/base.ts`
- **类**: `TreeNode`
- **方法**: `queryNodeList()`
- **行数**: 21-46

#### 请求配置

```typescript
await request({
  url: '/px-common-authcenter/auth/v2/menu/tree',
  method: 'post',
  data: {},
})
```

#### 请求参数详情

| 参数类型 | 参数名 | 类型 | 必填 | 说明 | 示例值 |
|---------|-------|------|------|------|--------|
| URL | - | string | ✓ | 接口路径 | `/px-common-authcenter/auth/v2/menu/tree` |
| Method | - | string | ✓ | 请求方法 | `POST` |
| Body | data | object | ✓ | 请求数据对象（当前为空） | `{}` |
| Header | Content-Type | string | ✓ | 内容类型（自动设置） | `application/json` |

**注意**: 当前代码中该接口的 `data` 参数为空对象 `{}`，不传递任何业务参数。

#### 响应结构

```typescript
interface ApiResponse {
  status: number;        // 状态码，0 表示成功
  data: NodeItem[];     // 菜单树节点数组
  message?: string;     // 错误消息（可选）
}

interface NodeItem {
  currentNode: NodeInfo;
  level: number;
  name: string;
  nextNode: NodeItem[];
}

interface NodeInfo {
  id: string;
  name: string;
  url: string;
}
```

#### 用途说明

该接口用于获取江苏电力现货市场的菜单树结构，返回的菜单树包含各个功能模块的路由信息。代码中特别提取了"江苏省内现货"节点下的所有三级菜单信息，用于后续的数据抓取请求中设置 `currentRoute` header。

#### 使用示例

```typescript
// 在各个 spider 函数中的典型用法
await TreeNode.queryNodeList();  // 首先获取菜单树

// 然后在请求数据时使用菜单URL作为 currentRoute header
await request({
  url: 'px-spotgoods-province/glbecoParamvalue/getGlbtraLfExtPubBo',
  method: 'POST',
  data: { dataTime: '2024-01-01' },
  headers: {
    currentRoute: TreeNode.getNodeUrl('短期系统负荷预测'),  // 使用菜单树中的URL
  },
});
```

## 未在代码中发现的接口

根据票据描述提到的参数（`loginName`, `caLogin`, `loginType`），可能存在以下接口但未在当前代码库中使用：

### 推测的登录接口 - `/px-common-authcenter/auth/v2/login` (未确认)

可能的参数结构（基于常见认证模式推测）：

| 参数名 | 类型 | 必填 | 说明 | 可能的值 |
|--------|------|------|------|----------|
| loginName | string | ✓ | 登录用户名 | 用户账号 |
| password | string | ✓ | 登录密码 | 加密后的密码 |
| loginType | string/number | ? | 登录类型 | `'password'`, `'ca'`, `'sso'` 等 |
| caLogin | boolean/string | ? | 是否CA登录 | `true`, `false` |
| verifyCode | string | ? | 验证码 | 图形验证码 |
| timestamp | number | ? | 时间戳 | 当前时间戳 |

**注意**: 以上参数为推测，实际参数需要通过以下方式确认：
1. 查看目标网站 `https://www.jspec.com.cn` 的登录页面网络请求
2. 检查浏览器开发者工具中的 Network 标签
3. 查看后端 API 文档（如有）

## 全局请求配置

所有请求都通过 `src/utils/request.ts` 中的 axios 实例进行，包含以下全局配置：

```typescript
{
  baseURL: 'https://www.jspec.com.cn',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'  // 默认
  }
}
```

### 请求拦截器

- 自动设置 `Content-Type` 为 `application/json`（如果未指定）
- 不添加额外的认证 token 或会话信息

### 响应拦截器

- 自动重试机制：超时错误最多重试 3 次，每次延迟 1000ms
- 不重试包含 `postJiangSuData` 的提交请求

## 认证机制分析

### 当前实现

当前代码库没有显式的登录或认证流程，这表明：

1. **Cookie/Session 认证**: 应用可能依赖于用户在 `https://www.jspec.com.cn` 已有的登录会话
2. **Tampermonkey 注入**: 作为用户脚本，代码在用户已登录的页面上下文中执行
3. **自动携带凭证**: 浏览器会自动携带该域名下的 cookies

### 可能的认证流程

```
用户手动登录 jspec.com.cn
    ↓
浏览器存储 session/cookies
    ↓
Tampermonkey 脚本注入并执行
    ↓
脚本发起的所有请求自动携带认证 cookies
    ↓
调用 /px-common-authcenter/auth/v2/menu/tree 获取菜单权限
    ↓
使用返回的菜单 URL 作为 currentRoute header 访问其他业务接口
```

## 相关文件清单

| 文件路径 | 说明 |
|---------|------|
| `src/utils/base.ts` | 包含 `TreeNode` 类，调用菜单树接口 |
| `src/utils/request.ts` | axios 封装，包含全局配置和拦截器 |
| `src/utils/common.ts` | 公共工具函数 |
| `src/utils/spiderFunc/*.ts` | 各个数据抓取模块，使用 `TreeNode.queryNodeList()` |

## 使用建议

1. **菜单树获取**: 在任何数据抓取操作前，必须先调用 `TreeNode.queryNodeList()` 获取菜单树
2. **currentRoute Header**: 所有业务数据接口请求都需要在 headers 中传递正确的 `currentRoute`
3. **认证状态**: 确保用户在目标网站已完成登录认证
4. **错误处理**: 如果菜单树接口返回失败，应中断后续的数据抓取流程

## 扩展建议

如需实现自动登录功能，可能需要：

1. 在 `src/utils/` 下创建 `auth.ts` 文件
2. 实现登录接口调用函数
3. 处理登录凭证的存储和刷新
4. 在 `main.ts` 中添加认证检查逻辑

示例代码结构：

```typescript
// src/utils/auth.ts (示例)
interface LoginParams {
  loginName: string;
  password: string;
  loginType?: string;
  caLogin?: boolean;
}

export async function login(params: LoginParams) {
  return await request({
    url: '/px-common-authcenter/auth/v2/login',  // 推测的端点
    method: 'post',
    data: params,
  });
}

export async function checkAuth() {
  // 检查认证状态
}
```

## 总结

当前代码库仅使用了 `/px-common-authcenter/auth/v2/menu/tree` 一个认证中心接口，用于获取菜单树结构。该接口不需要传递业务参数（data 为空对象），但依赖用户的已登录会话。其他认证相关的接口（如登录接口）虽然可能存在于目标系统中，但在当前代码库中未被使用。
