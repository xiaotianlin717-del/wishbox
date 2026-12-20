# 验证报告（V4.0）

本报告记录在当前工作区实际执行并通过的验证。所有命令均可复现。

## 质量门禁

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| ESLint | `npm run lint` | ✅ 0 error / 0 warning |
| 类型检查 | `npx tsc --noEmit` | ✅ 通过 |
| 测试 | `npm test` | ✅ 17 / 17 通过 |
| 端到端（E2E） | `npm run e2e` | ✅ 5 / 5 通过（Playwright · Chromium） |
| 生产构建 | `npm run build` | ✅ 成功（34 页面 + 50+ API 路由） |

## 自动化端到端（Playwright）

`npm run e2e` 用真实 Chromium 驱动生产构建（`next build` + `next start`），数据使用每次运行新建的临时 JSON 文件（`WISHBOX_DB_PATH`），并开启受控模拟支付（`ALLOW_MOCK_PAYMENT=true`）。首跑前需 `npm run e2e:install` 安装浏览器。用例（`e2e/wishbox.spec.ts`）：

| 用例 | 覆盖点 |
| --- | --- |
| 首页 → 注册 → 控制台 | 首页渲染、注册落库、会话建立、跳转控制台 |
| 全链路闭环 | 建家庭盒 → 放入愿望 → 随机抽取（翻牌）→ 开始完成 → 提交完成 → 单人自动确认 → 生成纪念卡 → 生成分享链接 → 导出 PNG 下载 → 未登录上下文只读查看分享页 → 通知生成 |
| 主题商店 | 模拟支付下单 → 订单已支付并发放权益 → 商品变「已拥有」 |
| 表单校验 | 过短密码注册被服务端拒绝并提示错误 |
| 退出登录 | 退出后回到首页 |

## 测试清单（`tests/backend.test.mjs` 13 项 + 演示 4 项）

| 用例 | 覆盖点 |
| --- | --- |
| auth | 注册/登录/重复邮箱冲突/会话解析/退出 |
| box transactional | 建盒 + owner 成员原子性 |
| invitations | 令牌仅存哈希、接受幂等、容量上限、撤销、过期 |
| surprise privacy | 惊喜愿望抽取前隐藏（标题/描述/分类/创建者/搜索/收藏/评论）、抽取后揭晓 |
| draw rules | 情侣首抽需双方愿望、等概率、幂等键、活跃愿望拦截、非成员拒绝 |
| draw no candidates | 无候选返回 `NO_AVAILABLE_WISH` |
| draw fairness | 4 候选 4000 次边界映射各 1000 次 |
| completion | 双方确认→完成+纪念卡、提交者已确认、幂等、重复提交拦截 |
| completion withdraw | 非必须成员不可确认、提交者撤回恢复进行中 |
| commerce | 下单幂等、模拟支付发放权益、重复购买冲突、生产默认关闭模拟支付 |
| favorites/comments/notifications/stats/timeline | 收藏、留言权限、通知未读、统计、时间轴筛选一致性 |
| membership | owner 不能直接退出，转移所有权后退出 |
| data export / deletion | 数据导出内容、删除申请落库 |
| demo draw（4 项） | 既有纯函数抽取/状态解析边界 |

## 真实浏览器闭环（已被上述 Playwright 自动化覆盖）

以下手动验证步骤现由 `npm run e2e` 自动化复现（见 `e2e/wishbox.spec.ts`），保留记录以便人工复查：

1. 首页渲染 + 登录态感知入口 ✅
2. 注册 → 自动登录 → 控制台 ✅
3. 创建情侣盒（惊喜模式）→ 盒子主页（筛选/添加表单/提示）✅
4. 添加惊喜愿望（列表仅显数量）✅
5. 抽取（等概率/翻牌/揭晓）✅
6. 开始完成 → 提交完成（含状态校验）✅
7. 单人盒自动确认 → 生成纪念卡片 ✅
8. 纪念卡主题切换 / 导出 PNG / 分享链接 + 二维码 + 撤销 ✅
9. 商城购买 → 订单 → 模拟支付 → 权益（商品变为"已拥有"）✅
10. 通知未读角标 ✅

## 范围与限制

- 未在真实 PostgreSQL/Supabase 上执行 RLS 策略测试（缺授权）；RLS 语义以服务层权限控制 + SQL 策略文档体现。
- 未进行多浏览器并发压测、渗透测试、完整无障碍（WCAG）审计。
- 邮件/真实支付/Realtime 未接入，相关路径未做端到端验证。
- 视图宽度未逐像素回归；页面使用响应式 CSS（侧栏在窄屏折叠为顶部导航）。
