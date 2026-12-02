"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";

export function RefreshTelemetry() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      aria-busy={pending}
      disabled={pending}
      className="workspace-button workspace-button-secondary"
      onClick={() => startTransition(() => router.refresh())}
    >
      <WorkspaceIcon name="refresh" /> {pending ? "Refreshing…" : "Refresh telemetry"}
    </button>
  );
}
