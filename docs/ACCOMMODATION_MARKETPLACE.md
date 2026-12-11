# ABSU Trade Accommodation Marketplace

## Product scope

A dedicated accommodation marketplace inside ABSU Trade, separate from general product listings and seller membership entitlements.

Initial locations:
- Uturu
- Aba
- Umuahia

## Listing types
- Full lodge / apartment
- Single room
- Bed space
- Room-sharing request

## Advertiser access
- Students may advertise available bed spaces and roommate opportunities.
- Landlords/property owners may advertise rooms and properties.
- Agents may advertise only after an administrator approves their agent verification.

## Agent verification
Collect legal name, contact phone, identity document upload, agency/business details where applicable, and evidence that the agent is authorized to advertise the properties. Store identity and authorization documents in a private storage bucket. Do not expose document paths or files publicly. Admin review states: pending, approved, rejected. Rejected agents can resubmit.

Identity verification and property verification are separate. A verified advertiser does not mean every property is verified.

## Listing lifecycle
- New listings start as pending.
- Public visitors can only see approved, available listings.
- Owners can view and manage their own listings.
- Admins can approve, reject, mark occupied, or archive listings.
- Listings expire after a configurable period and owners can renew/update availability.
- Public pages show last-updated date and availability status.

## Listing fields
Title, description, listing type, campus, neighbourhood/area, rent amount, payment period, facilities, number of rooms/spaces available, contact phone/WhatsApp, image gallery, advertiser type, moderation status, timestamps.

## Discovery
Filters: campus, neighbourhood, listing type, maximum budget, payment period, and availability.

## Trust and safety
- Report listing action and admin review queue.
- Clear warning to inspect property and confirm landlord/agent authority before payment.
- No in-platform rent collection or escrow in the first release.
- Never expose private verification documents.
- Do not label a property as verified merely because its advertiser is verified.

## First release acceptance criteria
1. Accommodation has a dedicated public landing page and listing detail pages.
2. Users can filter by Uturu, Aba, and Umuahia.
3. Authenticated users can submit listings; non-agent listings enter moderation.
4. Agent listings are blocked until agent verification is approved.
5. Students can post roommate/bed-space requests.
6. Admins can review agent verification and moderate listings.
7. Existing products, seller memberships, orders, and payment flows remain unchanged.
8. RLS protects all new tables and private verification uploads.
