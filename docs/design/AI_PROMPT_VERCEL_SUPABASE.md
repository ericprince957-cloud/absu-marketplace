# AI Prompt: ABSU Trade Design Rebuild + Backend Alignment

Copy everything below the divider and give it to the AI agent that has access to Vercel and Supabase. It aligns this repo (Next.js App Router + Tailwind CSS v4 + Supabase) with the approved PDF design and `src/styles/design-tokens.css`.

---

## THE PROMPT

You are working on **ABSU Trade** (repo: `ericprince957-cloud/absu-marketplace`), a student marketplace for Abia State University, Uturu. It is a Next.js (App Router, TypeScript, Tailwind CSS v4, `@fontsource-variable/inter` + `@fontsource-variable/fraunces`) app deployed on Vercel with Supabase (Postgres, Auth, Storage, Edge Functions). Rebuild the UI to match the approved design spec, wire up the backend so every screen is live, and deploy. **Do not break existing auth, Paystack membership flow, or admin approval logic.**

### 1. Design system (mandatory)

Add `src/styles/design-tokens.css` (already in `docs/design/`) and import it from `src/app/globals.css` **before** other rules. Convert the CSS variables into Tailwind v4 `@theme` tokens.

- Fonts: Inter Variable (body), Fraunces Variable (display headings, prices, stat numbers). Tight letter-spacing on headings.
- Colors: brand green scale `#eef6f1 -> #08211a` (primary actions use brand-600/700), accent gold `#d4af37` (light) / `#e5c65e` (dark), cream background `#f7f5ef` (light).
- **Theme system:** keep the existing `html.dark` class strategy. Replace the current override-hack dark rules with the token variables (`--bg, --card, --text, --border`, etc.) so components read tokens, not hardcoded hex. Respect `prefers-color-scheme` on first visit, persist choice in `localStorage` key `absu-theme`, no flash (inline script in `layout.tsx` before paint). Add a sun/moon toggle in the header on all layouts.
- Shape: 16px card radius, 999px pills for chips/buttons/badges, subtle shadows (rest `0 2px 10px`, hover `0 14px 34px`), 1px borders, hover lift -3px with gold border.
- Mobile-first, max-width 430px shell on phones, fixed 5-item bottom tab bar (Home, Shop, Lodges, Saved, Profile) with safe-area padding; desktop keeps the shell centered.

### 2. Screens (from the approved 18-page PDF spec)

Build/redo each route to match exactly, keeping all existing data fetching:

1. `/` Landing: full-bleed gradient hero ("More than a market. Your campus."), Explore CTA, login CTA, free-spots banner (live count from seller applications), category chip row, "Fresh on campus" carousel, "Find a place to stay" carousel, footer ("Built by Vector Codes").
2. `/shop`: heading + live free-spots counter, filter chips (All/Fashion/Phones/Lodges), 2-column card grid of products from listings.
3. Categories (page or modal): the 8 category tiles — Textbooks and Notes, Electronics, Phones and Accessories, Fashion, Food and Snacks, Hostel Essentials, Services, Lab Coats & Materials.
4. `/listing/[id]`: large image, title, naira price, condition + location badges, seller card (avatar, "Approved seller", View store), safety notice, "Report this listing", sticky CTA bar: Ask seller / Order item (writes an order row, pay-in-person default).
5. `/lodges`: Accommodation header + "+ Post", filter chips (campus, type, max budget, payment period), grid of approved accommodations with rent/period.
6. `/lodges/[id]`: photo, title, rent/period, meta line (type - neighbourhood - spaces - available date - expiry), description, facility badges, escrow disclaimer, Report, sticky Call / WhatsApp bar.
7. Seller landing — "Sell to your campus": stats (spots left / naira 1,500 per 30 days), Paystack disclaimer, 3-step how-it-works, Apply button (Paystack checkout after approval).
8. Dashboard — "My store": membership status, + List a product, My listings (edit), My accommodation (pending badge, Mark occupied, Renew), note that analytics are planned.
9. Post accommodation form: title, type (Single room/Bed space/Full lodge), campus (ABSU Uturu), neighbourhood, rent, payment period, facilities, spaces. Creates a row with status pending. Agents must be approved sellers (enforce in RLS + route guard).
10. My orders: status badges + "Request an item" form (writes an item request).
11. ABSU Connect, marked "In development - preview only": post composer, feed of text updates, listing-share cards with Like/Comment/Follow/Report. Gate behind a feature flag; keep read-only if tables are not ready.
12. About: gradient banner, ecosystem blurb, 4 trust tiles (Free to browse, Email-verified members, Pay in person, Real support), Contact support, "Built by Vector Codes".
13. Profile: avatar + name/email, three link groups (Account / Selling & community / Support) exactly as in the spec, Admin link visible to admins only.
14. Login/register: Supabase email+password, email verification required, "One account for ABSU Trade and, later, ABSU Connect."
15. Admin control centre: stat tiles (users, approved sellers, listings, membership revenue), links (Users and sellers, Seller approvals, Product listings, Membership and payments, Reports), pending-accommodation moderation card with Approve / Reject / Occupied / Archive actions.

### 3. Supabase work

- Verify schema covers: profiles; listings (condition, location, price, seller_id, status); accommodations (type, campus, neighbourhood, rent, payment_period, facilities[], spaces, available_from, expires_at, status pending/approved/occupied/archived); orders; item_requests; seller_applications (with the 50-free-lifetime-spots counter); membership_payments (Paystack reference, verified); saved_items; connect_posts.
- RLS: public read only for approved listings/accommodations; inserts for verified users; agents posting accommodation must be approved sellers; admin role gates /admin and moderation mutations.
- Free-spots count: derive 50 minus approved lifetime-free sellers server-side; show on landing and seller landing.
- Keep the existing seller-application email notification to admins.

### 4. Vercel / deployment

- `next build` must pass with zero type errors; run lint and vitest before deploying.
- Env vars required in Vercel: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, PAYSTACK_SECRET_KEY, NEXT_PUBLIC_SITE_URL, plus email/verification vars from .env.example. Never expose service keys to the client.
- Deploy to preview first, verify all 15 routes render in light and dark, then promote to production.
- Keep robots.ts, sitemap.ts, manifest.ts and the PWA offline route working after the redesign.

### 5. Acceptance checklist

- [ ] All 15 screens match the spec copy and structure (naira symbol, "Built by Vector Codes" footer, safety notices verbatim).
- [ ] Light/dark toggle works on every screen, persists, respects system preference, no flash of wrong theme.
- [ ] No hardcoded light-theme hex values left in components; all colors via tokens.
- [ ] Bottom tab bar highlights the active section; detail pages have back button + sticky CTA bar.
- [ ] Supabase data renders on landing, shop, lodges, orders, dashboard, admin; moderation actions work.
- [ ] Build, lint, tests green; deployed preview verified before production.
