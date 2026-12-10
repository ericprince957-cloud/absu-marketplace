-- ABSU Connect social layer. Prepared for review; do not run on production until a
-- development database has been validated. Existing ABSU Trade tables are untouched.

create table if not exists public.social_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 2000),
  media_url text,
  created_at timestamptz not null default now()
);
create index if not exists social_posts_created_idx on public.social_posts (created_at desc);
create index if not exists social_posts_author_created_idx on public.social_posts (author_id, created_at desc);
alter table public.social_posts enable row level security;
grant select on public.social_posts to anon, authenticated;
grant insert, delete on public.social_posts to authenticated;

drop policy if exists social_posts_public_read on public.social_posts;
create policy social_posts_public_read on public.social_posts
for select to anon, authenticated
using (true);
drop policy if exists social_posts_owner_insert on public.social_posts;
create policy social_posts_owner_insert on public.social_posts
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and coalesce((select auth.jwt() ->> 'email_verified'), 'false') = 'true'
  and exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.is_suspended = false
  )
);
drop policy if exists social_posts_owner_or_admin_delete on public.social_posts;
create policy social_posts_owner_or_admin_delete on public.social_posts
for delete to authenticated
using (
  author_id = (select auth.uid())
  or exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')
);

create table if not exists public.social_post_likes (
  post_id uuid not null references public.social_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists social_post_likes_user_idx on public.social_post_likes (user_id, created_at desc);
alter table public.social_post_likes enable row level security;
grant select on public.social_post_likes to anon, authenticated;
grant insert, delete on public.social_post_likes to authenticated;
drop policy if exists social_post_likes_public_read on public.social_post_likes;
create policy social_post_likes_public_read on public.social_post_likes
for select to anon, authenticated using (true);
drop policy if exists social_post_likes_owner_insert on public.social_post_likes;
create policy social_post_likes_owner_insert on public.social_post_likes
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.social_posts p where p.id = post_id)
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended = false)
);
drop policy if exists social_post_likes_owner_delete on public.social_post_likes;
create policy social_post_likes_owner_delete on public.social_post_likes
for delete to authenticated using (user_id = (select auth.uid()));

create table if not exists public.social_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.social_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists social_post_comments_post_created_idx on public.social_post_comments (post_id, created_at asc);
alter table public.social_post_comments enable row level security;
grant select on public.social_post_comments to anon, authenticated;
grant insert, delete on public.social_post_comments to authenticated;
drop policy if exists social_post_comments_public_read on public.social_post_comments;
create policy social_post_comments_public_read on public.social_post_comments
for select to anon, authenticated using (exists (select 1 from public.social_posts p where p.id = post_id));
drop policy if exists social_post_comments_owner_insert on public.social_post_comments;
create policy social_post_comments_owner_insert on public.social_post_comments
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and coalesce((select auth.jwt() ->> 'email_verified'), 'false') = 'true'
  and exists (select 1 from public.social_posts p where p.id = post_id)
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended = false)
);
drop policy if exists social_post_comments_owner_or_admin_delete on public.social_post_comments;
create policy social_post_comments_owner_or_admin_delete on public.social_post_comments
for delete to authenticated using (
  author_id = (select auth.uid())
  or exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')
);

create table if not exists public.social_follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint social_follows_not_self check (follower_id <> followed_id)
);
create index if not exists social_follows_followed_idx on public.social_follows (followed_id, created_at desc);
alter table public.social_follows enable row level security;
grant select on public.social_follows to anon, authenticated;
grant insert, delete on public.social_follows to authenticated;
drop policy if exists social_follows_public_read on public.social_follows;
create policy social_follows_public_read on public.social_follows for select to anon, authenticated using (true);
drop policy if exists social_follows_owner_insert on public.social_follows;
create policy social_follows_owner_insert on public.social_follows
for insert to authenticated with check (
  follower_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended = false)
);
drop policy if exists social_follows_owner_delete on public.social_follows;
create policy social_follows_owner_delete on public.social_follows
for delete to authenticated using (follower_id = (select auth.uid()));

create table if not exists public.social_blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint social_blocks_not_self check (blocker_id <> blocked_id)
);
alter table public.social_blocks enable row level security;
grant select, insert, delete on public.social_blocks to authenticated;
drop policy if exists social_blocks_owner_all on public.social_blocks;
create policy social_blocks_owner_all on public.social_blocks
for all to authenticated
using (blocker_id = (select auth.uid()))
with check (blocker_id = (select auth.uid()));

create table if not exists public.social_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.social_posts(id) on delete cascade,
  reported_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  created_at timestamptz not null default now(),
  constraint social_reports_target_required check (post_id is not null or reported_user_id is not null)
);
create index if not exists social_reports_status_created_idx on public.social_reports (status, created_at desc);
alter table public.social_reports enable row level security;
grant insert, select on public.social_reports to authenticated;
drop policy if exists social_reports_owner_insert on public.social_reports;
create policy social_reports_owner_insert on public.social_reports
for insert to authenticated with check (
  reporter_id = (select auth.uid())
  and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended = false)
);
drop policy if exists social_reports_admin_read on public.social_reports;
create policy social_reports_admin_read on public.social_reports
for select to authenticated using (
  exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')
);

-- No client-side update grants are issued for moderation status or report ownership.

-- Keep block lists private while still enforcing mutual blocking in feed reads.
create schema if not exists private;
create or replace function private.is_social_blocked(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $
  select (select auth.uid()) is not null and exists (
    select 1
    from public.social_blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = target_user_id)
       or (b.blocker_id = target_user_id and b.blocked_id = (select auth.uid()))
  );
$;
revoke all on function private.is_social_blocked(uuid) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_social_blocked(uuid) to anon, authenticated;

drop policy if exists social_posts_public_read on public.social_posts;
create policy social_posts_public_read on public.social_posts
for select to anon, authenticated
using (not private.is_social_blocked(author_id));
