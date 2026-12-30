-- ABSU Trade Hux + commission foundation.
-- This migration changes schema and future workflow rules only.
-- It does NOT update/delete existing profiles, auth.users, products, images,
-- accommodation listings, orders, order items, or historical payments.
-- Apply only after a current recoverable production backup is verified.

begin;

-- Role choices are permissions, not public profile data.
alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles
  add constraint user_roles_role_check
  check (role = any (array['student'::text, 'seller'::text, 'hux_agent'::text, 'admin'::text]));

create table if not exists public.account_intents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_role text not null check (requested_role in ('seller','hux_agent')),
  created_at timestamptz not null default now()
);
alter table public.account_intents enable row level security;
drop policy if exists account_intents_select_own on public.account_intents;
create policy account_intents_select_own on public.account_intents
  for select to authenticated using (user_id = (select auth.uid()));
grant select on public.account_intents to authenticated;
revoke insert, update, delete on public.account_intents from anon, authenticated;

create table if not exists public.hux_agents (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  full_name text not null,
  agency_name text,
  bio text,
  location text,
  service_areas text[] not null default '{}',
  phone text,
  email text,
  whatsapp text,
  show_phone boolean not null default false,
  show_email boolean not null default false,
  show_whatsapp boolean not null default false,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','reviewing','verified','rejected','suspended')),
  verification_document_path text,
  verification_note text,
  verified_by uuid references public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.hux_agents enable row level security;
drop policy if exists hux_agents_select_own_admin on public.hux_agents;
create policy hux_agents_select_own_admin on public.hux_agents
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
drop policy if exists hux_agents_update_own on public.hux_agents;
create policy hux_agents_update_own on public.hux_agents
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
grant select on public.hux_agents to authenticated;
grant update (full_name, agency_name, bio, location, service_areas, phone, email, whatsapp,
              show_phone, show_email, show_whatsapp, updated_at) on public.hux_agents to authenticated;
revoke insert, delete on public.hux_agents from anon, authenticated;
revoke update (verification_status, verification_document_path, verification_note, verified_by, verified_at, user_id)
  on public.hux_agents from anon, authenticated;

create table if not exists public.hux_agent_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.hux_agents(user_id) on delete restrict,
  payment_id uuid unique references public.payments(id) on delete restrict,
  reference text not null unique,
  amount_kobo integer not null default 150000 check (amount_kobo = 150000),
  status text not null default 'pending'
    check (status in ('pending','active','expired','failed','cancelled','refunded')),
  period_start timestamptz,
  period_end timestamptz,
  paystack_transaction_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.hux_agent_subscriptions enable row level security;
drop policy if exists hux_subscriptions_select_own_admin on public.hux_agent_subscriptions;
create policy hux_subscriptions_select_own_admin on public.hux_agent_subscriptions
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
grant select on public.hux_agent_subscriptions to authenticated;
revoke insert, update, delete on public.hux_agent_subscriptions from anon, authenticated;
create index if not exists hux_agent_subscriptions_user_period_idx
  on public.hux_agent_subscriptions(user_id, period_end desc);

create table if not exists public.seller_payout_accounts (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  bank_code text not null,
  bank_name text not null,
  account_name text not null,
  account_number_last4 text not null check (account_number_last4 ~ '^[0-9]{4}$'),
  paystack_subaccount_code text unique not null,
  status text not null default 'active' check (status in ('pending','active','failed','disabled')),
  verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.seller_payout_accounts enable row level security;
drop policy if exists seller_payout_accounts_select_own_admin on public.seller_payout_accounts;
create policy seller_payout_accounts_select_own_admin on public.seller_payout_accounts
  for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
grant select on public.seller_payout_accounts to authenticated;
revoke insert, update, delete on public.seller_payout_accounts from anon, authenticated;

create table if not exists public.marketplace_commissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  seller_id uuid not null references public.profiles(id) on delete restrict,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  product_subtotal_kobo bigint not null check (product_subtotal_kobo >= 0),
  commission_rate_bps integer not null default 1000 check (commission_rate_bps = 1000),
  platform_commission_kobo bigint not null check (platform_commission_kobo >= 0),
  seller_earnings_kobo bigint not null check (seller_earnings_kobo >= 0),
  paystack_fee_kobo bigint not null default 0 check (paystack_fee_kobo >= 0),
  net_platform_commission_kobo bigint not null check (net_platform_commission_kobo >= 0),
  status text not null default 'pending'
    check (status in ('pending','processing','paid','failed','refunded','adjusted')),
  paystack_reference text unique,
  paystack_transaction_id text unique,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint marketplace_commission_split_check
    check (platform_commission_kobo + seller_earnings_kobo = product_subtotal_kobo)
);
alter table public.marketplace_commissions enable row level security;
drop policy if exists marketplace_commissions_seller_admin_read on public.marketplace_commissions;
create policy marketplace_commissions_seller_admin_read on public.marketplace_commissions
  for select to authenticated
  using (seller_id = (select auth.uid()) or public.is_admin());
grant select on public.marketplace_commissions to authenticated;
revoke insert, update, delete on public.marketplace_commissions from anon, authenticated;
create index if not exists marketplace_commissions_seller_created_idx
  on public.marketplace_commissions(seller_id, created_at desc);
create index if not exists marketplace_commissions_status_created_idx
  on public.marketplace_commissions(status, created_at desc);

alter table public.hux_agents
  add column if not exists automated_check_status text not null default 'pending'
    check (automated_check_status in ('pending','passed','flagged')),
  add column if not exists automated_check_notes jsonb not null default '[]'::jsonb,
  add column if not exists document_sha256 text,
  add column if not exists last_automated_check_at timestamptz;

create or replace function public.has_active_hux_subscription(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.hux_agents a
    join public.hux_agent_subscriptions s on s.user_id = a.user_id
    where a.user_id = uid
      and a.verification_status = 'verified'
      and s.status = 'active'
      and s.period_end > now()
  );
$function$;

alter table public.hux_agent_subscriptions add column if not exists renewal_reminder_sent_at timestamptz;

create table if not exists public.property_enquiries (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.accommodation_listings(id) on delete restrict,
  agent_id uuid not null references public.hux_agents(user_id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  message text not null check (char_length(btrim(message)) between 5 and 1500),
  preferred_contact text not null default 'platform'
    check (preferred_contact in ('platform','phone','email','whatsapp')),
  status text not null default 'new'
    check (status in ('new','responded','closed','spam')),
  agent_response text,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.property_enquiries add column if not exists agent_response text;
alter table public.property_enquiries add column if not exists responded_at timestamptz;
alter table public.property_enquiries enable row level security;
drop policy if exists property_enquiries_participant_read on public.property_enquiries;
create policy property_enquiries_participant_read on public.property_enquiries
  for select to authenticated
  using (customer_id = (select auth.uid()) or agent_id = (select auth.uid()) or public.is_admin());
drop policy if exists property_enquiries_customer_insert on public.property_enquiries;
create policy property_enquiries_customer_insert on public.property_enquiries
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.accommodation_listings l
      where l.id = listing_id and l.owner_id = agent_id and l.status = 'approved'
        and public.has_active_hux_subscription(agent_id)
    )
  );
drop policy if exists property_enquiries_agent_update on public.property_enquiries;
create policy property_enquiries_agent_update on public.property_enquiries
  for update to authenticated
  using (agent_id = (select auth.uid()) or public.is_admin())
  with check (agent_id = (select auth.uid()) or public.is_admin());
grant select, insert on public.property_enquiries to authenticated;
revoke update on public.property_enquiries from anon, authenticated;
grant update (status, agent_response, responded_at, updated_at) on public.property_enquiries to authenticated;
revoke delete on public.property_enquiries from anon, authenticated;
create index if not exists property_enquiries_agent_created_idx
  on public.property_enquiries(agent_id, created_at desc);
create index if not exists property_enquiries_customer_created_idx
  on public.property_enquiries(customer_id, created_at desc);

create table if not exists public.property_viewing_requests (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.accommodation_listings(id) on delete restrict,
  agent_id uuid not null references public.hux_agents(user_id) on delete restrict,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  requested_for timestamptz not null,
  note text,
  status text not null default 'requested'
    check (status in ('requested','confirmed','rescheduled','completed','cancelled','declined')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.property_viewing_requests enable row level security;
drop policy if exists property_viewing_requests_participant_read on public.property_viewing_requests;
create policy property_viewing_requests_participant_read on public.property_viewing_requests
  for select to authenticated
  using (customer_id = (select auth.uid()) or agent_id = (select auth.uid()) or public.is_admin());
drop policy if exists property_viewing_requests_customer_insert on public.property_viewing_requests;
create policy property_viewing_requests_customer_insert on public.property_viewing_requests
  for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and requested_for > now()
    and exists (
      select 1 from public.accommodation_listings l
      where l.id = listing_id and l.owner_id = agent_id and l.status = 'approved'
        and public.has_active_hux_subscription(agent_id)
    )
  );
drop policy if exists property_viewing_requests_agent_update on public.property_viewing_requests;
create policy property_viewing_requests_agent_update on public.property_viewing_requests
  for update to authenticated
  using (agent_id = (select auth.uid()) or public.is_admin())
  with check (agent_id = (select auth.uid()) or public.is_admin());
grant select, insert on public.property_viewing_requests to authenticated;
revoke update on public.property_viewing_requests from anon, authenticated;
grant update (status, updated_at) on public.property_viewing_requests to authenticated;
revoke delete on public.property_viewing_requests from anon, authenticated;
create index if not exists property_viewing_requests_agent_date_idx
  on public.property_viewing_requests(agent_id, requested_for);

-- Additive listing lifecycle fields. Existing listing rows are not updated.
alter table public.accommodation_listings
  add column if not exists availability_status text,
  add column if not exists last_confirmed_at timestamptz,
  add column if not exists next_confirmation_at timestamptz,
  add column if not exists reminder_stage smallint,
  add column if not exists rented_at timestamptz,
  add column if not exists sold_at timestamptz;

alter table public.accommodation_listings
  drop constraint if exists accommodation_listings_availability_status_check;
alter table public.accommodation_listings
  add constraint accommodation_listings_availability_status_check
  check (availability_status is null or availability_status in
    ('available','limited','pending_inspection','rented','sold','unconfirmed'));
create index if not exists accommodation_listings_availability_due_idx
  on public.accommodation_listings(next_confirmation_at)
  where status = 'approved' and availability_status in ('available','limited','pending_inspection');

create table if not exists public.accommodation_availability_events (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.accommodation_listings(id) on delete restrict,
  actor_id uuid not null references public.profiles(id) on delete restrict,
  previous_status text,
  new_status text not null check (new_status in
    ('available','limited','pending_inspection','rented','sold','unconfirmed')),
  created_at timestamptz not null default now()
);
alter table public.accommodation_availability_events enable row level security;
drop policy if exists accommodation_availability_events_owner_admin_read on public.accommodation_availability_events;
create policy accommodation_availability_events_owner_admin_read on public.accommodation_availability_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.accommodation_listings l
      where l.id = listing_id and l.owner_id = (select auth.uid()))
  );
grant select on public.accommodation_availability_events to authenticated;
revoke insert, update, delete on public.accommodation_availability_events from anon, authenticated;

-- Keep private contact details out of direct public table reads.
-- App pages will use safe listing fields and this RPC for the agent's opted-in public contacts.
create or replace function public.get_public_hux_agent_profile(p_user_id uuid)
returns table (
  user_id uuid,
  full_name text,
  agency_name text,
  bio text,
  location text,
  service_areas text[],
  verification_status text,
  phone text,
  email text,
  whatsapp text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    a.user_id, a.full_name, a.agency_name, a.bio, a.location, a.service_areas,
    a.verification_status,
    case when a.show_phone then a.phone else null end,
    case when a.show_email then a.email else null end,
    case when a.show_whatsapp then a.whatsapp else null end,
    a.created_at
  from public.hux_agents a
  where a.user_id = p_user_id
    and a.verification_status = 'verified'
    and exists (
      select 1 from public.hux_agent_subscriptions s
      where s.user_id = a.user_id and s.status = 'active' and s.period_end > now()
    );
$function$;
revoke all on function public.get_public_hux_agent_profile(uuid) from public;
grant execute on function public.get_public_hux_agent_profile(uuid) to anon, authenticated;

create or replace function public.is_hux_agent(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_roles r
    join public.profiles p on p.id = r.user_id
    where r.user_id = uid and r.role = 'hux_agent' and not p.is_suspended
  );
$function$;

-- Seller access is now commission-based. Historical membership rows remain intact for audit;
-- they no longer gate product creation or editing.
create or replace function public.has_active_membership(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.user_roles r
    join public.profiles p on p.id = r.user_id
    where r.user_id = uid and r.role = 'seller' and not p.is_suspended
  );
$function$;

-- New signups retain the selected role intent. Existing accounts are not rewritten.
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  requested_role text := new.raw_user_meta_data->>'account_type';
begin
  insert into public.profiles(id,email,full_name,phone)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'phone','')
  )
  on conflict(id) do update set email=excluded.email;

  insert into public.user_roles(user_id,role)
  values(new.id,'student')
  on conflict do nothing;

  if requested_role in ('seller','hux_agent') then
    insert into public.account_intents(user_id,requested_role)
    values(new.id,requested_role)
    on conflict(user_id) do update set requested_role=excluded.requested_role;
  end if;

  if requested_role = 'hux_agent' then
    insert into public.user_roles(user_id,role)
    values(new.id,'hux_agent')
    on conflict do nothing;

    insert into public.hux_agents(user_id,full_name,phone,email)
    values (
      new.id,
      coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'New Hux Agent'),
      nullif(new.raw_user_meta_data->>'phone',''),
      new.email
    )
    on conflict(user_id) do nothing;
  end if;

  return new;
end
$function$;

-- Approval no longer allocates a free seller slot or charges membership.
create or replace function public.review_seller_application(
  p_application_id uuid,
  p_approve boolean,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  app public.seller_applications%rowtype;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into app from public.seller_applications where id=p_application_id for update;
  if not found or app.status <> 'pending' then raise exception 'invalid_application'; end if;

  if p_approve and (
    app.business_name is null or length(trim(app.business_name)) < 2
    or app.description is null or length(trim(app.description)) < 10
    or app.phone is null or length(trim(app.phone)) < 10
    or app.location is null or length(trim(app.location)) < 2
    or not exists (
      select 1 from public.profiles p
      where p.id=app.user_id and p.full_name is not null and length(trim(p.full_name)) >= 2
    )
    or not exists (
      select 1 from auth.users u
      where u.id=app.user_id and u.email_confirmed_at is not null
    )
  ) then raise exception 'seller_details_required'; end if;

  update public.seller_applications
  set status=case when p_approve then 'approved' else 'rejected' end,
      admin_note=p_note,
      reviewed_by=(select auth.uid()),
      reviewed_at=now()
  where id=app.id;

  if p_approve then
    insert into public.user_roles(user_id,role)
    values(app.user_id,'seller')
    on conflict do nothing;
  end if;

  insert into public.notifications(user_id,title,body,link)
  values(
    app.user_id,
    'Seller application reviewed',
    case when p_approve
      then 'Your seller application was approved. You can now list products on ABSU Trade. ABSU Trade earns a 10% commission on successful sales; sellers retain 90%.'
      else coalesce(p_note,'Your seller application was rejected.')
    end,
    '/seller'
  );
end
$function$;

-- Revoke direct buyer access to seller/property owner contact columns.
-- Admin server pages use the service-role client after requireAdmin().
revoke select on public.accommodation_listings from anon, authenticated;
grant select (
  id, owner_id, advertiser_type, title, description, campus, neighbourhood,
  listing_type, rent_amount, payment_period, facilities, status, available_from,
  expires_at, created_at, updated_at, image_paths, spaces, availability_status,
  last_confirmed_at, next_confirmation_at, reminder_stage, rented_at, sold_at
) on public.accommodation_listings to anon, authenticated;
revoke all on function public.get_seller_contact(uuid) from public, anon, authenticated;

-- Hux subscription, verification and listing access controls.
create or replace function public.has_active_hux_subscription(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.hux_agents a
    join public.hux_agent_subscriptions s on s.user_id = a.user_id
    where a.user_id = uid
      and a.verification_status = 'verified'
      and s.status = 'active'
      and s.period_end > now()
  );
$function$;

create or replace function public.review_hux_agent(
  p_user_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_approve and not exists (
    select 1 from public.hux_agents a
    where a.user_id = p_user_id and a.automated_check_status in ('passed','flagged')
  ) then raise exception 'automated_checks_not_completed'; end if;
  update public.hux_agents
  set verification_status = case when p_approve then 'verified' else 'rejected' end,
      verification_note = p_note,
      verified_by = (select auth.uid()),
      verified_at = case when p_approve then now() else null end,
      updated_at = now()
  where user_id = p_user_id
    and verification_document_path is not null;
  if not found then raise exception 'agent_or_document_missing'; end if;

  insert into public.notifications(user_id,title,body,link)
  values(
    p_user_id,
    'Hux Agent verification reviewed',
    case when p_approve
      then 'Your Hux Agent profile has been verified. Complete your ₦1,500 / 30-day subscription to activate your public profile and accommodation listings.'
      else coalesce(p_note,'Your Hux Agent verification was not approved. Update your details and contact ABSU Trade support if you need help.')
    end,
    '/hux/onboarding'
  );
end
$function$;

create or replace function public.apply_hux_subscription_payment(
  p_reference text,
  p_amount_kobo integer,
  p_currency text,
  p_paystack_transaction_id text,
  p_paid_at timestamptz,
  p_metadata_user_id uuid,
  p_raw jsonb
)
returns table(duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  payment_row public.payments%rowtype;
  current_period_end timestamptz;
  new_period_start timestamptz;
  inserted_count integer;
begin
  select * into payment_row
  from public.payments
  where reference = p_reference and purpose = 'hux_subscription'
  for update;

  if not found then raise exception 'unknown_reference'; end if;
  if payment_row.amount_kobo <> 150000 or p_amount_kobo <> 150000 or p_currency <> 'NGN' then
    raise exception 'amount_or_currency_mismatch';
  end if;
  if p_metadata_user_id is not null and p_metadata_user_id <> payment_row.user_id then
    raise exception 'user_mismatch';
  end if;
  if not exists (
    select 1 from public.hux_agents a
    where a.user_id = payment_row.user_id and a.verification_status = 'verified'
  ) then raise exception 'agent_not_verified'; end if;

  if exists (
    select 1 from public.hux_agent_subscriptions s where s.reference = p_reference
  ) then
    return query select true;
    return;
  end if;

  if payment_row.status not in ('pending','success') then
    raise exception 'payment_not_pending';
  end if;

  select max(s.period_end) into current_period_end
  from public.hux_agent_subscriptions s
  where s.user_id = payment_row.user_id and s.status = 'active' and s.period_end > now();

  new_period_start := greatest(now(), coalesce(current_period_end, now()));

  update public.payments
  set status = 'success',
      paystack_transaction_id = p_paystack_transaction_id,
      paid_at = p_paid_at,
      raw = p_raw,
      updated_at = now()
  where id = payment_row.id;

  insert into public.hux_agent_subscriptions(
    user_id,payment_id,reference,amount_kobo,status,period_start,period_end,
    paystack_transaction_id,updated_at
  )
  values(
    payment_row.user_id,payment_row.id,p_reference,150000,'active',
    new_period_start,new_period_start + interval '30 days',
    p_paystack_transaction_id,now()
  )
  on conflict(reference) do nothing;

  get diagnostics inserted_count = row_count;
  return query select inserted_count = 0;
end
$function$;

revoke all on function public.apply_hux_subscription_payment(text,integer,text,text,timestamptz,uuid,jsonb) from public, anon, authenticated;
grant execute on function public.apply_hux_subscription_payment(text,integer,text,text,timestamptz,uuid,jsonb) to service_role;

-- Only approved, verified, subscribed Hux Agents may create new accommodation listings.
drop policy if exists accommodation_insert_owner on public.accommodation_listings;
create policy accommodation_insert_owner on public.accommodation_listings
  for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and not coalesce((select p.is_suspended from public.profiles p where p.id = (select auth.uid())), true)
    and advertiser_type = 'agent'
    and public.is_hux_agent((select auth.uid()))
    and public.has_active_hux_subscription((select auth.uid()))
  );

drop policy if exists accommodation_update_owner_admin on public.accommodation_listings;
create policy accommodation_update_owner_admin on public.accommodation_listings
  for update to authenticated
  using (
    (owner_id = (select auth.uid()) and public.is_hux_agent((select auth.uid())))
    or public.is_admin()
  )
  with check (
    (owner_id = (select auth.uid()) and public.is_hux_agent((select auth.uid())))
    or public.is_admin()
  );

drop policy if exists accommodation_read_public_or_owner on public.accommodation_listings;
create policy accommodation_read_public_or_owner on public.accommodation_listings
  for select to anon, authenticated
  using (
    (
      status = 'approved'
      and expires_at > now()
      and public.has_active_hux_subscription(owner_id)
      and coalesce(availability_status,'available') not in ('rented','sold','unconfirmed')
    )
    or owner_id = (select auth.uid())
    or public.is_admin()
  );

-- Marketplace checkout and commission accounting.
alter table public.payments
  add column if not exists order_id uuid references public.orders(id) on delete restrict,
  add column if not exists seller_id uuid references public.profiles(id) on delete restrict,
  add column if not exists product_subtotal_kobo bigint,
  add column if not exists expires_at timestamptz;

create index if not exists payments_marketplace_expiry_idx
  on public.payments(status, expires_at)
  where purpose = 'marketplace_order';

alter table public.marketplace_commissions
  drop constraint if exists marketplace_commissions_net_platform_commission_kobo_check;

create or replace function public.place_order(
  p_product_id uuid,
  p_quantity integer,
  p_note text,
  p_delivery_address text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  uid uuid;
  prod public.products%rowtype;
  oid uuid;
  address_value text;
begin
  uid := (select auth.uid());
  if uid is null then raise exception 'not_authenticated'; end if;
  if exists(select 1 from public.profiles where id = uid and is_suspended) then
    raise exception 'account_suspended';
  end if;

  address_value := nullif(trim(p_delivery_address), '');
  if address_value is null or length(address_value) < 5 or length(address_value) > 250 then
    raise exception 'invalid_delivery_address';
  end if;

  select * into prod from public.products where id = p_product_id for update;
  if not found or prod.status <> 'approved' then raise exception 'not_available'; end if;
  if prod.seller_id = uid then raise exception 'own_product'; end if;
  if p_quantity < 1 or p_quantity > prod.quantity then raise exception 'out_of_stock'; end if;
  if not exists (
    select 1 from public.seller_payout_accounts p
    where p.user_id = prod.seller_id and p.status = 'active'
  ) then raise exception 'seller_payout_not_ready'; end if;

  -- Reserve inventory while the customer completes Paystack checkout.
  update public.products set quantity = quantity - p_quantity where id = prod.id;
  insert into public.orders(buyer_id, seller_id, total, note, delivery_address)
  values(uid, prod.seller_id, prod.price * p_quantity, nullif(trim(p_note), ''), address_value)
  returning id into oid;

  insert into public.order_items(order_id, product_id, title, unit_price, quantity)
  values(oid, prod.id, prod.title, prod.price, p_quantity);

  return oid;
end
$function$;

-- Order reservation is a buyer action; do not expose the SECURITY DEFINER RPC to anonymous callers.
revoke all on function public.place_order(uuid,integer,text,text) from public, anon;
grant execute on function public.place_order(uuid,integer,text,text) to authenticated;

create or replace function public.release_order_reservation(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  order_row public.orders%rowtype;
  item_row record;
begin
  select * into order_row from public.orders where id = p_order_id for update;
  if not found or order_row.status <> 'pending' then return false; end if;
  for item_row in
    select product_id, quantity from public.order_items
    where order_id = order_row.id and product_id is not null
  loop
    update public.products set quantity = quantity + item_row.quantity where id = item_row.product_id;
  end loop;
  update public.orders set status = 'cancelled', updated_at = now() where id = order_row.id;
  return true;
end
$function$;
revoke all on function public.release_order_reservation(uuid) from public, anon, authenticated;
grant execute on function public.release_order_reservation(uuid) to service_role;

create or replace function public.release_marketplace_order(
  p_reference text,
  p_failure_status text,
  p_raw jsonb default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  payment_row public.payments%rowtype;
  order_row public.orders%rowtype;
  item_row record;
  previous_commission_status text;
begin
  if p_failure_status not in ('failed','abandoned') then raise exception 'invalid_failure_status'; end if;
  select * into payment_row from public.payments
  where reference = p_reference and purpose = 'marketplace_order'
  for update;
  if not found then raise exception 'unknown_reference'; end if;
  if payment_row.status in ('success','failed','abandoned') then return false; end if;

  if payment_row.order_id is not null then
    select * into order_row from public.orders where id = payment_row.order_id for update;
    if found and order_row.status = 'pending' then
      for item_row in
        select product_id, quantity from public.order_items
        where order_id = order_row.id and product_id is not null
      loop
        update public.products
        set quantity = quantity + item_row.quantity
        where id = item_row.product_id;
      end loop;
      update public.orders set status = 'cancelled', updated_at = now() where id = order_row.id;
    end if;

    select status into previous_commission_status
    from public.marketplace_commissions
    where order_id = payment_row.order_id
    for update;
    if found and previous_commission_status in ('pending','processing') then
      update public.marketplace_commissions
      set status = 'failed', updated_at = now()
      where order_id = payment_row.order_id;
      insert into public.marketplace_commission_events(commission_id,actor_id,from_status,to_status,note)
      select id,null,previous_commission_status,'failed','Paystack payment failed or expired; inventory reservation released.'
      from public.marketplace_commissions
      where order_id = payment_row.order_id;
    end if;
  end if;

  update public.payments
  set status = p_failure_status, raw = coalesce(p_raw, raw), updated_at = now()
  where id = payment_row.id;
  return true;
end
$function$;

create table if not exists public.marketplace_commission_events (
  id uuid primary key default gen_random_uuid(),
  commission_id uuid not null references public.marketplace_commissions(id) on delete restrict,
  actor_id uuid references public.profiles(id) on delete set null,
  from_status text,
  to_status text not null,
  note text not null,
  created_at timestamptz not null default now()
);
create index if not exists marketplace_commission_events_commission_idx
  on public.marketplace_commission_events(commission_id, created_at desc);
alter table public.marketplace_commission_events enable row level security;
drop policy if exists marketplace_commission_events_read_owner_admin on public.marketplace_commission_events;
create policy marketplace_commission_events_read_owner_admin on public.marketplace_commission_events
  for select to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.marketplace_commissions c
      where c.id = commission_id and c.seller_id = (select auth.uid())
    )
  );
grant select on public.marketplace_commission_events to authenticated;
revoke insert, update, delete on public.marketplace_commission_events from anon, authenticated;

create or replace function public.apply_marketplace_payment(
  p_reference text,
  p_amount_kobo bigint,
  p_currency text,
  p_paystack_transaction_id text,
  p_paid_at timestamptz,
  p_metadata_user_id uuid,
  p_metadata_order_id uuid,
  p_paystack_fee_kobo bigint,
  p_raw jsonb
)
returns table(duplicate boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  payment_row public.payments%rowtype;
  order_row public.orders%rowtype;
  commission_amount bigint;
  seller_amount bigint;
  platform_net bigint;
  previous_commission_status text;
begin
  select * into payment_row from public.payments
  where reference = p_reference and purpose = 'marketplace_order'
  for update;
  if not found then raise exception 'unknown_reference'; end if;
  if payment_row.status = 'success' and exists (
    select 1 from public.marketplace_commissions c where c.order_id = payment_row.order_id
  ) then
    return query select true;
    return;
  end if;
  if payment_row.status in ('failed','abandoned') then raise exception 'payment_already_released'; end if;
  if payment_row.amount_kobo <> p_amount_kobo or payment_row.currency <> p_currency or p_currency <> 'NGN' then
    raise exception 'amount_or_currency_mismatch';
  end if;
  if p_metadata_user_id is not null and p_metadata_user_id <> payment_row.user_id then
    raise exception 'buyer_mismatch';
  end if;
  if p_metadata_order_id is not null and p_metadata_order_id <> payment_row.order_id then
    raise exception 'order_mismatch';
  end if;
  if payment_row.order_id is null then raise exception 'order_missing'; end if;

  select * into order_row from public.orders where id = payment_row.order_id for update;
  if not found or order_row.buyer_id <> payment_row.user_id or order_row.seller_id <> payment_row.seller_id then
    raise exception 'order_party_mismatch';
  end if;
  if order_row.status <> 'pending' then raise exception 'order_not_pending'; end if;

  commission_amount := round(payment_row.product_subtotal_kobo::numeric * 0.10)::bigint;
  seller_amount := payment_row.product_subtotal_kobo - commission_amount;
  platform_net := commission_amount - greatest(coalesce(p_paystack_fee_kobo,0),0);

  select status into previous_commission_status
  from public.marketplace_commissions
  where order_id = payment_row.order_id
  for update;

  update public.payments
  set status = 'success',
      paystack_transaction_id = p_paystack_transaction_id,
      paid_at = p_paid_at,
      raw = p_raw,
      updated_at = now()
  where id = payment_row.id;

  insert into public.marketplace_commissions(
    order_id,seller_id,buyer_id,product_subtotal_kobo,commission_rate_bps,
    platform_commission_kobo,seller_earnings_kobo,paystack_fee_kobo,
    net_platform_commission_kobo,status,paystack_reference,paystack_transaction_id,updated_at
  )
  values(
    payment_row.order_id,order_row.seller_id,order_row.buyer_id,
    payment_row.product_subtotal_kobo,1000,commission_amount,seller_amount,
    greatest(coalesce(p_paystack_fee_kobo,0),0),platform_net,
    'processing',p_reference,p_paystack_transaction_id,now()
  )
  on conflict(order_id) do update set
    product_subtotal_kobo = excluded.product_subtotal_kobo,
    commission_rate_bps = excluded.commission_rate_bps,
    platform_commission_kobo = excluded.platform_commission_kobo,
    seller_earnings_kobo = excluded.seller_earnings_kobo,
    paystack_fee_kobo = excluded.paystack_fee_kobo,
    net_platform_commission_kobo = excluded.net_platform_commission_kobo,
    status = 'processing',
    paystack_reference = excluded.paystack_reference,
    paystack_transaction_id = excluded.paystack_transaction_id,
    updated_at = now();

  insert into public.marketplace_commission_events(commission_id,actor_id,from_status,to_status,note)
  select c.id,null,coalesce(previous_commission_status,'pending'),'processing','Paystack confirmed the order and commission split.'
  from public.marketplace_commissions c
  where c.order_id = payment_row.order_id;

  update public.orders set status = 'confirmed', updated_at = now() where id = order_row.id;

  insert into public.notifications(user_id,title,body,link)
  values
    (order_row.buyer_id,'Payment successful','Your ABSU Trade order has been paid. Track its progress from My Orders.','/dashboard/orders'),
    (order_row.seller_id,'Paid order received','A buyer has paid for an order. Open your seller dashboard to process it.','/seller/orders');

  return query select false;
end
$function$;

revoke all on function public.release_marketplace_order(text,text,jsonb) from public, anon, authenticated;
grant execute on function public.release_marketplace_order(text,text,jsonb) to service_role;
revoke all on function public.apply_marketplace_payment(text,bigint,text,text,timestamptz,uuid,uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.apply_marketplace_payment(text,bigint,text,text,timestamptz,uuid,uuid,bigint,jsonb) to service_role;

-- Seller public identity and buyer-to-seller comment channels are no longer public.
-- Item-request replies stay in-platform. Historical WhatsApp values remain stored
-- but are no longer selectable by buyers or sellers.
drop policy if exists item_request_responses_insert_seller on public.item_request_responses;
create policy item_request_responses_insert_seller on public.item_request_responses
  for insert to authenticated
  with check (
    seller_id = (select auth.uid())
    and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = 'seller')
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.is_suspended = false)
    and exists (
      select 1 from public.item_requests r
      where r.id = item_request_responses.request_id
        and r.status = 'open'
        and r.requester_id <> (select auth.uid())
    )
  );
revoke all on public.item_request_responses from public, anon, authenticated;
revoke select (id,request_id,seller_id,message,contact_whatsapp,created_at) on public.item_request_responses from public, anon, authenticated;
revoke insert (request_id,seller_id,message,contact_whatsapp) on public.item_request_responses from public, anon, authenticated;
grant select (id,request_id,message,created_at) on public.item_request_responses to authenticated;
grant insert (request_id,seller_id,message) on public.item_request_responses to authenticated;


revoke all on public.seller_public from public, anon, authenticated;
revoke all on public.product_comments from public, anon, authenticated;
revoke all on public.product_comment_replies from public, anon, authenticated;

-- Private verification documents are only accessible to the owning agent and admins.
drop policy if exists hux_verification_upload_own on storage.objects;
create policy hux_verification_upload_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'hux-agent-verification'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
drop policy if exists hux_verification_read_own_admin on storage.objects;
create policy hux_verification_read_own_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'hux-agent-verification'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin()
    )
  );

-- Private verification bucket; files are not publicly readable.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'hux-agent-verification',
  'hux-agent-verification',
  false,
  5242880,
  array['image/jpeg','image/png','application/pdf']
)
on conflict (id) do nothing;

-- Business settings. Existing seller membership settings are retained as legacy audit values.
insert into public.app_settings(key,value) values
  ('seller_commission_percent','10'::jsonb),
  ('hux_agent_monthly_price_kobo','150000'::jsonb),
  ('hux_agent_period_days','30'::jsonb),
  ('hux_availability_first_reminder_days','7'::jsonb),
  ('hux_availability_second_reminder_days','14'::jsonb),
  ('hux_availability_final_reminder_days','21'::jsonb),
  ('hux_availability_hide_after_days','30'::jsonb)
on conflict (key) do nothing;

-- Existing sellers receive an in-app request to add payout details.
-- This inserts notifications only; it does not change seller accounts or products.
insert into public.notifications(user_id,title,body,link)
select distinct r.user_id,
  'Add your bank details',
  'ABSU Trade has updated its seller payment system. Add and verify your bank details to receive payouts from future sales. Your existing store and listings remain unchanged.',
  '/seller/settings/payouts'
from public.user_roles r
where r.role='seller'
  and not exists (
    select 1 from public.seller_payout_accounts p where p.user_id=r.user_id
  );

create or replace function public.admin_set_commission_status(
  p_commission_id uuid,
  p_status text,
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  previous_status text;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('paid','failed','refunded','adjusted') then raise exception 'invalid_status'; end if;
  if length(trim(coalesce(p_note,''))) < 3 then raise exception 'note_required'; end if;

  select status into previous_status
  from public.marketplace_commissions
  where id = p_commission_id
  for update;
  if not found then raise exception 'commission_not_found'; end if;
  if not (
    (previous_status = 'processing' and p_status in ('paid','failed','refunded','adjusted'))
    or (previous_status = 'failed' and p_status in ('paid','refunded','adjusted'))
    or (previous_status = 'paid' and p_status in ('refunded','adjusted'))
  ) then raise exception 'invalid_commission_status_transition'; end if;

  update public.marketplace_commissions
  set status = p_status,
      settled_at = case when p_status = 'paid' then now() else settled_at end,
      updated_at = now()
  where id = p_commission_id;

  insert into public.marketplace_commission_events(commission_id,actor_id,from_status,to_status,note)
  values(p_commission_id,(select auth.uid()),previous_status,p_status,trim(p_note));
end
$function$;
revoke all on function public.admin_set_commission_status(uuid,text,text) from public, anon, authenticated;
grant execute on function public.admin_set_commission_status(uuid,text,text) to authenticated;

create table if not exists public.saved_accommodation_listings (
  user_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid not null references public.accommodation_listings(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, listing_id)
);
alter table public.saved_accommodation_listings enable row level security;
drop policy if exists saved_accommodation_owner_select on public.saved_accommodation_listings;
create policy saved_accommodation_owner_select on public.saved_accommodation_listings
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists saved_accommodation_owner_insert on public.saved_accommodation_listings;
create policy saved_accommodation_owner_insert on public.saved_accommodation_listings
  for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists saved_accommodation_owner_delete on public.saved_accommodation_listings;
create policy saved_accommodation_owner_delete on public.saved_accommodation_listings
  for delete to authenticated using (user_id = (select auth.uid()));
grant select, insert, delete on public.saved_accommodation_listings to authenticated;

create table if not exists public.accommodation_listing_views (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.accommodation_listings(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index if not exists accommodation_listing_views_listing_date_idx
  on public.accommodation_listing_views(listing_id, viewed_at desc);
alter table public.accommodation_listing_views enable row level security;
revoke all on public.accommodation_listing_views from public, anon, authenticated;

create or replace function public.hux_listing_view_counts()
returns table(listing_id uuid, views_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select v.listing_id, count(*)::bigint
  from public.accommodation_listing_views v
  join public.accommodation_listings l on l.id = v.listing_id
  where l.owner_id = (select auth.uid())
  group by v.listing_id;
$function$;
revoke all on function public.hux_listing_view_counts() from public, anon;
grant execute on function public.hux_listing_view_counts() to authenticated;

create or replace function public.update_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  uid uuid;
  order_row public.orders%rowtype;
  target uuid;
begin
  uid := (select auth.uid());
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into order_row from public.orders where id = p_order_id for update;
  if not found then raise exception 'not_found'; end if;

  if public.is_admin() and p_status = 'cancelled' then
    null;
  elsif public.is_admin() and order_row.status = 'confirmed' and p_status = 'completed' then
    null;
  elsif order_row.seller_id = uid and order_row.status = 'confirmed' and p_status = 'completed' then
    null;
  else
    raise exception 'invalid_transition';
  end if;

  -- Only unpaid legacy reservations return stock automatically. Paid orders require
  -- a verified refund and manual inventory decision before cancellation.
  if p_status = 'cancelled' and order_row.status = 'pending' then
    update public.products p
    set quantity = p.quantity + oi.quantity
    from public.order_items oi
    where oi.order_id = order_row.id and oi.product_id = p.id;
  end if;

  update public.orders set status = p_status, updated_at = now() where id = order_row.id;
  target := case when uid = order_row.buyer_id then order_row.seller_id else order_row.buyer_id end;
  insert into public.notifications(user_id,title,body,link)
  values(target,'Order updated','Your order status is now ' || p_status,'/dashboard/orders');
end
$function$;
revoke all on function public.update_order_status(uuid,text) from public, anon;
grant execute on function public.update_order_status(uuid,text) to authenticated;

create or replace function public.admin_commission_summary()
returns table(
  commission_count bigint,
  gross_commission_kobo bigint,
  paystack_fees_kobo bigint,
  net_platform_commission_kobo bigint,
  seller_earnings_kobo bigint,
  pending_count bigint,
  processing_count bigint,
  paid_count bigint,
  failed_count bigint,
  refunded_count bigint,
  adjusted_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query
  select
    count(*)::bigint,
    coalesce(sum(c.platform_commission_kobo) filter (where c.status in ('processing','paid')),0)::bigint,
    coalesce(sum(c.paystack_fee_kobo) filter (where c.status in ('processing','paid')),0)::bigint,
    coalesce(sum(c.net_platform_commission_kobo) filter (where c.status in ('processing','paid')),0)::bigint,
    coalesce(sum(c.seller_earnings_kobo) filter (where c.status in ('processing','paid')),0)::bigint,
    count(*) filter (where c.status='pending')::bigint,
    count(*) filter (where c.status='processing')::bigint,
    count(*) filter (where c.status='paid')::bigint,
    count(*) filter (where c.status='failed')::bigint,
    count(*) filter (where c.status='refunded')::bigint,
    count(*) filter (where c.status='adjusted')::bigint
  from public.marketplace_commissions c;
end
$function$;

create or replace function public.seller_commission_summary()
returns table(
  sales_count bigint,
  gross_sales_kobo bigint,
  seller_earnings_kobo bigint,
  platform_commission_kobo bigint
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    count(*)::bigint,
    coalesce(sum(c.product_subtotal_kobo),0)::bigint,
    coalesce(sum(c.seller_earnings_kobo),0)::bigint,
    coalesce(sum(c.platform_commission_kobo),0)::bigint
  from public.marketplace_commissions c
  where c.seller_id = (select auth.uid())
    and c.status in ('processing','paid');
$function$;

revoke all on function public.admin_commission_summary() from public, anon;
grant execute on function public.admin_commission_summary() to authenticated;
revoke all on function public.seller_commission_summary() from public, anon;
grant execute on function public.seller_commission_summary() to authenticated;

commit;
