import { OrganizationList } from "@clerk/nextjs";
import { isClerkConfigured } from "@/lib/config/env";

export default function SelectOrganizationPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="card mx-auto max-w-xl p-6">
        <h1 className="text-xl font-semibold">Select organization</h1>
        <p className="mt-2 text-sm text-muted">
          DEMO build — Clerk organizations are not configured.
        </p>
      </div>
    );
  }

  return (
    <div className="flex justify-center py-4">
      <OrganizationList hidePersonal afterSelectOrganizationUrl="/app" />
    </div>
  );
}
