import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { Suspense } from "react";

function Controls() {
  return (
    <Show
      when="signed-in"
      fallback={
        <div className="flex items-center gap-2">
          <SignInButton mode="modal">
            <button type="button" className="nav-link">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button type="button" className="btn-primary">
              Start free trial
            </button>
          </SignUpButton>
        </div>
      }
    >
      <UserButton />
    </Show>
  );
}

export function AuthControls({ enabled }: { enabled: boolean }) {
  if (!enabled) {
    return <span className="text-sm text-muted">Sign-in unavailable (DEMO)</span>;
  }

  return (
    <Suspense fallback={<span className="text-sm text-muted">Loading account…</span>}>
      <Controls />
    </Suspense>
  );
}
