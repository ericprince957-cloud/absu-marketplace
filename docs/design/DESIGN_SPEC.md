# ABSU Trade — Design Spec (PDF rebuild)

Source: "ABSU trade redesign" PDF (18 screens). Rebuild all screens to this spec with a full light/dark theme.

## Design system
- Fonts: Inter Variable (body), Fraunces Variable (display headings, prices, stats).
- Brand green #eef6f1..#08211a (primary #24694b/#1a553c), gold accent #d4af37 (light) / #e5c65e (dark), cream bg #f7f5ef (light) / #0a0a0a (dark).
- Theme via html.dark class + CSS tokens (src/styles/design-tokens.css). Respect prefers-color-scheme, persist in localStorage key absu-theme, no flash.
- Cards: 16px radius, 1px border, subtle shadow, hover lift with gold border. Pills for chips/buttons/badges.
- Mobile-first 430px shell, fixed bottom tab bar: Home, Shop, Lodges, Saved, Profile. Detail pages: back bar + sticky CTA bar.

## Screens
1. Landing — hero "More than a market. Your campus.", Explore CTA, login CTA, free-spots banner, category chips, Fresh on campus row, Find a place to stay row, footer "Built by Vector Codes".
2. Shop — heading + spots counter, filter chips, 2-col product grid.
3. Categories — 8 tiles: Textbooks and Notes, Electronics, Phones and Accessories, Fashion, Food and Snacks, Hostel Essentials, Services, Lab Coats & Materials.
4. Product detail — image, ₦ price, condition/location badges, approved-seller card, safety notice, report link, sticky Ask seller / Order item.
5. Lodges — Accommodation header + Post, filter chips, rent cards.
6. Lodge detail — ₦rent/period, meta line, description, facilities, escrow disclaimer, sticky Call / WhatsApp.
7. Seller landing — 50 free lifetime spots (11 left), ₦1,500 / 30 days after, Paystack disclaimer, 3 steps, Apply.
8. My store — membership, + List a product, listings (edit), accommodation (pending / Mark occupied / Renew), analytics planned.
9. Post accommodation — full form, submissions pending until admin approval; agents must be approved sellers.
10. My orders — status badges, Request an item form.
11. ABSU Connect — In development, preview only; composer, feed, Like/Comment/Follow/Report, listing-share cards.
12. About — ecosystem blurb, trust tiles, Contact support, Built by Vector Codes.
13. Profile — Account / Selling & community / Support link groups, admin-only Admin link.
14. Login — email + password, "One account for ABSU Trade and, later, ABSU Connect."
15. Admin control centre — stat tiles (users, approved sellers, listings, membership revenue), section links, pending accommodation moderation (Approve/Reject/Occupied/Archive).

Implementation prompt for the Vercel/Supabase agent: docs/design/AI_PROMPT_VERCEL_SUPABASE.md
