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
- Property agents may advertise only after administrator approval.

## Agent verification — reuse the existing seller process

Do not build a separate identity-verification workflow for agents.

Use the same existing ABSU Trade seller application and administrator verification/review process already used to approve sellers. Agent applicants should be identified as property agents in the accommodation workflow, submitted for the existing admin review, and blocked from publishing agent listings until approved through that process.

Reuse the existing admin interface, approval controls, and notification behavior wherever possible. Do not introduce new identity-document upload requirements or a parallel verification status system unless the existing seller process already requires them.

Approval confirms the advertiser has passed ABSU Trade's existing verification process. It does not automatically verify ownership, availability, condition, or accuracy of every property they advertise. Property/listing moderation remains a separate admin decision.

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
- Do not label a property as verified merely because its advertiser passed seller verification.

## First release acceptance criteria
1. Accommodation has a dedicated public landing page and listing detail pages.
2. Users can filter by Uturu, Aba, and Umuahia.
3. Authenticated users can submit listings; non-agent listings enter moderation.
4. Agent listings are blocked until approved through the existing ABSU Trade seller verification process.
5. Students can post roommate/bed-space requests.
6. Admins can review agent eligibility and moderate listings using existing admin workflows wherever possible.
7. Existing products, seller memberships, orders, and payment flows remain unchanged.
8. RLS protects all new tables and private uploads.
