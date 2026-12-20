# 05 · PostgreSQL 数据库设计

> 所属系列：WishBox V4.0 CSDN 全栈复现教程（共 30 篇）  
> 配套仓库：https://github.com/xiaotianlin717-del/wishbox

---

## 一、学习目标

1. 理解 WishBox 的 23 张业务表及其关系；
2. 掌握主键（UUID）、外键、枚举、唯一约束与索引设计；
3. 理解行级安全（RLS）策略的编写原则；
4. 知道生产环境如何执行 Migration 与种子数据。

---

## 二、技术背景

数据库设计围绕愿望盒与成员的 N:M 关系，以及愿望、抽取、完成、确认、纪念卡、订单等核心实体。本地原型用 JSON 文件模拟关系型存储，生产直接对接 PostgreSQL / Supabase，结构完全一致。

---

## 三、原理说明

- **主键**：全部使用 UUID（`gen_random_uuid()`），避免自增 ID 泄露业务量；
- **枚举**：`box_type`、`member_role`、`wish_status`、`completion_status` 等用 PostgreSQL ENUM；
- **唯一约束**：`box_members(box_id, user_id)`、`draws(box_id, drawn_by, idempotency_key)`；
- **部分唯一索引**：`wishes_one_active_idx` 保证同一愿望盒至多一条活跃（selected/in_progress/awaiting_confirmation）愿望；
- **金额**：全部使用整数分（`price_cents`），禁止浮点；
- **令牌**：邀请令牌与分享令牌仅在数据库保存 SHA-256 摘要，明文只下发一次。

---

## 四、架构图

```
wish_boxes (愿望盒)
 ├─ box_members (成员关系 N:M，含角色)
 ├─ invitations (邀请，token_hash 仅存哈希)
 ├─ categories (分类)
 ├─ wishes (愿望，created_by → profiles)
 │   ├─ favorites (收藏)
 │   ├─ comments (留言)
 │   └─ draws (抽取记录)
 ├─ completions (完成申请)
 │   ├─ confirmations (确认)
 │   └─ memory_cards (纪念卡片)
 │       └─ share_links (分享链接，token_hash)
 └─ activities (时间轴事件)

profiles (用户资料)
 ├─ user_preferences
 ├─ orders (订单)
 │   └─ payment_events
 └─ entitlements (权益)

audit_logs / deletion_requests / feedback (合规与审计)
```

---

## 五、对应文件路径

| 文件 | 用途 |
| :--- | :--- |
| `supabase/migrations/0001_init.sql` | 23 表 + 索引 + RLS + RPC |
| `supabase/migrations/0002_seed.sql` | 种子数据（商品、分类） |
| `lib/server/db.ts` | 本地原型 TypeScript 接口（与 SQL 一一对应） |
| `docs/architecture/ERD.md` | ERD 摘要 |

---

## 六、实际核心代码

### 6.1 关键表（supabase/migrations/0001_init.sql 片段）

```sql
create table wish_boxes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  type box_type not null default 'couple',
  member_limit int not null default 2 check (member_limit between 2 and 20),
  owner_id uuid not null references profiles(id),
  status text not null default 'active' check (status in ('active','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint couple_limit check (type <> 'couple' or member_limit = 2)
);

create table box_members (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role member_role not null default 'member',
  unique (box_id, user_id)
);

create table draws (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  drawn_by uuid not null references profiles(id),
  idempotency_key text not null,
  unique (box_id, drawn_by, idempotency_key)  -- 幂等约束
);

-- 单一活跃愿望：同一盒至多一条进行中
create unique index wishes_one_active_idx on wishes(box_id)
  where status in ('selected','in_progress','awaiting_confirmation');
```

### 6.2 RLS 策略（片段）

```sql
create policy "wishes read with privacy" on wishes for select
  using (can_view_wish(wishes, auth.uid()));

create function can_view_wish(p_wish wishes, p_user uuid)
returns boolean language sql security definer stable as $$
  select is_box_member(p_wish.box_id, p_user)
     and (p_wish.visibility = 'public' or p_wish.created_by = p_user or p_wish.status <> 'pending');
$$;
```

---

## 七、代码解释

- `wishes_one_active_idx` 利用 PostgreSQL 部分唯一索引，在数据库层强制「单一活跃愿望」，杜绝并发抽取导致多条活跃；
- `can_view_wish()` 用 `SECURITY DEFINER` 绕过 RLS 递归，在策略内部判断成员身份与惊喜模式，实现数据库层隐私脱敏；
- `unique (box_id, drawn_by, idempotency_key)` 保证同一幂等键只落一条抽取记录。

---

## 八、运行命令

```bash
# 生产环境（Supabase）
supabase db push

# 或直接用 psql
psql -f supabase/migrations/0001_init.sql
psql -f supabase/migrations/0002_seed.sql
```

---

## 九、测试方法

| 测试项 | 方法 | 预期结果 |
| :--- | :--- | :--- |
| 单一活跃愿望 | 在同一盒并发抽取两次 | 第二次返回 `ACTIVE_WISH_EXISTS` |
| 幂等约束 | 同一键重复下单 | 返回 `IDEMPOTENCY_CONFLICT` |
| RLS 隔离 | 非成员身份查询他人愿望盒 | 返回空集 |
| 惊喜隐私 | 抽取前用他人成员查询惊喜愿望 | 标题/描述为脱敏内容 |

> 本地原型的等价逻辑在 `lib/server/db.ts` 的 `withTx()` 同步事务中实现，无需真实数据库即可测试。

---

## 十、实际运行结果

`supabase db push` 成功后，数据库中包含 23 张业务表，索引与 RLS 策略已生效。本地原型的 `tests/backend.test.mjs` 13 项集成用例全部通过（含事务、幂等、隐私脱敏）。

---

## 十一、常见问题

| 问题 | 解答 |
| :--- | :--- |
| 为什么不用自增 ID？ | UUID 避免泄露业务量，便于分布式与前后端解耦。 |
| RLS 如何测试？ | 生产环境需在 Supabase 中用不同 auth.uid() 模拟成员/非成员查询；本地原型已在服务层覆盖等价逻辑。 |
| 种子数据如何更新？ | 修改 `supabase/migrations/0002_seed.sql`，对 `products` 使用 `on conflict (id) do nothing` 保证幂等。 |

---

> 本文配套源码：`supabase/migrations/0001_init.sql`、`lib/server/db.ts`。完整仓库：https://github.com/xiaotianlin717-del/wishbox
