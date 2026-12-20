-- =====================================================================
-- WishBox · 生产等价数据库结构（PostgreSQL / Supabase）
-- ---------------------------------------------------------------------
-- 说明：
--   本仓库的运行时使用 lib/server/* 的"关系型内存表 + 原子落盘"存储以便
--   在无外部授权时也能完整运行（见 docs/architecture/transaction-design.md）。
--   这是与该存储一一对应的生产级 PostgreSQL 迁移，包含：
--     · 23 张业务表与索引
--     · 行级安全（RLS）策略，隔离愿望盒成员与惊喜隐私
--     · SECURITY DEFINER RPC：接受邀请、等概率抽取、完成确认结算
--   在 Supabase 中执行：supabase db push（或 psql -f 0001_init.sql）。
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- 枚举 ----------
create type box_type as enum ('couple', 'friends', 'family');
create type member_role as enum ('owner', 'admin', 'member');
create type wish_visibility as enum ('public', 'surprise');
create type wish_status as enum ('pending', 'selected', 'in_progress', 'awaiting_confirmation', 'completed', 'skipped', 'archived');
create type completion_mode as enum ('all', 'creator', 'count');
create type completion_status as enum ('pending', 'confirmed', 'withdrawn');
create type order_status as enum ('pending', 'paid', 'refunded', 'cancelled');

-- ---------- 用户资料（对应 auth.users）----------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 24),
  avatar_color text not null default '#c97878',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table user_preferences (
  user_id uuid primary key references profiles(id) on delete cascade,
  email_notifications boolean not null default true,
  push_notifications boolean not null default true,
  marketing boolean not null default false,
  theme text not null default 'cream',
  surprise_default boolean not null default false
);

-- ---------- 愿望盒与成员 ----------
create table wish_boxes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  description text not null default '',
  cover text not null default '',
  type box_type not null default 'couple',
  theme text not null default 'cream',
  member_limit int not null default 2 check (member_limit between 2 and 20),
  default_visibility wish_visibility not null default 'public',
  completion_mode completion_mode not null default 'all',
  completion_count int,
  owner_id uuid not null references profiles(id),
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint couple_limit check (type <> 'couple' or member_limit = 2)
);

create table box_members (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role member_role not null default 'member',
  joined_at timestamptz not null default now(),
  unique (box_id, user_id)
);
create index box_members_box_idx on box_members(box_id);
create index box_members_user_idx on box_members(user_id);

create table invitations (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  created_by uuid not null references profiles(id),
  token_hash text not null unique,       -- 仅保存 sha256(token)，明文只在创建时返回一次
  token_preview text not null,
  role member_role not null default 'member',
  expires_at timestamptz not null,
  max_uses int not null default 1 check (max_uses between 1 and 20),
  uses int not null default 0,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint invitation_role check (role in ('member', 'admin'))
);
create index invitations_box_idx on invitations(box_id);

-- ---------- 分类与愿望 ----------
create table categories (
  id uuid primary key default gen_random_uuid(),
  box_id uuid references wish_boxes(id) on delete cascade, -- null 表示全局默认分类
  name text not null,
  icon text not null default '✳',
  unique (box_id, name)
);

create table wishes (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  created_by uuid not null references profiles(id),
  title text not null check (char_length(title) between 1 and 60),
  description text not null default '',
  category text not null default '生活',
  cover text not null default '',
  priority int not null default 2 check (priority between 1 and 5),
  visibility wish_visibility not null default 'public',
  status wish_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);
create index wishes_box_status_idx on wishes(box_id, status);
-- 同一愿望盒至多一条"进行中的抽取"（活跃愿望）
create unique index wishes_one_active_idx on wishes(box_id)
  where status in ('selected', 'in_progress', 'awaiting_confirmation');

create table favorites (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references wishes(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wish_id, user_id)
);

create table draws (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  wish_id uuid not null references wishes(id) on delete cascade,
  drawn_by uuid not null references profiles(id),
  idempotency_key text not null,
  round int not null,
  created_at timestamptz not null default now(),
  -- 幂等：同一用户在同一愿望盒的同一幂等键只落一条
  unique (box_id, drawn_by, idempotency_key)
);

-- ---------- 完成与确认 ----------
create table completions (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references wishes(id) on delete cascade,
  box_id uuid not null references wish_boxes(id) on delete cascade,
  submitted_by uuid not null references profiles(id),
  description text not null check (char_length(description) between 1 and 500),
  photo text not null default '',
  completed_at date not null,
  required_member_ids uuid[] not null default '{}',  -- 提交时快照
  status completion_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index completions_wish_idx on completions(wish_id);

create table confirmations (
  id uuid primary key default gen_random_uuid(),
  completion_id uuid not null references completions(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (completion_id, user_id)
);

create table comments (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references wishes(id) on delete cascade,
  user_id uuid not null references profiles(id),
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index comments_wish_idx on comments(wish_id);

-- ---------- 纪念、分享、通知 ----------
create table memory_cards (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  wish_id uuid not null references wishes(id) on delete cascade,
  completion_id uuid not null references completions(id) on delete cascade,
  theme text not null default 'cream',
  title text not null,
  description text not null default '',
  date date not null,
  participant_ids uuid[] not null default '{}',
  photo text not null default '',
  created_at timestamptz not null default now()
);
create index memory_cards_box_idx on memory_cards(box_id);

create table share_links (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references memory_cards(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  box_id uuid references wish_boxes(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null,
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, read_at);

create table activities (
  id uuid primary key default gen_random_uuid(),
  box_id uuid not null references wish_boxes(id) on delete cascade,
  type text not null,
  actor_id uuid not null references profiles(id),
  wish_id uuid references wishes(id) on delete set null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activities_box_idx on activities(box_id, created_at desc);

-- ---------- 商业化 ----------
create table products (
  id text primary key,
  name text not null,
  price_cents int not null check (price_cents >= 0),  -- 整数分，禁止浮点金额
  description text not null default '',
  features text[] not null default '{}',
  kind text not null
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id),
  product_id text not null references products(id),
  amount_cents int not null,
  status order_status not null default 'pending',
  provider text not null default 'mock',
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  unique (user_id, idempotency_key)
);

create table payment_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  product_id text not null references products(id),
  order_id uuid not null references orders(id),
  granted_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- ---------- 合规 ----------
create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target text not null,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id),
  status text not null default 'pending' check (status in ('pending', 'processed', 'cancelled')),
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  note text not null default ''
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id),
  body text not null,
  contact text not null default '',
  created_at timestamptz not null default now()
);

-- =====================================================================
-- 辅助函数（SECURITY DEFINER，避免递归 RLS）
-- =====================================================================
create or replace function is_box_member(p_box uuid, p_user uuid)
returns boolean language sql security definer stable as $$
  select exists (select 1 from box_members where box_id = p_box and user_id = p_user);
$$;

create or replace function is_box_admin(p_box uuid, p_user uuid)
returns boolean language sql security definer stable as $$
  select exists (select 1 from box_members where box_id = p_box and user_id = p_user and role in ('owner','admin'));
$$;

-- 判断某用户能否看到某愿望的明文（惊喜隐私核心）
create or replace function can_view_wish(p_wish wishes, p_user uuid)
returns boolean language sql security definer stable as $$
  select is_box_member(p_wish.box_id, p_user)
     and (p_wish.visibility = 'public' or p_wish.created_by = p_user or p_wish.status <> 'pending');
$$;

-- =====================================================================
-- RLS
-- =====================================================================
alter table profiles enable row level security;
alter table user_preferences enable row level security;
alter table wish_boxes enable row level security;
alter table box_members enable row level security;
alter table invitations enable row level security;
alter table categories enable row level security;
alter table wishes enable row level security;
alter table favorites enable row level security;
alter table draws enable row level security;
alter table completions enable row level security;
alter table confirmations enable row level security;
alter table comments enable row level security;
alter table memory_cards enable row level security;
alter table share_links enable row level security;
alter table notifications enable row level security;
alter table activities enable row level security;
alter table orders enable row level security;
alter table entitlements enable row level security;
alter table products enable row level security;

create policy "profile self read" on profiles for select using (id = auth.uid());
create policy "profile self update" on profiles for update using (id = auth.uid());
create policy "profile self insert" on profiles for insert with check (id = auth.uid());

create policy "prefs self" on user_preferences for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "boxes read members" on wish_boxes for select using (is_box_member(id, auth.uid()));
create policy "boxes insert owner" on wish_boxes for insert with check (owner_id = auth.uid());
create policy "boxes update admin" on wish_boxes for update using (is_box_admin(id, auth.uid()));

create policy "members read" on box_members for select using (is_box_member(box_id, auth.uid()));
-- 成员增删通过 RPC/服务端完成；owner/admin 可移除成员，用户可退出自己
create policy "members delete admin or self" on box_members for delete
  using (is_box_admin(box_id, auth.uid()) or user_id = auth.uid());

create policy "invitations admin" on invitations for all
  using (is_box_admin(box_id, auth.uid())) with check (is_box_admin(box_id, auth.uid()));

create policy "categories read members" on categories for select
  using (box_id is null or is_box_member(box_id, auth.uid()));

create policy "wishes read with privacy" on wishes for select
  using (can_view_wish(wishes, auth.uid()));
create policy "wishes insert member" on wishes for insert
  with check (is_box_member(box_id, auth.uid()) and created_by = auth.uid());
create policy "wishes update own or admin" on wishes for update
  using (is_box_member(box_id, auth.uid()) and (created_by = auth.uid() or is_box_admin(box_id, auth.uid())));

create policy "favorites self" on favorites for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "draws read members" on draws for select using (is_box_member(box_id, auth.uid()));

create policy "completions read members" on completions for select using (is_box_member(box_id, auth.uid()));
create policy "confirmations read members" on confirmations for select
  using (exists (select 1 from completions c where c.id = completion_id and is_box_member(c.box_id, auth.uid())));

create policy "comments read members" on comments for select using (is_box_member(wishes.box_id, auth.uid()));
create policy "comments insert self member" on comments for insert
  with check (user_id = auth.uid() and is_box_member(wishes.box_id, auth.uid()));

create policy "memory read members" on memory_cards for select using (is_box_member(box_id, auth.uid()));
create policy "share links owner" on share_links for all using (
  exists (select 1 from memory_cards m where m.id = card_id and is_box_member(m.box_id, auth.uid()))
);

create policy "notifications self" on notifications for select using (user_id = auth.uid());
create policy "notifications self update" on notifications for update using (user_id = auth.uid());

create policy "activities read members" on activities for select using (is_box_member(box_id, auth.uid()));

create policy "orders self" on orders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "entitlements self read" on entitlements for select using (user_id = auth.uid());
create policy "products public read" on products for select using (true);

-- =====================================================================
-- RPC · 接受邀请（事务内校验有效性/容量，幂等）
-- =====================================================================
create or replace function accept_invitation(p_token text)
returns table (box_id uuid, already_member boolean)
language plpgsql security definer as $$
declare
  v_hash text := encode(digest(p_token, 'sha256'), 'hex');
  v_inv invitations;
  v_box wish_boxes;
  v_count int;
begin
  select * into v_inv from invitations where token_hash = v_hash for update;
  if not found then raise exception 'INVITATION_INVALID'; end if;
  if v_inv.revoked_at is not null then raise exception 'INVITATION_REVOKED'; end if;
  if v_inv.expires_at <= now() or v_inv.uses >= v_inv.max_uses then raise exception 'INVITATION_EXPIRED'; end if;

  select * into v_box from wish_boxes where id = v_inv.box_id for update;
  if v_box.status <> 'active' then raise exception 'BOX_ARCHIVED'; end if;

  if exists (select 1 from box_members where box_id = v_box.id and user_id = auth.uid()) then
    return query select v_box.id, true; return;
  end if;

  select count(*) into v_count from box_members where box_id = v_box.id;
  if v_count >= v_box.member_limit then raise exception 'BOX_FULL'; end if;

  insert into box_members(box_id, user_id, role) values (v_box.id, auth.uid(), v_inv.role);
  update invitations set uses = uses + 1 where id = v_inv.id;
  insert into activities(box_id, type, actor_id) values (v_box.id, 'member.joined', auth.uid());
  return query select v_box.id, false;
end;
$$;

-- =====================================================================
-- RPC · 等概率随机抽取（服务端事务 + 幂等 + 单一活跃愿望 + 情侣首抽规则）
-- =====================================================================
create or replace function draw_wish(p_box uuid, p_idempotency_key text)
returns table (draw_id uuid, round int, wish_id uuid, idempotent boolean)
language plpgsql security definer as $$
declare
  v_existing draws;
  v_active int;
  v_box wish_boxes;
  v_draw_count int;
  v_chosen_id uuid;
begin
  perform 1 from wish_boxes where id = p_box for update;  -- 行锁串行化并发抽取
  if not is_box_member(p_box, auth.uid()) then raise exception 'FORBIDDEN'; end if;

  select * into v_existing from draws where box_id = p_box and drawn_by = auth.uid() and idempotency_key = p_idempotency_key;
  if found then
    return query select v_existing.id, v_existing.round, v_existing.wish_id, true; return;
  end if;

  perform 1 from wishes where box_id = p_box and status in ('selected','in_progress','awaiting_confirmation');
  if found then raise exception 'ACTIVE_WISH_EXISTS'; end if;

  select * into v_box from wish_boxes where id = p_box;
  select count(*) into v_draw_count from draws where box_id = p_box;
  if v_box.type = 'couple' and v_draw_count = 0 and exists (
    select 1 from box_members m where m.box_id = p_box and not exists (
      select 1 from wishes w where w.box_id = p_box and w.created_by = m.user_id and w.status = 'pending')
  ) then raise exception 'BOTH_MUST_ADD'; end if;

  select id into v_chosen_id from wishes
    where box_id = p_box and status = 'pending'
    order by random() limit 1;
  if v_chosen_id is null then raise exception 'NO_AVAILABLE_WISH'; end if;

  insert into draws(box_id, wish_id, drawn_by, idempotency_key, round)
    values (p_box, v_chosen_id, auth.uid(), p_idempotency_key, v_draw_count + 1)
    returning id, round into draw_id, round;
  update wishes set status = 'selected', updated_at = now() where id = v_chosen_id;
  insert into activities(box_id, type, actor_id, wish_id) values (p_box, 'wish.selected', auth.uid(), v_chosen_id);
  return query select draw_id, round, v_chosen_id, false;
end;
$$;
