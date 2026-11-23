# Clerk auth, organization mapping & authorization
1. Clerk handles sign-in/sign-up/password recovery and Org membership.
2. After verified authentication, fetch active `orgId` server-side. Resolve `Company` via `clerkOrgId`. No org -> onboarding/select-organization state; reject protected API.
3. For each mutation: enforce tenant membership AND an explicit permission, e.g. `stores:write`, `links:write`, `reports:read`, `billing:manage`. Keep a small permission matrix tested in code. Owners can manage billing and invites; ordinary members cannot.
4. On API requests from mobile, validate Clerk bearer tokens with the official supported server verifier, then resolve org context; require explicit org selection when user belongs to multiple companies.
5. Company creation/invites: use verified Clerk hooks/events or trusted server-side flows, with idempotent upsert. Never trust unsigned webhook payloads; reconcile membership as needed.
6. Query by both resource ID and resolved company ID, e.g. `findFirst({where:{id,companyId}})`; 404 for cross-tenant resource. Tenant-switch invalidates cached previous company data.
7. Limit auth, reset, invite, API and export endpoints; audit sensitive access/changes. Follow Clerk middleware/proxy conventions for the installed Next.js+Clerk versions.
8. Consider PostgreSQL RLS defense-in-depth later; Prisma tenant scoping is not automatically secured by Clerk alone.

## Security test cases
Company A's bearer token requesting Company B store (ID guessed) -> 404/403. Company A cannot edit B's QR slug or billing. Orgless user cannot access dashboard. Switching active Clerk org does not reuse old API cache. Suspended membership loses access. Invalid or expired token rejected. Webhook endpoint is authenticated via signature, NOT Clerk.
