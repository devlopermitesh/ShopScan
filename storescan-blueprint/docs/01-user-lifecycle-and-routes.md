# 01. Canonical user lifecycle and route map

Preserve the original 390px Figma mobile user lifecycle and orange/stone web theme. Avoid redesigning navigation or behavior.

## Onboarding and authentication
Mobile reference: “Know which store brings the crowd” -> “4 QR codes for every store” -> “See who is winning” -> “Ready to see your numbers?”. Next/Back work sequentially; Skip (first 3) -> sign-in; last Get started/Login -> sign-in. Web `/welcome` is **later**; pilot users receive invitations. Clerk provides sign-in/sign-up/forgot-reset UI: don't hand-roll password recovery. Each account can use one company. After sign-up, users with no company create one at `/onboarding/company`. Users with one existing membership automatically activate it and continue to `/app`. StoreScan blocks workspace and API access when Clerk reports multiple memberships. An unpaid company continues to `/app/billing/start`.

## Clerk settings for one company per account

In the Clerk Dashboard, open **Configure → Organizations → Settings** and verify these settings on the intended instance.

- Choose **Membership optional** so newly signed-in users can reach StoreScan's company setup.
- Turn **Create first organization automatically** off so the user can enter their company name.
- Turn **Allow user-created organizations** off and clear any per-user overrides that permit direct creation. StoreScan creates the company through Clerk's server API after verifying memberships. Confirm this works on the test instance with a new account after changing the settings.
- Clerk's **Organization limit** counts organizations a user creates. Its **Membership limit** counts members in an organization. Clerk does not provide a per-user total membership limit. StoreScan checks memberships server-side, including those acquired by invitation, and blocks accounts with more than one. Review any such accounts before rollout and resolve their memberships manually.

[Clerk organization settings](https://clerk.com/docs/guides/organizations/configure) · [Clerk server organization creation](https://clerk.com/docs/reference/backend/organization/create-organization)

## Main navigation
Web sidebar and mobile bottom tabs: Dashboard `/app`, Stores `/app/stores`, Links `/app/links`, Settings `/app/settings`. Keep the same top-level destinations across screens.

| Screen | Route | Priority |
|---|---|---|
| Public home | `/` | Launch |
| Features, Pricing, About, Contact | `/features`, `/pricing`, `/about`, `/contact` | Before paid launch |
| Privacy, Terms, Refund/Cancellation | `/privacy`, `/terms`, `/refunds` | Before paid launch |
| Sign-in and signup | `/sign-in`, `/sign-up` | Launch |
| Company onboarding | `/onboarding/company` | Launch |
| Plan selection | `/app/billing/start` | Launch |
| Dashboard | `/app` | Launch |
| Stores leaderboard | `/app/stores` | Launch |
| Store detail | `/app/stores/[storeId]` | Launch |
| Channel view | `/app/channels/[channel]` | Launch |
| Links & QR | `/app/links` | Launch |
| Settings | `/app/settings` | Launch |
| Compare | `/app/stores/compare?left=...&right=...` | Later unless pilot needs it |
| Billing | `/app/billing` | Test Mode |
| Team/Reports | `/app/team`, `/app/reports` | Later |
| Welcome steps | `/welcome` | Later |
| Inactive QR and error page | `/r/[slug]` fallback, `/not-found` | Launch |

## Detailed behavior
**Dashboard**: date chips Today, 7d, 30d, Custom; channels All/Instagram/Facebook/Google Review/Website. Filters update Total scans, Top store, Top channel, previous-period change, daily chart, channel split and Top 5; pass selection in `?range=30d&channel=all` while navigating. Empty: “No scans recorded for this range” and “Reset to 30 days”. Channel chips act as analytics filters; give a separate explicit navigation affordance to Channel view to avoid ambiguous click behavior.

**Stores**: search, sorts Most/Least/Fastest growing, rank/trend/channel mix/scans -> store detail. Detail includes four channel cards, timeline, time of day, device split, Compare picker -> side-by-side comparison (later).

**Channel**: four channel tabs, total scans, insight, best/lowest store, ranked stores.

**Links & QR**: search and “No matching stores”; store accordion with 4 QR cards; copy -> “Copied short link” toast; edit -> modal with immutable short URL, validated editable destination, Cancel/Save; Add store (store name only) -> atomic creation of Store and 4 QR rows; QR download SVG/PNG.

**Settings**: account, role/company/report email, light/dark, CSV export, optional QRCodeChimp credentials and test, sign out -> sign-in. QRCodeChimp integration is optional even if shown in design.

## Design/system source-of-truth
Colors: background `#fafaf9`, primary orange `#f2643b`, text `#18181b`, muted `#645d58`, border `#e7e5e4`; font Inter; white cards and restrained shadows, radius 16px for cards/10px for buttons. Existing design artifacts take precedence over generic styling. See `08-web-ui-design.md`.
