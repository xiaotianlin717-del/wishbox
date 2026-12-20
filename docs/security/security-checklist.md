# 安全清单与落地核对

> 逐项对照"安全、隐私与合规要求"，标注本原型的实现方式与生产建议。

## 1. 账号与认证
- [x] 邮箱 + 密码注册/登录；密码使用 `scrypt`（随机 16 字节盐，64 字节派生）哈希，`timingSafeEqual` 校验。
- [x] 会话：httpOnly、SameSite=Lax、生产 Secure 的 Cookie；令牌 256 位随机，**库中仅存 sha256 哈希**，14 天过期。
- [x] 登录/注册/找回频率限制（按 IP/用户滑动窗口）。
- [x] 找回密码：一次性重置令牌（哈希存储、24h 过期、用后作废）；重置后**吊销全部旧会话**。
- [x] 邮箱验证令牌（本地演示未接入邮件，验证接口与页面就绪）。
- [ ] 生产：接入邮件服务、验证码、异常登录风控（未接入，已留配置位）。

## 2. 鉴权与越权
- [x] 所有成员级接口先 `requireMember`，再叠加角色校验 `requireRole`。
- [x] 服务端组件用 `requirePageUser`；越权统一 `notFound()`，不泄露资源是否存在。
- [x] 成员操作权限：仅 owner 可改角色/转移/移除；admin 可移除普通成员；本人可退出。
- [x] RLS：生产数据库层再次隔离（`is_box_member`/`can_view_wish`）。

## 3. 惊喜隐私（核心）
- [x] `pending` 且 `surprise` 的愿望：对方获取详情时标题/描述/分类/封面/创建者全部脱敏（见 privacy-design.md）。
- [x] 搜索、收藏、评论、时间轴、统计分类分布、通知文案均不泄露隐藏内容。
- [x] 抽取成功（`status` 离开 `pending`）后自动揭晓。
- [x] 生产 RLS 在数据库层强制同一规则，防止未来新增查询入口泄露。

## 4. 邀请与分享链接
- [x] 令牌 256 位随机，仅存哈希；明文只在创建时返回一次。
- [x] 邀请：有效期（1–30 天）、使用次数上限、可撤销；接受在事务内做容量/状态校验且幂等。
- [x] 分享：有效期（1–60 天）、只读、可撤销；过期/撤销后接口拒绝。

## 5. 输入与文件校验
- [x] 统一校验（`validate.ts`）：邮箱格式、密码 8–72、昵称/标题/描述长度上限、枚举取值、整数范围。
- [x] 金额使用整数分（`*_cents`），杜绝浮点误差。
- [x] 图片上传仅接受 JPEG/PNG/WebP，限制约 1.8MB，data URL 正则校验。
- [ ] 生产：改对象存储 + 服务端 MIME/尺寸/恶意内容扫描。

## 6. 传输与浏览器安全头（next.config.ts）
- [x] `Content-Security-Policy`、`X-Content-Type-Options=nosniff`、`X-Frame-Options=DENY`、`Referrer-Policy`、`Permissions-Policy`、`Cross-Origin-Opener-Policy`、`Strict-Transport-Security`。
- [ ] 生产：CSP 改用 nonce/hash（当前允许 inline 以兼容 Next 引导脚本）。

## 7. 审计与可追溯
- [x] `audit_logs`：注册/登录/改密/建盒/邀请/抽取/确认等关键动作（含 actor、target、meta、时间），有上限裁剪。
- [x] `activities`：面向成员的时间轴事件。

## 8. 数据权利
- [x] 数据导出（`/me/export`，JSON）。
- [x] 删除申请（`deletion_requests`，落库待人工核验处理）。
- [ ] 生产：删除的级联/匿名化流程与合规 SLA（见 privacy-design.md）。

## 9. 支付
- [x] 模拟支付默认仅在非 production 启用；production 默认拒绝（`MOCK_PAYMENT_DISABLED`），除非显式 `ALLOW_MOCK_PAYMENT=true`。
- [x] 金额以服务端商品价格为准，前端不可篡改。
- [ ] 生产：真实支付渠道、回调签名校验、幂等对账、退款流程。

## 10. 已知风险
- 本地存储为单文件 JSON、单实例，不适合生产并发与多实例；须切换 PostgreSQL。
- 本地演示 `password-reset` 直接回显 token、邀请/分享在页面内展示明文链接，均为**便于本地验收**，生产必须改为邮件/短信下发。
