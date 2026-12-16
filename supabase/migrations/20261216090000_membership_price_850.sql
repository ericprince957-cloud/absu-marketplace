-- Seller access price changes from NGN 1,500 to NGN 850 per 30 days.
-- The app (src/config/site.ts) and the database must agree, because the payment
-- functions re-check the amount against this setting. Apply together with the deploy.
update public.app_settings
   set value = '85000'::jsonb
 where key = 'membership_price_kobo';
