# Official technology references — check when implementing
The blueprint reflects discussions as of **2026-11-23**. APIs/prices/configuration may change. Validate installed package versions rather than copying historical examples.

- OpenCode project instructions: https://opencode.ai/docs/instructions/
- Clerk Organizations: https://clerk.com/docs/guides/organizations/getting-started
- Clerk Next.js auth: https://clerk.com/docs/nextjs/reference/app-router/auth
- Clerk authorization: https://clerk.com/docs/guides/secure/authorization-checks
- Prisma 7 & adapters: https://www.prisma.io/docs/orm/v7
- Prisma Postgres / Neon: https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql
- Neon Prisma guide: https://neon.com/docs/guides/prisma
- Next.js `after()` lifecycle: https://nextjs.org/docs/app/api-reference/functions/after
- Next.js redirect conventions: https://nextjs.org/docs/app/guides/redirecting
- Upstash Redis Next.js: https://upstash.com/docs/redis/quickstarts/nextjs-app-router
- Razorpay webhooks: https://razorpay.com/docs/webhooks/
- Razorpay subscriptions: https://razorpay.com/docs/payments/subscriptions/
- Vercel pricing, limits, fair use: https://vercel.com/docs/plans
- India MeitY DPDP official materials: https://www.meity.gov.in/

**Version caveat:** Prisma 7 config may use `prisma.config.ts` / `prisma7.config.ts` in newer generators and requires a driver adapter for direct connections; verify install-time docs. Schema is design scaffold, not a substitute for version-aware migration testing.
