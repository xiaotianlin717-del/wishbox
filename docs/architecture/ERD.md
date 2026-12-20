# 数据模型（ERD）与行级安全摘要

> 运行时实现见 `lib/server/db.ts`；生产等价结构见 `supabase/migrations/0001_init.sql`（第 1 节为关系概览，第 2 节为 RLS）。

## 1. 实体关系

```
profiles(用户)
  ├─< user_preferences          1:1 偏好
  ├─< box_members >─ wish_boxes  N:M 成员关系(带角色)
  ├─< wishes(created_by)         作者
  ├─< comments / favorites
  ├─< orders ─< payment_events / entitlements
  └─< notifications / deletion_requests

wish_boxes(愿望盒)
  ├─< box_members
  ├─< invitations(令牌哈希)
  ├─< categories(box_id 可空=全局)
  ├─< wishes ──< favorites / comments
  │        └──< completions ──< confirmations
  ├─< draws(抽取记录, 幂等键唯一)
  ├─< activities(时间轴)
  └─< memory_cards ──< share_links(令牌哈希)

products(商品) ─< orders ─< entitlements
audit_logs / feedback 独立审计与反馈
```

### 关键约束

- `wish_boxes`: `couple` 类型强制 `member_limit = 2`。
- `box_members`: `unique(box_id, user_id)`；角色 `owner/admin/member`。
- `invitations`: `token_hash unique`；`max_uses 1..20`；`revoked_at/expires_at/uses` 共同决定有效性。
- `wishes`: `wishes_one_active_idx` 部分唯一索引——同一盒最多一条活跃（`selected/in_progress/awaiting_confirmation`）。
- `draws`: `unique(box_id, drawn_by, idempotency_key)` 保证抽取幂等。
- `completions.required_member_ids`: 提交时的确认成员**快照**。
- `orders`: `unique(user_id, idempotency_key)`；`amount_cents` 为整数分。
- `entitlements`: `unique(user_id, product_id)` 防重复发放。

## 2. RLS（行级安全）摘要

所有业务表开启 RLS。核心策略：

| 表 | 读取 | 写入 |
| --- | --- | --- |
| profiles | 仅本人 | 仅本人 |
| wish_boxes | 盒成员 | 插入=owner 本人；更新=owner/admin |
| box_members | 盒成员 | 删除=owner/admin 或本人退出；增员仅经 RPC |
| invitations | owner/admin | owner/admin（客户端永不见 token_hash 明文） |
| wishes | `can_view_wish()`（成员 + 隐私规则） | 成员可插入自己的；作者或 owner/admin 可更新 |
| completions/confirmations | 盒成员 | 经服务端/RPC |
| memory_cards / share_links | 盒成员 | 盒成员 |
| orders / entitlements | 本人 | 本人 |
| products | 公开只读 | 仅服务端 |

**惊喜隐私函数**（取代简单的 `using(true)`）：

```sql
create function can_view_wish(wishes, uid) returns boolean
  select is_box_member(box_id, uid)
     and (visibility = 'public' or created_by = uid or status <> 'pending');
```

即：抽到（`status` 非 `pending`）之前，惊喜愿望对其他成员在数据库层面即不可读——即使未来出现新的查询入口也不会泄露。

## 3. RPC（SECURITY DEFINER）

- `accept_invitation(token)`：事务内校验 + 容量 + 幂等入盒。
- `draw_wish(box_id, idempotency_key)`：行锁串行 + 幂等 + 单一活跃 + 情侣首抽 + `order by random()`。

详见 `supabase/migrations/0001_init.sql`。
