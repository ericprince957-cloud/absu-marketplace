-- Add the number of available spaces to existing accommodation listings.
-- Additive only: existing listings are backfilled to one available space.
alter table public.accommodation_listings
  add column if not exists spaces integer not null default 1;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'accommodation_listings_spaces_positive'
      and conrelid = 'public.accommodation_listings'::regclass
  ) then
    alter table public.accommodation_listings
      add constraint accommodation_listings_spaces_positive check (spaces >= 1);
  end if;
end
$$;
