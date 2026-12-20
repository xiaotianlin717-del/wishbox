# 工程交接（Handover）

## 交付内容

版本 `1.0.0`：可本地完整运行的 WishBox 全栈原型（账号 + 愿望盒 + 邀请 + 愿望 + 抽取 + 完成确认 + 纪念卡 + 分享 + 通知 + 统计 + 商城/订单 + 设置 + 合规页），并附 PostgreSQL/Supabase 生产迁移（含 RLS 与 RPC）。

## 关键实现路径

- 领域层：`lib/server/*`（无 `next/*` 依赖，可被测试直接导入）
  - `db.ts` 存储与事务；`security.ts` 哈希/令牌；`permissions.ts` 权限；`privacy.ts` 惊喜脱敏；`notify.ts`
  - 业务：`auth boxes invitations wishes draws completions memories comments notifications stats timeline commerce dashboard`
- 接口层：`app/api/v1/*`
- 页面层：`app/(app)/*`、`app/(auth)/*`、`app/invite/*`、`app/share/*`、`app/verify-email/*`
- 共享：`components/*`、`lib/format.ts`
- 样式：`app/globals.css`（设计令牌、布局、抽取动画、纪念卡、图表、响应式）
- 生产数据库：`supabase/migrations/0001_init.sql`、`0002_seed.sql`
- 测试：`tests/backend.test.mjs`、`tests/demo-wishes.test.mjs`

## 本地维护

```bash
npm ci
npm run dev            # 本地运行；数据在 .data/db.json
npm run lint && npm run typecheck && npm test && npm run build
npm run e2e:install    # 首次运行 E2E 前安装 Chromium
npm run e2e            # 端到端测试（自动 build + 启动 + 真实浏览器闭环）
```

CI（`.github/workflows/ci.yml`）在 push/PR 上重复上述检查（Node 24），并单列 `e2e` 作业运行 Playwright。

## 数据与重置

- 运行时数据：`.data/db.json`（`WISHBOX_DB_PATH` 可改），已被 `.gitignore` 忽略。
- 删除该文件并重启即重置为种子状态。

## 已知差距（诚实清单）

- 无远程仓库/云部署（缺授权）；部署步骤见 `docs/deployment/`。
- 邮件、真实支付、Realtime 未接入；界面/接口/环境变量已预留。
- 本地存储为单文件 JSON、单实例；生产须切 PostgreSQL（服务签名不变）。
- 生产 CSP 仍允许 inline/eval；图片存 data URL。均见 `docs/security/security-checklist.md`。
- 不要将"本地 UI 控制"当作可强制执行的服务端访问控制——鉴权/权限均在 `lib/server` 与（生产）RLS 中实施。

> 端到端主闭环已用 Playwright 自动化覆盖（`npm run e2e`，见 `e2e/wishbox.spec.ts`）。

## 落地下一步

1. 确认运营方、区域、预算、集成商（托管/数据库/鉴权/支付/邮件）；
2. 申请非生产环境授权，按 `docs/deployment/production.md` 上线；
3. 在真实库上跑 RLS 与备份恢复演练；为邮件/真实支付/Realtime 补充联调与 E2E。
