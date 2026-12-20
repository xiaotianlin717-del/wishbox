# WishBox 愿望交换盒

> 把我们的以后，装进一个小盒子。

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-24-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Tests](https://img.shields.io/badge/tests-17%20unit%20%2B%205%20e2e-brightgreen)](#质量与测试)

WishBox 是一个把共同愿望收集起来、按 **「抽取 → 完成 → 确认 → 纪念卡片」** 温柔闭环一起实现的全栈应用。它支持 **情侣 / 友情 / 家庭** 三类愿望盒，并围绕「隐私、安全、可用性」完整实现了账号、邀请、愿望、随机抽取、完成确认、纪念卡片、分享、通知、统计、主题商店与订单等业务。

本仓库当前交付的是一个 **可本地直接运行的全栈原型**：所有功能（含持久化、鉴权、隐私隔离、随机抽取、模拟支付）都经过了实现、单元 / 集成测试与真实浏览器（Playwright）验证；同时附带与之一一对应的 **PostgreSQL / Supabase 生产迁移（含 RLS 与 RPC）**，便于在有云资源授权后平滑切换。

---

## 📸 界面预览

![首页](docs/screenshots/01-home.png)

| 控制台 | 愿望盒 |
| :---: | :---: |
| ![控制台](docs/screenshots/03-dashboard.png) | ![愿望盒](docs/screenshots/05-box.png) |
| **随机抽取（翻牌揭晓）** | **纪念卡片** |
| ![随机抽取](docs/screenshots/06-draw.png) | ![纪念卡片](docs/screenshots/07-memory.png) |
| **主题商店** | **创建愿望盒** |
| ![主题商店](docs/screenshots/08-shop.png) | ![创建愿望盒](docs/screenshots/04-create-box.png) |

<details>
<summary>查看更多截图（注册登录）</summary>

![注册登录](docs/screenshots/02-register.png)

</details>

> 截图由 `scripts/capture-screenshots.mjs` 用真实 Chromium 驱动本地应用自动生成。

---

## ✨ 核心特性

| 模块 | 能力 |
| --- | --- |
| **账号与安全** | 邮箱注册 / 登录、scrypt 密码哈希、httpOnly 会话 Cookie、找回密码、邮箱验证令牌、修改密码、偏好设置、数据导出、删除申请 |
| **愿望盒** | 创建（情侣 / 友情 / 家庭）、主题、成员上限、默认隐私模式、完成确认规则、编辑、归档、所有权转移、退出 |
| **成员与邀请** | 成员列表与角色（所有者 / 管理员 / 成员）、贡献统计、邀请链接 / 二维码（有效期 + 使用次数 + 撤销）、事务内接受与容量校验 |
| **愿望** | 增删改、分类、优先级、收藏、搜索筛选、公开 / **惊喜模式**（抽取前全链路脱敏） |
| **抽取** | 服务端 **等概率** 随机、幂等键、单一活跃愿望、情侣首次双方各需一条愿望、翻牌动画与抽取历史 |
| **完成与确认** | 开始 / 跳过、提交完成（文字 + 可选照片）、确认规则 **快照**（全员 / 创建者 / 人数）、提交者撤回、成员退出自动忽略、自动生成纪念卡 |
| **纪念卡片** | 7 种主题、客户端 Canvas **高清 PNG 导出**、只读分享链接 + 二维码 + 撤销 |
| **通知 / 时间轴 / 统计** | 站内通知与未读、按月份 / 成员 / 分类筛选的时间轴、完成趋势与分类分布、共同完成天数、成员贡献 |
| **主题商店 / 订单** | 商品目录、幂等下单、**受控模拟支付**（生产默认关闭）、权益发放、订单记录 |
| **合规页面** | 隐私说明、使用须知、意见反馈、404、全局错误页 |

---

## 🧱 技术栈与架构

- **Next.js 16（App Router / React 19 / Turbopack）+ TypeScript + 原生 CSS**
- 采用「领域层 ↔ 接口层 ↔ 页面层」三层结构，领域层与框架解耦、可被复用于路由、服务端组件与测试：

```
lib/server/*          领域服务（与 next 无关，可直接被测试导入）
  ├─ db.ts            同步事务 + 原子落盘（structuredClone + 临时文件重命名）
  ├─ security.ts      scrypt 密码哈希、会话/邀请令牌哈希
  ├─ permissions.ts   成员角色与权限校验
  ├─ privacy.ts       惊喜模式脱敏
  ├─ auth / boxes / invitations / wishes / draws / completions
  ├─ memories / comments / notifications / stats / timeline
  └─ commerce / dashboard / notify
app/api/v1/*          REST 接口（统一错误码、鉴权、频率限制）
app/(app)/*           应用页面（服务端组件读数据 + 客户端岛处理交互）
app/(auth)/*          登录 / 注册 / 找回密码
components/*          共享 UI 与交互组件
supabase/migrations/* PostgreSQL 生产结构 + RLS + RPC
e2e/*                 Playwright 端到端用例
tests/*               node:test 领域单元 / 集成测试
```

- **存储可切换**：本地用 JSON 内存表 + 原子落盘（Node 单线程下等价串行化隔离）；生产改用 `supabase/migrations/*.sql` 的 PostgreSQL 结构 + RLS + RPC，服务签名不变即可切换。

---

## 🚀 快速开始

```bash
npm install
npm run dev          # 打开 http://localhost:3000
```

首次使用请到 **http://localhost:3000/register** 注册（注册后自动进入控制台），已有账号在 **http://localhost:3000/login** 登录。

> 本地运行时数据保存在 `.data/db.json`（已被 `.gitignore` 忽略）。删除该文件并重启即可重置所有业务数据。项目**不内置预置账号**。

---

## 🧪 质量与测试

```bash
npm run lint         # ESLint
npm run typecheck    # tsc --noEmit
npm test             # 领域单元 + 集成测试（node:test，17 项）
npm run build        # 生产构建

npm run e2e:install  # 首次运行 E2E 前安装 Chromium
npm run e2e          # Playwright 端到端（自动 build + 启动 + 真实浏览器主闭环）
npm run qa           # 一键：lint + typecheck + test + e2e
```

| 门禁 | 结果 |
| --- | --- |
| ESLint / 类型检查 | ✅ 0 error |
| 单元 + 集成测试 | ✅ 17 / 17 |
| 端到端（Playwright · Chromium） | ✅ 5 / 5 |
| 生产构建 | ✅ 通过 |

E2E 使用每次运行独立的临时数据文件与受控模拟支付，不影响本地开发数据。CI（`.github/workflows/ci.yml`）在 push / PR 上自动运行全部检查。详见 `docs/test-report.md`。

---

## 🗂 文档索引

| 文档 | 内容 |
| --- | --- |
| [`docs/architecture/system-design.md`](docs/architecture/system-design.md) | 分层与可切换存储 |
| [`docs/architecture/transaction-design.md`](docs/architecture/transaction-design.md) | 事务、并发、幂等与随机公平 |
| [`docs/architecture/ERD.md`](docs/architecture/ERD.md) | 数据模型与 RLS 摘要 |
| [`docs/api/API.md`](docs/api/API.md) | REST 接口清单 |
| [`docs/security/`](docs/security) | 安全清单与隐私设计 |
| [`docs/deployment/`](docs/deployment) | 本地 / 生产部署、备份恢复 |
| [`docs/test-report.md`](docs/test-report.md) | 测试与验收记录 |
| [`docs/delivery-report-v4.md`](docs/delivery-report-v4.md) | 交付报告与诚实差距清单 |
| [`CHANGELOG.md`](CHANGELOG.md) | 版本更新日志 |

---

## 🔄 切换到 Supabase / PostgreSQL

1. 新建 Supabase 项目，`supabase db push`（或 `psql -f supabase/migrations/0001_init.sql && psql -f 0002_seed.sql`）执行结构与种子；
2. RLS 已按「成员隔离 + 惊喜隐私」写好；关键写操作（接受邀请、抽取）由 `SECURITY DEFINER` RPC 在事务内完成；
3. 将 `lib/server/db.ts` 背后替换为 Supabase 客户端，保持 `lib/server/*` 服务签名不变即可（见 system-design 的「存储适配」说明）；
4. 在 `.env.local` 填入 `NEXT_PUBLIC_SUPABASE_URL` 等变量（见 `.env.example`）。

> 真实邮件、真实支付、Realtime 协同在本地原型中未接入，均已预留配置位与文档说明。

---

## ⚠️ 已知边界（诚实说明）

- 本地原型为 **单实例** 运行，存储为单文件 JSON，无法横向扩展；生产需切换 PostgreSQL。
- 邮件发送、真实支付渠道、Supabase Realtime 实时推送未接入（相关界面已就绪 / 预留）。
- 图片以 data URL 存入本地数据文件，仅适合演示；生产应改为对象存储。
- 详细差距与处理建议见 [`docs/delivery-report-v4.md`](docs/delivery-report-v4.md)。

---

<p align="center"><sub>用一点点喜欢，慢慢做成。♡</sub></p>
