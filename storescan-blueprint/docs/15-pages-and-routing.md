# Suggested Next.js routing + page inventory
## Public
`/` Home, `/features`, `/pricing`, `/about`, `/contact`, `/privacy`, `/terms`, `/refunds` (launch legal/business pages); optional `/cookies`, `/security`, `/faq` later. `/sign-in`, `/sign-up`, Clerk recovery routes (configured per SDK).
## Onboarding
`/onboarding` (org create / choose organization / first store); mobile's four marketing onboarding frames may be app-only or marketing tour, not mandatory for web signup.
## Protected dashboard
`/dashboard/overview`, `/dashboard/stores`, `/dashboard/stores/[storeId]`, `/dashboard/stores/compare?left=&right=`, `/dashboard/channels/[channel]`, `/dashboard/links`, `/dashboard/settings`, `/dashboard/settings/team`, `/dashboard/settings/billing`, `/dashboard/reports` (optional initial export only).
## Public QR + system
`/r/[slug]`, `/qr-inactive`, `/not-found`, `/error` (Next conventions may handle these). `/api/v1/*`, `/api/webhooks/razorpay`, `/api/webhooks/clerk` if required.

## Next.js recommended filesystem
```text
src/
  app/
    (marketing)/{page.tsx,features/,pricing/,about/,contact/,privacy/,terms/,refunds/}
    (auth)/{sign-in/,sign-up/,onboarding/}
    (dashboard)/dashboard/{layout.tsx,overview/,stores/,channels/,links/,settings/}
    api/v1/{me/,stores/,qr-codes/,analytics/,billing/,reports/}
    api/webhooks/{razorpay/,clerk/}
    r/[slug]/route.ts
  components/{ui/,charts/,layout/}
  features/{auth/,companies/,stores/,qr/,analytics/,billing/}
  lib/{db/,clerk/,config/,observability/,security/}
prisma/{schema.prisma,migrations/}
docs/
```
Use the App Router grouping syntax correctly: grouping folders `(marketing)` etc are route-organization names, not URL segments. A web landing page should NOT display a fictional public dashboard as live real data.
