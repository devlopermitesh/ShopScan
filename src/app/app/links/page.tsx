import { connection } from "next/server";
import { LinksManager } from "@/components/qr/links-manager";
import { listQrCodes } from "@/features/qr/service";
import type { QrCodeView } from "@/features/qr/types";
import { authorize } from "@/lib/auth/context";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LinksPage({ searchParams }: { searchParams: SearchParams }) {
  // Authorization, request IDs and links are request-specific; never prerender.
  await connection();

  const auth = await authorize("links:read");
  if (!auth.ok) {
    return (
      <section className="space-y-5">
        <header>
          <h1 className="text-2xl font-semibold">Links &amp; QR</h1>
          <p className="mt-1 text-sm text-muted">Four immutable QR links per store.</p>
        </header>
        <div className="card p-6">
          <p className="text-sm text-muted">
            DEMO — connect Clerk and Neon to load tenant-scoped links.
          </p>
        </div>
      </section>
    );
  }

  const raw = await searchParams;
  const searchValue = raw.search;
  const search = (Array.isArray(searchValue) ? searchValue[0] : searchValue)?.trim();

  let items: QrCodeView[] = [];
  let failed = false;
  try {
    items = await listQrCodes(auth.context, { search, limit: 200 });
  } catch {
    failed = true;
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Links &amp; QR</h1>
          <p className="mt-1 text-sm text-muted">
            The short URL never changes. Edit the destination without reprinting.
          </p>
        </div>
        {auth.context.permissions.includes("stores:write") && (
          <p className="rounded-full bg-orange-50 px-3 py-2 text-xs text-orange-800">
            Add store creates 4 DEMO destinations
          </p>
        )}
      </header>

      <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex min-w-52 flex-1 flex-col gap-1 text-sm">
          Search stores
          <input
            name="search"
            defaultValue={search ?? ""}
            placeholder="Search stores"
            className="min-h-11 rounded-control border border-line bg-card px-3"
          />
        </label>
        <button type="submit" className="btn-primary">
          Apply
        </button>
      </form>

      {failed ? (
        <div className="card p-6 text-sm text-muted" role="alert">
          Links could not be loaded. Please retry.
        </div>
      ) : (
        <LinksManager
          items={items}
          canManageLinks={auth.context.permissions.includes("links:write")}
          canAddStores={auth.context.permissions.includes("stores:write")}
        />
      )}
    </section>
  );
}
