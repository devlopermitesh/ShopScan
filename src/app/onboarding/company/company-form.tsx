"use client";

import { SignOutButton, useAuth, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { Card } from "@/components/ui/card";
import { createCompany } from "./actions";
import {
  businessTypes,
  getLogoError,
  logoTypes,
  planStepUrl,
  storeCounts,
} from "./company-profile";

const fieldLabel =
  "grid min-w-0 gap-1.5 text-sm font-medium text-ink [&_small]:text-xs [&_small]:font-normal [&_small]:text-muted";
const inputControl =
  "min-h-10 w-full min-w-0 rounded-control border border-line bg-canvas px-3 text-base font-normal text-ink placeholder:text-muted/80 hover:border-muted/60 sm:text-sm";
const primaryButton =
  "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-zinc-950 transition hover:brightness-105 disabled:cursor-wait disabled:opacity-60";
const errorText = "text-sm text-red-700 in-[[data-theme=dark]]:text-red-300";
const legalLink = "rounded-sm font-medium text-ink underline underline-offset-2 hover:text-muted";

export function OnboardingSignOut() {
  return (
    <SignOutButton redirectUrl="/sign-in">
      <button
        className="mx-auto mt-3 block min-h-10 cursor-pointer rounded-control px-3 text-sm text-muted underline-offset-4 transition hover:text-ink hover:underline"
        type="button"
      >
        Sign out
      </button>
    </SignOutButton>
  );
}

export function ActivateCompany({
  organizationId,
  destination = "/app",
}: {
  organizationId: string;
  destination?: string;
}) {
  const { isLoaded } = useAuth();
  const clerk = useClerk();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isLoaded || started.current) return;
    started.current = true;
    void clerk
      .setActive({
        organization: organizationId,
        navigate: ({ decorateUrl }) => window.location.replace(decorateUrl(destination)),
      })
      .catch(() => setFailed(true));
  }, [attempt, clerk, destination, isLoaded, organizationId]);

  return failed ? (
    <Card className="mx-auto w-full max-w-md space-y-4 p-5 sm:p-6">
      <p role="alert">Your company exists, but we couldn’t open it.</p>
      <button
        className={primaryButton}
        type="button"
        onClick={() => {
          started.current = false;
          setFailed(false);
          setAttempt((current) => current + 1);
        }}
      >
        Retry
      </button>
    </Card>
  ) : (
    <p
      className="mx-auto w-full max-w-md rounded-card border border-line bg-card p-5 text-sm text-muted"
      role="status"
    >
      Opening your company…
    </p>
  );
}

function RequiredMark() {
  return (
    <span className="font-semibold text-primary" aria-hidden="true">
      {" "}
      *
    </span>
  );
}

export function CompanyForm() {
  const [state, action, pending] = useActionState(createCompany, null);
  const [logoName, setLogoName] = useState("");
  const [logoError, setLogoError] = useState("");
  const logoInput = useRef<HTMLInputElement>(null);

  if (state && "organizationId" in state) {
    return (
      <ActivateCompany
        organizationId={state.organizationId}
        destination={state.logoUploadFailed ? `${planStepUrl}&logo=failed` : planStepUrl}
      />
    );
  }

  return (
    <Card className="min-w-0 p-5 shadow-sm sm:p-7">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">
        Tell us about your business
      </h1>
      <p className="mt-1.5 text-sm text-muted">Create one profile for all your stores.</p>

      <form
        className="mt-5 space-y-4"
        action={action}
        onSubmit={(event) => {
          event.preventDefault();
          // Keep the entered values when server validation returns an error.
          const data = new FormData(event.currentTarget);
          startTransition(() => action(data));
        }}
      >
        <div className="grid gap-3">
          <label className={fieldLabel}>
            <span>
              Company name
              <RequiredMark />
            </span>
            <input
              className={inputControl}
              name="name"
              autoComplete="organization"
              placeholder="Enter company name"
              maxLength={200}
              required
            />
          </label>
          <label className={fieldLabel}>
            <span>
              Business type
              <RequiredMark />
            </span>
            <select
              className={`${inputControl} invalid:text-muted`}
              name="businessType"
              defaultValue=""
              required
            >
              <option value="" disabled>
                Select business type
              </option>
              {businessTypes.map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <fieldset className={fieldLabel}>
            <legend className="mb-1.5">
              Number of stores
              <RequiredMark />
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {storeCounts.map((count) => (
                <label key={count} className="relative cursor-pointer">
                  <input
                    className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    type="radio"
                    name="storeCount"
                    value={count}
                    required
                  />
                  <span className="grid min-h-9 min-w-9 place-items-center rounded-full border border-line bg-canvas px-2.5 text-xs font-medium text-muted transition peer-checked:border-primary peer-checked:bg-primary/15 peer-checked:text-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary">
                    {count}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className={fieldLabel}>
            <span>
              City of head office
              <RequiredMark />
            </span>
            <input
              className={inputControl}
              name="city"
              autoComplete="address-level2"
              placeholder="Enter city"
              maxLength={120}
              required
            />
          </label>
          <label className={fieldLabel}>
            <span>
              Phone <small>(optional)</small>
            </span>
            <span className="flex min-w-0 rounded-control bg-canvas">
              <span
                className="grid place-items-center rounded-s-control border border-e-0 border-line px-3 text-xs font-medium text-muted"
                aria-hidden="true"
              >
                +91
              </span>
              <input
                className={`${inputControl} rounded-s-none`}
                type="tel"
                name="phone"
                autoComplete="tel-national"
                maxLength={32}
              />
            </span>
          </label>
          <div className={fieldLabel}>
            <label htmlFor="company-report-email">
              Report email <small>(optional)</small>
            </label>
            <input
              className={inputControl}
              id="company-report-email"
              type="email"
              name="reportEmail"
              autoComplete="email"
              maxLength={254}
              aria-describedby="company-report-help"
            />
            <small id="company-report-help">Defaults to your primary account email.</small>
          </div>
          <div className={fieldLabel}>
            <label htmlFor="company-logo">
              Logo upload <small>(optional)</small>
            </label>
            <div className="relative flex min-h-14 items-center gap-2.5 rounded-control border border-dashed border-line bg-canvas p-2.5 hover:border-muted/60 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
              <input
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                id="company-logo"
                ref={logoInput}
                type="file"
                name="logo"
                accept={logoTypes.join(",")}
                aria-describedby={
                  logoError ? "company-logo-help company-logo-error" : "company-logo-help"
                }
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0] ?? null;
                  const error = getLogoError(file) ?? "";
                  event.currentTarget.setCustomValidity(error);
                  setLogoError(error);
                  setLogoName(file?.name ?? "");
                }}
              />
              <WorkspaceIcon
                name="store"
                className="box-content shrink-0 rounded-lg bg-primary/12 p-2 text-primary"
              />
              <span className="min-w-0 flex-1 leading-tight">
                <strong className="block truncate text-xs font-semibold text-ink">
                  {logoName || "Choose a company logo"}
                </strong>
                <small className="mt-0.5 block" id="company-logo-help">
                  PNG, JPG or SVG up to 2 MB
                </small>
              </span>
              <span
                className="rounded-md border border-line bg-card px-2 py-1 text-xs font-medium text-ink"
                aria-hidden="true"
              >
                {logoName ? "Change" : "Browse"}
              </span>
            </div>
            {logoError && (
              <p className={errorText} id="company-logo-error" role="alert">
                {logoError}
              </p>
            )}
            {logoName && (
              <button
                className="cursor-pointer justify-self-start rounded-sm text-xs text-muted underline underline-offset-2 hover:text-ink"
                type="button"
                onClick={() => {
                  if (!logoInput.current) return;
                  logoInput.current.value = "";
                  logoInput.current.setCustomValidity("");
                  logoInput.current.focus();
                  setLogoName("");
                  setLogoError("");
                }}
              >
                Remove logo
              </button>
            )}
          </div>
          <div className="flex items-start gap-2 text-xs leading-5 text-muted">
            <input
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary"
              id="company-consent"
              type="checkbox"
              name="consent"
              required
            />
            <div>
              <label className="cursor-pointer" htmlFor="company-consent">
                I agree to the
              </label>{" "}
              <Link className={legalLink} href="/terms" target="_blank">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link className={legalLink} href="/privacy" target="_blank">
                Privacy Policy
              </Link>
              .
            </div>
          </div>
        </div>
        {state && "error" in state && (
          <p className={errorText} role="alert">
            {state.error}
          </p>
        )}
        <button className={primaryButton} type="submit" disabled={pending}>
          {pending ? "Creating company…" : "Create company and continue"}
          {!pending && <WorkspaceIcon name="chevron" className="size-4 shrink-0" />}
        </button>
      </form>
      <OnboardingSignOut />
    </Card>
  );
}
