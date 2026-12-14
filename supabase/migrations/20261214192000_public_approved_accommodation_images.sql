-- Approved accommodation photos can be read publicly, but pending/rejected photos remain private.
create policy accommodation_image_public_read
on storage.objects
for select
to anon, authenticated
using (
  bucket_id = 'accommodation-images'
  and exists (
    select 1
    from public.accommodation_listings l
    where l.id::text = (storage.foldername(name))[2]
      and l.owner_id::text = (storage.foldername(name))[1]
      and l.status = 'approved'
      and l.expires_at > now()
  )
);
