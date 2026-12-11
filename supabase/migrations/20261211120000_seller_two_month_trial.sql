-- Seller membership: preserve first 50 lifetime slots, then grant a 60-day trial.
-- Additive and safe for existing lifetime/paid entitlements.
alter table public.membership_entitlements
  add column if not exists trial_until timestamptz;

alter table public.membership_entitlements
  drop constraint if exists entitlement_kind_fields;
alter table public.membership_entitlements
  add constraint entitlement_kind_fields check (
    (kind = 'free_lifetime' and free_slot_number is not null and paid_until is null and trial_until is null)
    or (kind = 'trial' and free_slot_number is null and paid_until is null and trial_until is not null)
    or (kind = 'paid' and free_slot_number is null and trial_until is null)
  );

alter table public.membership_entitlements
  drop constraint if exists membership_entitlements_kind_check;
alter table public.membership_entitlements
  add constraint membership_entitlements_kind_check
  check (kind = any (array['free_lifetime'::text, 'trial'::text, 'paid'::text]));

insert into public.app_settings(key,value)
values ('seller_trial_days','60'::jsonb)
on conflict (key) do update set value=excluded.value;

create or replace function public.has_active_membership(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path=''
as $function$
  select coalesce((
    select not p.is_suspended and public.is_seller(p.id)
      and exists (
        select 1 from public.membership_entitlements e
        where e.user_id=p.id and e.status='active'
          and (
            e.kind='free_lifetime'
            or (e.kind='trial' and e.trial_until>now())
            or (e.kind='paid' and e.paid_until>now())
          )
      )
    from public.profiles p where p.id=uid
  ),false)
$function$;

create or replace function public.review_seller_application(p_application_id uuid,p_approve boolean,p_note text)
returns void language plpgsql security definer set search_path=''
as $function$
declare app public.seller_applications%rowtype; trial_days integer; got_free_slot boolean;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  select * into app from public.seller_applications where id=p_application_id for update;
  if not found or app.status<>'pending' then raise exception 'invalid_application'; end if;
  if p_approve and (
    app.business_name is null or length(trim(app.business_name))<2
    or app.description is null or length(trim(app.description))<10
    or app.phone is null or length(trim(app.phone))<10
    or app.location is null or length(trim(app.location))<2
    or not exists(select 1 from public.profiles p where p.id=app.user_id and p.full_name is not null and length(trim(p.full_name))>=2)
    or not exists(select 1 from auth.users u where u.id=app.user_id and u.email_confirmed_at is not null)
  ) then raise exception 'seller_details_required'; end if;

  update public.seller_applications
  set status=case when p_approve then 'approved' else 'rejected' end,
      admin_note=p_note, reviewed_by=(select auth.uid()), reviewed_at=now()
  where id=app.id;

  if p_approve then
    insert into public.user_roles(user_id,role) values(app.user_id,'seller') on conflict do nothing;
    got_free_slot := public.claim_free_slot(app.user_id);
    if not got_free_slot then
      if exists(select 1 from public.membership_entitlements where user_id=app.user_id and kind='paid' and status='active' and paid_until>now()) then
        -- A previously paid seller keeps the existing valid entitlement.
        null;
      elsif exists(select 1 from public.membership_entitlements where user_id=app.user_id and kind='trial' and status='active' and trial_until>now()) then
        null;
      else
        select coalesce((select (value#>>'{}')::integer from public.app_settings where key='seller_trial_days'),60)
          into trial_days;
        insert into public.membership_entitlements(user_id,kind,status,free_slot_number,paid_until,trial_until)
        values(app.user_id,'trial','active',null,null,now()+make_interval(days=>trial_days))
        on conflict(user_id) do update set kind='trial',status='active',
          free_slot_number=null,paid_until=null,trial_until=excluded.trial_until,updated_at=now();
      end if;
    end if;
  end if;

  insert into public.notifications(user_id,title,body,link)
  values(app.user_id,'Seller application reviewed',
    case when p_approve then
      case
        when exists(select 1 from public.membership_entitlements e where e.user_id=app.user_id and e.kind='free_lifetime' and e.status='active')
          then 'Your seller application was approved. You have lifetime-free seller access.'
        when exists(select 1 from public.membership_entitlements e where e.user_id=app.user_id and e.kind='trial' and e.status='active')
          then 'Your seller application was approved. Your 60-day free seller trial is now active. After it ends, seller access costs NGN 1,500 per 30 days.'
        else 'Your seller application was approved. Your seller access is active.'
      end
    else coalesce(p_note,'Your seller application was rejected.') end,
    '/dashboard/membership');
end
$function$;

create or replace function public.create_pending_payment(p_reference text,p_amount_kobo integer)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare uid uuid; confirmed timestamptz; expected integer; result_id uuid; remaining integer;
begin
  uid:=(select auth.uid());
  if uid is null then raise exception 'not_authenticated'; end if;
  if not public.is_seller(uid) then raise exception 'seller_only'; end if;
  if exists(select 1 from public.profiles where id=uid and is_suspended) then raise exception 'account_suspended'; end if;
  if p_reference !~ '^ABSU-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'invalid_reference'; end if;
  select email_confirmed_at into confirmed from auth.users where id=uid;
  if confirmed is null then raise exception 'email_not_verified'; end if;

  if exists(select 1 from public.membership_entitlements where user_id=uid and kind='free_lifetime' and status='active')
    then raise exception 'already_free'; end if;
  if exists(select 1 from public.membership_entitlements where user_id=uid and kind='trial' and status='active' and trial_until>now())
    then raise exception 'trial_active'; end if;
  if exists(select 1 from public.membership_entitlements where user_id=uid and kind='paid' and status='active' and paid_until>now())
    then raise exception 'membership_active'; end if;

  select public.get_free_slots_remaining() into remaining;
  if remaining>0 and not exists(select 1 from public.payments where user_id=uid and purpose='membership' and status='success')
    then raise exception 'free_slots_available'; end if;

  select (value#>>'{}')::integer into expected from public.app_settings where key='membership_price_kobo';
  if p_amount_kobo is distinct from expected then raise exception 'invalid_amount'; end if;
  insert into public.payments(user_id,reference,amount_kobo,status,purpose)
  values(uid,p_reference,p_amount_kobo,'pending','membership') returning id into result_id;
  return result_id;
end
$function$;

create or replace function public.apply_membership_payment(
  p_reference text,p_amount_kobo integer,p_currency text,p_paystack_transaction_id text,
  p_paid_at timestamptz,p_metadata_user_id uuid,p_raw jsonb
) returns jsonb language plpgsql security definer set search_path=''
as $function$
declare pay public.payments%rowtype; price integer; until_at timestamptz; start_at timestamptz; days integer;
begin
  select * into pay from public.payments where reference=p_reference for update;
  if not found then raise exception 'unknown_reference'; end if;
  if p_metadata_user_id is not null and p_metadata_user_id<>pay.user_id then raise exception 'user_mismatch'; end if;
  select (value#>>'{}')::integer into price from public.app_settings where key='membership_price_kobo';
  if p_amount_kobo is distinct from pay.amount_kobo or p_amount_kobo is distinct from price or p_currency is distinct from 'NGN' then raise exception 'amount_mismatch'; end if;
  if pay.status='success' then
    select paid_until into until_at from public.membership_entitlements where user_id=pay.user_id;
    return jsonb_build_object('applied',false,'duplicate',true,'user_id',pay.user_id,'paid_until',until_at);
  end if;
  if pay.status='refunded' then raise exception 'payment_refunded'; end if;
  if not public.is_seller(pay.user_id) or exists(select 1 from public.profiles where id=pay.user_id and is_suspended) then raise exception 'seller_only'; end if;
  if exists(select 1 from public.membership_entitlements where user_id=pay.user_id and kind='free_lifetime' and status='active') then
    update public.payments set status='success',paid_at=coalesce(p_paid_at,now()),paystack_transaction_id=p_paystack_transaction_id,raw=p_raw where id=pay.id;
    return jsonb_build_object('applied',false,'duplicate',false,'reason','already_free','user_id',pay.user_id);
  end if;
  if exists(select 1 from public.membership_entitlements where user_id=pay.user_id and kind='trial' and status='active' and trial_until>now()) then
    raise exception 'trial_active';
  end if;
  select (value#>>'{}')::integer into days from public.app_settings where key='membership_period_days';
  select greatest(now(),coalesce(paid_until,now())) into start_at
    from public.membership_entitlements where user_id=pay.user_id and kind='paid';
  if start_at is null then start_at:=now(); end if;
  until_at:=start_at+make_interval(days=>days);
  insert into public.membership_entitlements(user_id,kind,status,free_slot_number,paid_until,trial_until)
  values(pay.user_id,'paid','active',null,until_at,null)
  on conflict(user_id) do update set kind='paid',status='active',free_slot_number=null,paid_until=until_at,trial_until=null,updated_at=now();
  update public.payments set status='success',paid_at=coalesce(p_paid_at,now()),paystack_transaction_id=p_paystack_transaction_id,raw=p_raw where id=pay.id;
  insert into public.subscriptions(user_id,payment_id,source,period_start,period_end) values(pay.user_id,pay.id,'paystack',start_at,until_at);
  insert into public.notifications(user_id,title,body,link)
  values(pay.user_id,'Seller access active','Your seller access is active until '||until_at::text,'/dashboard/membership');
  return jsonb_build_object('applied',true,'duplicate',false,'user_id',pay.user_id,'paid_until',until_at);
end
$function$;

-- Scheduled reminder runner. Invoke daily from a trusted scheduler.
create or replace function public.notify_seller_trial_expiries()
returns integer language plpgsql security definer set search_path=''
as $function$
declare row record; days_left integer; sent integer:=0;
begin
  for row in
    select e.user_id,e.trial_until
    from public.membership_entitlements e
    join public.user_roles r on r.user_id=e.user_id and r.role='seller'
    where e.kind='trial' and e.status='active' and e.trial_until>now()
  loop
    days_left := ceil(extract(epoch from (row.trial_until-now()))/86400.0)::integer;
    if days_left in (14,7,2) and not exists(
      select 1 from public.notifications n where n.user_id=row.user_id
        and n.title='Seller trial ending soon'
        and n.body like days_left||' days%'
        and n.created_at::date=now()::date
    ) then
      insert into public.notifications(user_id,title,body,link)
      values(row.user_id,'Seller trial ending soon',days_left||' days left in your free seller trial. Renew for NGN 1,500 per 30 days after it expires.','/dashboard/membership');
      sent:=sent+1;
    end if;
  end loop;
  return sent;
end
$function$;
revoke execute on function public.notify_seller_trial_expiries() from public, anon, authenticated;

grant execute on function public.notify_seller_trial_expiries() to service_role;
