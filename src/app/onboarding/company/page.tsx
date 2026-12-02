import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { CompanyPlanSelection } from "@/components/billing/onboarding-plan-cards";
import { QrMark } from "@/components/layout/qr-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { getTenant } from "@/lib/auth/tenant";
import { ActivateCompany, CompanyForm, OnboardingSignOut } from "./company-form";
import { planStepUrl } from "./company-profile";

type SearchParams = Promise<{ step?: string | string[]; logo?: string | string[] }>;

const statusPanel =
  "mx-auto w-full max-w-md rounded-card border border-line bg-card p-5 text-sm text-muted";

function OnboardingSteps({ step }: { step: 1 | 2 }) {
  return (
    <ol
      className="flex items-center justify-center gap-2.5 text-xs sm:gap-4 sm:text-sm"
      aria-label="Company onboarding progress"
    >
      <li
        aria-current={step === 1 ? "step" : undefined}
        className="group flex items-center gap-2 whitespace-nowrap text-muted aria-[current=step]:font-semibold aria-[current=step]:text-ink"
      >
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-full bg-positive/12 text-xs font-semibold text-positive group-aria-[current=step]:bg-primary group-aria-[current=step]:text-zinc-950"
        >
          {step === 2 ? "✓" : "1"}
        </span>
        Create company
      </li>
      <li
        aria-current={step === 2 ? "step" : undefined}
        className="group flex items-center gap-2 whitespace-nowrap text-muted aria-[current=step]:font-semibold aria-[current=step]:text-ink"
      >
        <span aria-hidden="true" className="me-4 h-px w-5 bg-line sm:w-12" />
        <span
          aria-hidden="true"
          className="grid size-6 shrink-0 place-items-center rounded-full border border-line bg-card text-xs font-semibold group-aria-[current=step]:border-primary group-aria-[current=step]:bg-primary group-aria-[current=step]:text-zinc-950"
        >
          2
        </span>
        Choose plan
      </li>
    </ol>
  );
}

function StorePreview() {
  const qrProduct =
    "relative grid size-10 place-items-center rounded-lg border border-white/20 bg-zinc-900 text-orange-300 before:absolute before:bottom-full before:left-1/2 before:h-4 before:border-s before:border-dashed before:border-white/30";

  return (
    <aside className="relative isolate overflow-hidden rounded-card border border-white/10 bg-zinc-900 px-5 py-8 text-center text-white shadow-sm sm:px-7 sm:py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,white_1px,transparent_1px)] bg-size-[16px_16px] opacity-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,color-mix(in_srgb,var(--color-primary)_22%,transparent),transparent_66%)]"
      />
      <div className="mx-auto w-full max-w-52" aria-hidden="true">
        <div className="grid h-7 grid-cols-4 divide-x divide-white/35 rounded-t-lg border border-white/35 bg-white/5 [&>span:nth-child(odd)]:bg-primary/15">
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="mx-1 grid h-20 grid-cols-[1fr_2fr] gap-3 rounded-b-lg border border-t-0 border-white/35 px-4 pt-3">
          <div className="rounded-t-md border border-b-0 border-white/35 bg-white/5" />
          <div className="h-11 rounded-md border border-white/35 bg-primary/10" />
        </div>
        <div className="flex justify-evenly pt-4">
          <span className={`${qrProduct} border-primary/70`}>
            <QrMark className="size-4" />
          </span>
          <span
            className={`${qrProduct} after:absolute after:inset-x-0.5 after:top-full after:h-1 after:rounded-b-md after:border after:border-white/20`}
          >
            <QrMark className="size-4" />
          </span>
          <span className={`${qrProduct} rounded-t-2xl`}>
            <QrMark className="size-4" />
          </span>
        </div>
      </div>
      <h2 className="mt-7 text-lg font-semibold tracking-tight">Set up once. Track every store.</h2>
      <p className="mx-auto mt-2 max-w-[31ch] text-sm leading-6 text-zinc-300">
        Generate QR stickers, counter standees, and product tags linked to your company profile.
      </p>
    </aside>
  );
}

function OnboardingLayout({ step, children }: { step: 1 | 2; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 sm:space-y-8">
      <OnboardingSteps step={step} />
      <div className="grid min-w-0 items-start gap-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:gap-6">
        {children}
        <StorePreview />
      </div>
    </div>
  );
}

async function CompanySetup({ searchParams }: { searchParams: SearchParams }) {
  const [tenant, query] = await Promise.all([getTenant(), searchParams]);
  const choosingPlan = query.step === "plan";
  const logoUploadFailed = query.logo === "failed";
  const planDestination = logoUploadFailed ? `${planStepUrl}&logo=failed` : planStepUrl;

  switch (tenant.status) {
    case "signed-out":
      redirect("/sign-in");
    case "ready":
      if (!choosingPlan) redirect("/app");
      return (
        <div className="space-y-6">
          <OnboardingSteps step={2} />
          <header className="mx-auto max-w-xl space-y-2 text-center">
            <p className="text-sm font-medium text-positive">{tenant.companyName} is set up</p>
            <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Choose a plan for your stores
            </h1>
            <p className="text-sm leading-6 text-muted sm:text-base">
              Start a 14-day free trial for your company. Choose a plan to authorize monthly
              billing.
            </p>
          </header>
          {logoUploadFailed && (
            <p
              className="mx-auto max-w-xl text-center text-sm text-red-700 in-[[data-theme=dark]]:text-red-300"
              role="alert"
            >
              Your company was saved, but the logo couldn’t be uploaded.
            </p>
          )}
          <CompanyPlanSelection onboarding />
          <OnboardingSignOut />
        </div>
      );
    case "activation-required":
      return (
        <ActivateCompany
          organizationId={tenant.companyId}
          destination={choosingPlan ? planDestination : "/app"}
        />
      );
    case "multiple-companies":
      return (
        <p className={statusPanel} role="alert">
          This account belongs to more than one company. Ask your account owner to resolve your
          memberships before continuing.
        </p>
      );
    case "unavailable":
      return (
        <p className={statusPanel} role="alert">
          Company setup could not be loaded. Refresh to try again.
        </p>
      );
    case "no-company":
      return (
        <OnboardingLayout step={1}>
          <CompanyForm />
        </OnboardingLayout>
      );
  }
}

export default function CompanyOnboardingPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section
      className="mx-auto max-w-6xl [body:has(&)>:is(.site-header,.site-footer,.demo-banner)]:hidden [body:has(&)>main]:max-w-none [body:has(&)>main]:py-6 sm:[body:has(&)>main]:py-8"
      aria-label="Company onboarding"
    >
      <header className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-4 sm:mb-7">
        <div className="flex items-center gap-2.5 font-semibold tracking-tight text-ink">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-zinc-950">
            <QrMark className="size-4" />
          </span>
          StoreScan
        </div>
        <ThemeToggle />
      </header>
      <Suspense
        fallback={
          <p className={statusPanel} role="status">
            Loading company setup…
          </p>
        }
      >
        <CompanySetup searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
