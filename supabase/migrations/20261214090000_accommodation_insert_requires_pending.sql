-- The first accommodation insert policy did not check the status column, so a logged-in user
-- calling the API directly could insert a listing that was already 'approved' and skip review.
-- A restrictive policy is combined (AND) with the existing insert policy.
drop policy if exists accommodation_insert_must_be_pending on public.accommodation_listings;
create policy accommodation_insert_must_be_pending on public.accommodation_listings
as restrictive for insert to authenticated
with check (public.is_admin() or (status = 'pending' and moderation_note is null));
