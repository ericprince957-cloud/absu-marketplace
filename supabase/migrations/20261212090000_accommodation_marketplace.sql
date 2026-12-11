-- ABSU Trade accommodation marketplace: independent from product listings.
create table if not exists public.accommodation_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  advertiser_type text not null check (advertiser_type in ('owner','agent')),
  title text not null check (length(trim(title)) between 8 and 120),
  description text not null check (length(trim(description)) between 20 and 2500),
  campus text not null check (campus in ('uturu','aba','umuahia')),
  neighbourhood text not null check (length(trim(neighbourhood)) between 2 and 120),
  listing_type text not null check (listing_type in ('full_lodge','single_room','bed_space','roommate_request')),
  rent_amount numeric(12,2) not null check (rent_amount >= 0 and rent_amount <= 100000000),
  payment_period text not null check (payment_period in ('monthly','semester','yearly','one_time')),
  facilities text[] not null default '{}',
  contact_phone text not null check (length(trim(contact_phone)) between 10 and 20),
  contact_whatsapp text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','occupied','archived')),
  moderation_note text,
  available_from date,
  expires_at timestamptz not null default (now() + interval '45 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists accommodation_public_search_idx on public.accommodation_listings(campus, listing_type, rent_amount, created_at desc) where status='approved';
create index if not exists accommodation_owner_idx on public.accommodation_listings(owner_id, created_at desc);
alter table public.accommodation_listings enable row level security;
grant select on public.accommodation_listings to anon, authenticated;
grant insert, update on public.accommodation_listings to authenticated;
drop policy if exists accommodation_read_public_or_owner on public.accommodation_listings;
create policy accommodation_read_public_or_owner on public.accommodation_listings for select to anon, authenticated
using ((status='approved' and expires_at > now()) or owner_id=(select auth.uid()) or public.is_admin());
drop policy if exists accommodation_insert_owner on public.accommodation_listings;
create policy accommodation_insert_owner on public.accommodation_listings for insert to authenticated
with check (
 owner_id=(select auth.uid())
 and not coalesce((select p.is_suspended from public.profiles p where p.id=(select auth.uid())),true)
 and (advertiser_type='owner' or exists(select 1 from public.user_roles r where r.user_id=(select auth.uid()) and r.role='seller'))
);
create or replace function public.guard_accommodation_listing_update()
returns trigger language plpgsql set search_path=''
as $$
begin
 if not public.is_admin() then
   if old.owner_id <> (select auth.uid()) then raise exception 'forbidden'; end if;
   if new.owner_id <> old.owner_id or new.advertiser_type <> old.advertiser_type or new.status <> old.status or new.moderation_note is distinct from old.moderation_note then
     raise exception 'protected_listing_fields';
   end if;
 end if;
 new.updated_at := now();
 return new;
end;
$$;
drop trigger if exists accommodation_listing_update_guard on public.accommodation_listings;
create trigger accommodation_listing_update_guard before update on public.accommodation_listings for each row execute function public.guard_accommodation_listing_update();
drop policy if exists accommodation_update_owner_admin on public.accommodation_listings;
create policy accommodation_update_owner_admin on public.accommodation_listings for update to authenticated
using (owner_id=(select auth.uid()) or public.is_admin())
with check (owner_id=(select auth.uid()) or public.is_admin());
create or replace function public.moderate_accommodation_listing(p_listing_id uuid,p_status text,p_note text default null)
returns void language plpgsql security definer set search_path=''
as $$
begin
 if not public.is_admin() then raise exception 'forbidden'; end if;
 if p_status not in ('approved','rejected','occupied','archived') then raise exception 'invalid_status'; end if;
 update public.accommodation_listings set status=p_status, moderation_note=nullif(left(trim(coalesce(p_note,'')),300),''), updated_at=now()
 where id=p_listing_id;
 if not found then raise exception 'listing_not_found'; end if;
end;
$$;
revoke all on function public.moderate_accommodation_listing(uuid,text,text) from public, anon;\ngrant execute on function public.moderate_accommodation_listing(uuid,text,text) to authenticated;
