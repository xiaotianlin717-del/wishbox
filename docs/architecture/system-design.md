# 系统架构与分层

## 目标

在不具备外部云服务授权的前提下，交付一个**可运行、可测试、可切换生产**的全栈应用：所有业务逻辑集中在与框架无关的领域层，界面与接口只是适配层；存储层被刻意隔离，便于从"本地 JSON"平滑切换到"PostgreSQL / Supabase"。

## 分层

```
┌──────────────────────────────────────────────────────────────┐
│ 展示层 app/                                                    │
│  · (app)/* 服务端组件：直接调用 lib/server 读取数据（含隐私）  │
│  · components/* 客户端岛：调用 /api/v1 完成交互                 │
│  · (auth)/*、invite、share、verify-email 等独立页              │
├──────────────────────────────────────────────────────────────┤
│ 接口层 app/api/v1/*                                            │
│  · 统一鉴权(requireUser)、错误映射(jsonError)、频率限制          │
│  · 只做"解析请求 → 调用服务 → 组织响应"，不含业务规则           │
├──────────────────────────────────────────────────────────────┤
│ 领域层 lib/server/*（纯 Node，无 next/* 依赖，可被测试直接导入） │
│  auth / boxes / invitations / wishes / draws / completions /   │
│  memories / comments / notifications / stats / timeline /      │
│  commerce / dashboard + permissions / privacy / validate /     │
│  security / errors / rate-limit                               │
├──────────────────────────────────────────────────────────────┤
│ 存储层 lib/server/db.ts                                        │
│  · 关系型内存表 + 同步事务 + 原子落盘（开发/交付环境）          │
│  · 生产：supabase/migrations/*.sql（PostgreSQL + RLS + RPC）    │
└──────────────────────────────────────────────────────────────┘
```

## 为什么领域层不依赖 Next

`lib/server/*` 只用 `node:*` 内置模块（`crypto`、`fs`）。好处：

- 同一套业务逻辑既服务于服务端组件、路由处理器，也能被 `node:test` 直接导入做集成测试（不启动 HTTP、不依赖 Next 运行时）；
- 迁移到服务端渲染/边缘函数/后台任务时无需重写；
- 隐私脱敏、事务、幂等等高风险逻辑集中一处，便于审计。

服务内部相对导入显式带 `.ts` 扩展名，配合 `tsconfig` 的 `allowImportingTsExtensions` + `noEmit`，使 Node 原生 TS 运行器可直接加载，同时 Next/Turbopack 正常解析。

## 安全边界

- 会话令牌、邀请令牌、分享令牌**只存哈希**（sha256），明文仅在下发时返回一次。
- 密码使用 `scrypt` + 随机盐。
- 所有成员级接口先做**成员校验**，再叠加**惊喜隐私脱敏**（见 privacy-design.md）。
- 服务端组件直接读领域层，鉴权在 `requirePageUser` 内完成；越权访问统一 `notFound()`，避免泄露资源是否存在。

## 存储适配（切换到 Supabase）

领域层通过 `lib/server/db.ts` 暴露的 `getDb()/withTx()` 访问数据。生产替换策略：

1. 保持 `lib/server/*` 服务的**函数签名与返回类型不变**（它们已是"仓储接口"的自然形态）；
2. 用 Supabase 客户端实现等价的 `getDb()` 只读查询与 `withTx()`（改为数据库事务/RPC：抽取用 `draw_wish`、接受邀请用 `accept_invitation`）；
3. RLS 接管行级隔离（服务端组件使用用户级客户端即可，无需 service role）。

这保证"本地验证过的业务行为"与"生产数据库行为"一致。
