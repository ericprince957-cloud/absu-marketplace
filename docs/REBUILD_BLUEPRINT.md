# ABSU Trade rebuild blueprint

## Data-preservation contract

The rebuild may add, alter, replace, or retire database structures and application code. It must not delete, reset, overwrite, or re-key existing user accounts, profiles, seller applications, seller roles, product listings, product images, accommodation listings, orders, order items, payment records, or their relationships.

Existing financial and membership records remain historical records. The new commission model replaces seller membership gating; it does not erase old membership history.

Production schema changes are not applied until a current recoverable backup is confirmed and the migration is reviewed. Development work is isolated on \`rebuild/absu-trade-hux-marketplace\`; production \`main\` remains untouched.

## Account roles

One Supabase Auth account can hold more than one role over time. New registration asks the user to choose:
- Student / buyer
- Seller
- Hux Agent

Seller approval remains an admin-controlled process. Hux Agent access requires identity checks, admin approval, and an active ₦1,500 / 30-day subscription.

## Seller business model

- No seller membership fee or expiry gate.
- 10% platform commission on successful product subtotal, excluding delivery.
- Seller allocation is 90%.
- Paystack fees are borne by ABSU Trade from its 10% share.
- Bank account validation precedes Paystack subaccount creation.
- Existing sellers receive a notification to add payout details.
- Paystack subaccounts are created server-side and never from client-supplied settlement calculations.

## Hux Agent business model

- ₦1,500 for 30 days, controlled by admin settings.
- Automated identity checks plus manual admin approval.
- Public professional profile with per-field contact visibility choices for phone, email, and WhatsApp.
- Public contact fields are returned only when the agent opted in, is verified, and has an active subscription.
- Dedicated agent dashboard and settings, separate from seller settings.
- Property listings, enquiries, viewing requests, saved properties, reviews, reports, and performance analytics.

## Property lifecycle

- Listing statuses and availability are distinct.
- Availability states: available, limited, pending inspection, rented, sold, unconfirmed.
- Agent confirms availability on a recurring schedule.
- Reminder stages: day 7, day 14, day 21.
- At day 30 without confirmation, listing is hidden from public search, not deleted.
- Rented and sold listings are archived from search with their history and media retained.
- Duplicate detection warns on matching property details and prevents repeat active listings where a reliable property identity can be established.

## Buyer privacy

- Product sellers' personal phone, email, and WhatsApp are never exposed to buyers.
- Buyers interact through ABSU Trade checkout, order updates, platform support, and structured enquiries.
- Hux Agent contact fields are shown only according to the agent's individual visibility settings.
- Bank account numbers, verification documents, and internal moderation notes remain private.

## Operational controls

- Server-side Paystack verification and idempotent webhooks.
- Immutable commission ledger with pending, processing, paid, failed, refunded, and adjusted statuses.
- No balance is marked paid until settlement is confirmed.
- Refunds create ledger reversals/adjustments; historical rows are not overwritten.
- Role checks and RLS are enforced on the server/database, not only by hiding UI.
- Admin dashboard includes complete seller, Hux, listing, enquiry, payout, commission, subscription, moderation, and audit detail.
