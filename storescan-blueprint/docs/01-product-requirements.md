# Product specification & scope
## Personas
Company owner/admin can manage stores, QR destinations, members, billing and analytics. Manager/member is permission-limited. Visitors scan QR without signing in. Mobile client uses shared REST API.

## Onboarding / auth
Onboarding screens: 1 **Know which store brings the crowd**, 2 **4 QR codes for every store**, 3 **See who is winning**, 4 **Ready to see your numbers?**; Next/Back/Skip. Get started / Log in -> Sign in. On the live product, public website signup/trial creates a Clerk user and organization, maps its tenant Company; do not silently create paid plans. Password recovery uses Clerk-hosted or approved flows.

## Dashboard screens
- Overview: filters Today/7 days/30 days/Custom and All/Instagram/Facebook/Google Review/Website; total scans, top store, top channel, change vs prior window, daily chart, channel donut, Top 5; no-scans reset state.
- Stores leaderboard: search, sort Most/Least/Fastest growing, channel mix, trends, pagination; rows to store detail.
- Store detail: total, rank, four channel cards, timeline, time-of-day, device split and compare picker; compare two stores (30-day breakdown).
- Channel view: four channel tabs, best/lowest stores and ranked list.
- Links & QR: store search/empty state, 4 per-store QR codes, copy short URL toast, download PNG/SVG, edit destination dialog, add-store dialog -> 4 QRs.
- Settings: company/profile, members/permissions (MVP can start with owner), appearance, CSV export, integration placeholder; billing, sign out. QRCodeChimp integration is **future optional**, not a current working connection.
- Public website: Home/Features/Pricing/About/Contact, auth, policy pages. See routes doc.

## Core success criteria
A signed-in owner creates company + store, receives four long-lived scannable QRs, updates a safe destination without reprinting, a visitor scans and lands on destination quickly, analytics show scans under correct company/store/channel, second company cannot retrieve data, billing entitlements are server enforced.

## MVP exclusions
No sockets, automated AI generation, cross-company reporting, WhatsApp catalog, native push, advanced geo tracking, custom URL domains, white-labeling, QRCodeChimp sync, or client-side direct DB access.

## Demo data vs real
24 outlets, 96 codes, 12,386 monthly scans, Ghansoli/Ghatkopar/Powai/Mira Road/Bhayandar examples are DESIGN FIXTURES, not customer facts. Never display as verified traction.
