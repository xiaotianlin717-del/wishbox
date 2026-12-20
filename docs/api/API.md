# API 参考（/api/v1）

约定：
- 成功：`{ "data": ... }`，创建返回 `201`；失败：`{ "error": { "code", "message" } }`；
- 鉴权：基于 httpOnly 会话 Cookie（`wishbox_session`），除标注"公开"外均需登录；
- 频率限制：登录/注册/找回、邀请预览/接受、抽取、留言、下单等有基于 IP/用户的限流，超限返回 `RATE_LIMITED`；
- 错误码：`VALIDATION_ERROR` `AUTH_REQUIRED` `FORBIDDEN` `RESOURCE_NOT_FOUND` `CONFLICT` `INVALID_STATE_TRANSITION` `BOX_FULL` `NO_AVAILABLE_WISH` `ACTIVE_WISH_EXISTS` `INVITATION_INVALID/EXPIRED/REVOKED` `IDEMPOTENCY_CONFLICT` `MOCK_PAYMENT_DISABLED` `RATE_LIMITED`。

## 认证
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/auth/register` | 注册（自动登录）；非生产返回 `verificationToken` |
| POST | `/auth/login` | 登录 |
| POST | `/auth/logout` | 退出并清 Cookie |
| POST | `/auth/password-reset` | 请求重置（非生产直接返回 `resetToken`） |
| PUT | `/auth/password-reset` | 用 token 重置密码 |
| POST | `/auth/verify-email` | 验证邮箱 `{ token }` |

## 当前用户
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/PATCH | `/me` | 读取 / 更新资料（昵称） |
| POST | `/me/password` | 修改密码（改后使旧会话失效） |
| GET/PATCH | `/me/preferences` | 偏好 |
| GET | `/me/export` | 导出我的数据（JSON） |
| POST | `/me/delete` | 提交数据删除申请 |
| GET | `/me/entitlements` | 我的权益 |
| GET/POST | `/me/notifications` | 列表 / 全部标为已读 |
| PATCH | `/me/notifications/[id]` | 单条已读 |

## 愿望盒
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/POST | `/boxes` | 我的盒子 / 创建 |
| GET/PATCH/DELETE | `/boxes/[id]` | 详情 / 更新 / 归档切换 |
| GET | `/boxes/[id]/members` | 成员列表 |
| PATCH/DELETE | `/boxes/[id]/members/[userId]` | 改角色 / 移除 |
| POST | `/boxes/[id]/leave` | 退出 |
| POST | `/boxes/[id]/transfer` | 转移所有权 `{ targetUserId }` |
| GET/POST | `/boxes/[id]/invitations` | 邀请列表 / 创建（返回一次性 `token`） |
| DELETE | `/boxes/[id]/invitations/[invitationId]` | 撤销邀请 |
| GET/POST | `/boxes/[id]/wishes` | 愿望列表（筛选：status/category/q/sort）/ 创建 |
| POST | `/boxes/[id]/draw` | 抽取（使用 `Idempotency-Key`） |
| GET | `/boxes/[id]/draws` | 抽取历史 |
| GET | `/boxes/[id]/activities` | 时间轴（month/member/category 筛选） |
| GET | `/boxes/[id]/statistics` | 统计 |
| GET | `/boxes/[id]/memories` | 纪念卡列表 |
| GET/POST | `/boxes/[id]/categories` | 分类列表 / 新增 |

## 邀请（公开/成员）
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/invitations/[token]` | 公开预览邀请信息 |
| POST | `/invitations/accept` | 登录后接受 `{ token }`（幂等） |

## 愿望
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/PATCH/DELETE | `/wishes/[id]` | 详情 / 更新 / 删除 |
| POST | `/wishes/[id]/start` | 开始完成（selected→in_progress） |
| POST | `/wishes/[id]/skip` | 跳过 |
| POST | `/wishes/[id]/favorite` | 收藏切换 |
| POST | `/wishes/[id]/archive` | 归档已完成 |
| GET/POST | `/wishes/[id]/completion` | 最新完成 / 提交完成 |
| GET/POST | `/wishes/[id]/comments` | 留言列表 / 新增 |
| PATCH/DELETE | `/comments/[id]` | 编辑 / 删除留言 |

## 完成确认
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/completions/[id]` | 完成详情 + 成员确认进度 |
| POST | `/completions/[id]/confirm` | 确认（全员达成即结算） |
| POST | `/completions/[id]/withdraw` | 提交者撤回 |

## 纪念与分享
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET/PATCH | `/memories/[id]` | 纪念卡 / 切换主题 |
| GET/POST | `/memories/[id]/shares` | 分享链接列表 / 生成（一次性 `token`） |
| DELETE | `/memories/[id]/shares/[linkId]` | 撤销分享 |
| GET | `/share/[token]` | **公开**只读纪念卡 |

## 商城与订单
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/products` | 商品目录 |
| GET/POST | `/orders` | 我的订单 / 下单（幂等） |
| GET | `/orders/[id]` | 订单详情 |
| POST | `/orders/[id]/pay` | 模拟支付（生产默认关闭） |

## 其他
| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/health` | 健康检查 |
| POST | `/feedback` | 意见反馈 |
