-- Keep the approved-seller requirement true even when an owner edits an existing accommodation row.
create or replace function public.guard_accommodation_moderation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  admin_actor boolean;
  approved_seller boolean;
begin
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = 'admin'
  ) into admin_actor;

  if admin_actor then
    return new;
  end if;

  if new.advertiser_type = 'agent' then
    select exists (
      select 1 from public.user_roles
      where user_id = auth.uid() and role = 'seller'
    ) into approved_seller;
    if not approved_seller then
      raise exception 'Only approved sellers can advertise accommodation as agents';
    end if;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'pending' then
      raise exception 'New accommodation listings must start pending';
    end if;
    return new;
  end if;

  if new.status is distinct from old.status then
    if old.status = 'approved' and new.status = 'occupied' then
      return new;
    end if;

    if old.status = 'approved'
       and new.status = 'pending'
       and new.expires_at > old.expires_at then
      return new;
    end if;

    raise exception 'Only administrators can moderate accommodation listings';
  end if;

  return new;
end;
$$;
