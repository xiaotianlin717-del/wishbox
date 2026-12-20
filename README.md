# WishBox 愿望交换盒

> 把我们的以后，装进一个小盒子。

WishBox 是一个把共同愿望收集起来、按"抽取 → 完成 → 确认 → 纪念卡片"温柔闭环一起实现的全栈应用。它支持情侣 / 友情 / 家庭三类愿望盒，并围绕"隐私、安全、可用性"完整实现了账号、邀请、愿望、随机抽取、完成确认、纪念卡片、分享、通知、统计、主题商店与订单等业务。

本仓库当前交付的是一个**可本地直接运行的全栈原型**：所有功能（含持久化、鉴权、隐私隔离、随机抽取、模拟支付）都经过了实现、单元/集成测试与真实浏览器验证；同时附带与之一一对应的 **PostgreSQL / Supabase 生产迁移（含 RLS 与 RPC）**，便于在有云资源授权后平滑切换。

---

## 快速开始

```bash
npm install
npm run dev          # http://localhost:3000
```

打开首页 → 注册账号 → 创建愿望盒 → 放入愿望 → 抽取 → 完成 → 确认 → 查看纪念卡片。

```bash
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # 单元 + 集成测试（node:test，17 项）
npm run qa           # 一键：lint + typecheck + test + e2e
npm run build        # 生产构建
```

端到端（E2E）测试用真实 Chromium 覆盖主闭环（`npm run e2e`），首跑前执行一次 `npm run e2e:install` 安装浏览器。

> 本地运行时数据保存在 `.data/db.json`（已被 `.gitignore` 忽略）。删除该文件即可重置所有业务数据。

---

## 功能范围

| 模块 | 能力 |
| --- | --- |
| 账号与安全 | 邮箱注册/登录、scrypt 密码哈希、httpOnly 会话 Cookie、找回密码、邮箱验证令牌、修改密码、偏好设置、数据导出、删除申请 |
| 愿望盒 | 创建（情侣/友情/家庭）、主题、成员上限、默认隐私模式、完成确认规则、编辑、归档、所有权转移、退出 |
| 成员与邀请 | 成员列表与角色（所有者/管理员/成员）、贡献统计、邀请链接/二维码（有效期 + 使用次数 + 撤销）、事务内接受与容量校验 |
| 愿望 | 增删改、分类、优先级、收藏、搜索筛选、公开 / **惊喜模式**（抽取前全链路脱敏） |
| 抽取 | 服务端**等概率**随机、幂等键、单一活跃愿望、情侣首次双方各需一条愿望、翻牌动画与抽取历史 |
| 完成与确认 | 开始 / 跳过、提交完成（文字 + 可选照片）、确认规则**快照**（全员 / 创建者 / 人数）、提交者撤回、成员退出自动忽略、自动生成纪念卡 |
| 纪念卡片 | 7 种主题、客户端 Canvas **高清 PNG 导出**、只读分享链接 + 二维码 + 撤销 |
| 通知 / 时间轴 / 统计 | 站内通知与未读、按月份/成员/分类筛选的时间轴、完成趋势与分类分布、共同完成天数、成员贡献 |
| 主题商店 / 订单 | 商品目录、幂等下单、**受控模拟支付**（生产默认关闭）、权益发放、订单记录 |
| 合规页面 | 隐私说明、使用须知、意见反馈、404、全局错误页 |

---

## 技术栈与架构

- **Next.js 16（App Router / React 19 / Turbopack）+ TypeScript + 原生 CSS**
- 应用分层：
  - `lib/server/*`：与框架无关的领域服务（事务、鉴权、权限、隐私、通知、抽取、确认、纪念、商城…），可被路由处理器、服务端组件与测试直接复用；
  - `app/api/v1/*`：REST 接口（统一错误码、鉴权、频率限制）；
  - `app/(app)/*`、`app/(auth)/*` 等：页面（服务端组件读数据 + 客户端岛处理交互）；
  - `lib/server/db.ts`：同步事务 + 原子落盘（`structuredClone` + 临时文件重命名），在 Node 单线程下等价串行化隔离。
- **存储可切换**：本地用 JSON 内存表；生产用 `supabase/migrations/*.sql` 的 PostgreSQL 结构 + RLS + RPC（见下）。

更多设计见：

- `docs/architecture/system-design.md` · 分层与可切换存储
- `docs/architecture/transaction-design.md` · 事务、并发、幂等与随机公平
- `docs/architecture/ERD.md` · 数据模型与 RLS 摘要
- `docs/api/API.md` · 接口清单
- `docs/security/security-checklist.md`、`docs/security/privacy-design.md` · 安全与隐私
- `docs/deployment/` · 本地与生产部署、备份恢复
- `docs/test-report.md` · 测试与验收记录

---

## 切换到 Supabase / PostgreSQL

1. 新建 Supabase 项目，`supabase db push`（或 `psql -f supabase/migrations/0001_init.sql && psql -f 0002_seed.sql`）执行结构与种子；
2. RLS 已按"成员隔离 + 惊喜隐私"写好；关键写操作（接受邀请、抽取）由 `SECURITY DEFINER` RPC 在事务内完成；
3. 将 `lib/server/db.ts` 背后替换为 Supabase 客户端，保持 `lib/server/*` 服务签名不变即可（见 system-design 的"存储适配"说明）；
4. 在 `.env.local` 填入 `NEXT_PUBLIC_SUPABASE_URL` 等变量（见 `.env.example`）。

> 真实邮件、真实支付、Realtime 协同在本地原型中未接入，均已预留配置位与文档说明。

---

## 已知边界（诚实说明）

- 本地原型为**单实例**运行，存储为单文件 JSON，无法横向扩展；生产需切换 PostgreSQL。
- 邮件发送、真实支付渠道、Supabase Realtime 实时推送未接入（相关界面已就绪/预留）。
- 图片以 data URL 存入本地数据文件，仅适合演示；生产应改为对象存储。
- 详细差距与处理建议见 `docs/delivery-report-v4.md`。
