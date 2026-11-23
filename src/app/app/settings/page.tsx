import { connection } from "next/server";
import { authorize } from "@/lib/auth/context";

export default async function SettingsPage() {
  await connection();

  const auth = await authorize("reports:read");
  const canExport = auth.ok && auth.context.permissions.includes("reports:export");

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Company profile and team management arrive in a later phase.
        </p>
      </header>

      <div className="card p-6">
        <h2 className="text-lg font-semibold">Company</h2>
        {auth.ok ? (
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Name</dt>
              <dd>{auth.context.company.name}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Timezone</dt>
              <dd>{auth.context.company.timezone}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Role</dt>
              <dd>{auth.context.orgRole ?? "—"}</dd>
            </div>
          </dl>
        ) : (
          <p className="mt-4 text-sm text-muted">
            DEMO — connect Clerk and Neon to load company settings.
          </p>
        )}
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold">Reports</h2>
        <p className="mt-2 text-sm text-muted">
          CSV rows are scoped to this organization and use the same date and channel filters as the
          dashboard. Bots are reported separately from estimated human scans.
        </p>
        {canExport ? (
          <a
            href="/api/v1/reports/export?range=30d&channel=all"
            className="btn-primary mt-4 inline-flex items-center"
          >
            Export 30-day CSV
          </a>
        ) : (
          <p className="mt-4 text-sm text-muted">Your role does not include report exports.</p>
        )}
      </div>
    </section>
  );
}
