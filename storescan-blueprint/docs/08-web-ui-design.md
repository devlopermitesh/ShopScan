# UI and design system — preserve original visual direction
## Source
Based on existing StoreScan Figma mobile flow (11 base screens expanded with states) and the Stitch-designed desktop landing/dashboard direction in conversation. **No pixel-perfect source assets are included in this ZIP**; when implementing, use user's actual latest Figma/Stitch link/export. Do not claim screenshot was verified during this task.

## Tokens
- Inter typography; warm neutral `#fafaf9` page background; `#ffffff` cards; `#e7e5e4` borders.
- Primary orange `#f2643b`, dark `#18181b` headings, secondary `#645d58`; green positive trends.
- Desktop cards radius 16px, controls radius 10px, 44px minimum control height; pill filter chips.
- Channel colors: Instagram pink, Facebook blue, Google Review amber, Website teal.
- Active date chip orange; active channel chip charcoal + white label; subtle borders and restrained shadows.
- Desktop base canvas 1440px / 12-column grid / 24px gutters; sidebar 240px; mobile 390px wide prototype adaptation with bottom tabs. Accessible contrast must be tested; do not automatically use dark text on orange if contrast fails.

## Website marketing composition
Sticky top nav (Features, Pricing, About, Contact, Sign in, Start free trial); hero **Know which store brings the crowd**; dashboard preview; product education showing real printed QR applications, leaderboard, how it works in 3 steps, final CTA, footer with policies. One acrylic standee can hold four calibrated channel codes; show realistic applications (counter standee, sticker, bag tag, shelf tent), not fake QR placeholders on production assets. Never put fabricated testimonials or traction claims live.

## Dashboard composition
Persistent desktop sidebar Dashboard / Stores / Links / Settings; account tile; header theme toggle. Tables and charts should be readable; responsive collapse to mobile bottom navigation. URL query params for date/channel filters; empty/loading/error states, focus trapping for overlays, proper keyboard navigation, toasts that are announced accessibly.

## Key overlays/states
Compare picker; comparison result (Ghansoli vs Ghatkopar mockup); Edit Link Modal; Add Store Modal; Copied short link toast; Store added confirmation; No matching stores; empty overview; Forgot/reset password. Design fixtures should be replaced with DB data.

## Visual integrity
Use actual StoreScan wordmark/assets once provided. Do not invent logos or claim the design is exact. Reference mobile onboarding headlines and interactions in product specification; follow visual tokens when writing Stitch prompts.
