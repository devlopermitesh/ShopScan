import { Show, SignInButton, SignUpButton } from "@clerk/nextjs";
import { Suspense } from "react";
import { AccountMenu } from "./account-menu";

function Controls() {
  return (
    <Show
      when="signed-in"
      fallback={
        <div className="flex items-center gap-2">
          <SignInButton mode="modal">
            <button type="button" className="nav-link site-auth-sign-in">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal" forceRedirectUrl="/app">
            <button type="button" className="btn-primary site-auth-sign-up">
              Get started
            </button>
          </SignUpButton>
        </div>
      }
    >
      <AccountMenu />
    </Show>
  );
}

export function AuthControls({ enabled }: { enabled: boolean }) {
  if (!enabled) {
    return <span className="text-xs text-muted">Demo mode</span>;
  }

  return (
    <Suspense fallback={<span className="text-sm text-muted">Loading account…</span>}>
      <Controls />
    </Suspense>
  );
}
