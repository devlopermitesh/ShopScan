import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { isClerkConfigured } from "@/lib/config/env";

export default function SignInPage() {
  if (!isClerkConfigured()) {
    return (
      <div className="card mx-auto max-w-md p-6">
        <h1 className="text-xl font-semibold">Sign in</h1>
        <p className="mt-2 text-sm text-muted">DEMO build — Clerk keys are not configured.</p>
      </div>
    );
  }

  return (
    <div className="flex justify-center py-4">
      <Suspense fallback={<div className="card p-6 text-sm text-muted">Loading sign in…</div>}>
        <SignIn />
      </Suspense>
    </div>
  );
}
