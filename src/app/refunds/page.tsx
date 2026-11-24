import { LegalDraftNotice, LegalSection, Placeholder } from "@/components/marketing/legal-draft";
import { PageIntro } from "@/components/marketing/page-intro";

export default function RefundsPage() {
  return (
    <div className="space-y-6 py-8">
      <PageIntro
        eyebrow="Policy draft"
        title="Refund & Cancellation Policy template"
        description="Payments are not implemented in this build. This page records the decisions required before any refund or cancellation terms can be published."
      />
      <LegalDraftNotice />

      <LegalSection title="No current charges">
        <p>
          This build does not collect subscription payments, issue invoices or start paid plans.
          Nothing on this page should be read as an offer, a price or a promise of a refund.
        </p>
      </LegalSection>

      <LegalSection title="Fields to confirm before launch">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Eligibility and time windows for cancellation:{" "}
            <Placeholder>Cancellation window</Placeholder>.
          </li>
          <li>
            Refund conditions and processing timeline: <Placeholder>Refund terms</Placeholder>.
          </li>
          <li>
            Proration, partial refunds and plan changes: <Placeholder>Proration rules</Placeholder>.
          </li>
          <li>
            GST, tax invoices and registration status: <Placeholder>Tax terms</Placeholder>.
          </li>
          <li>
            Contact channel and escalation route: <Placeholder>Support email</Placeholder>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Provider and record keeping">
        <p>
          If Razorpay is enabled, its capabilities and settlement behaviour must be checked against
          the actual account before policy text is written. Subscription and payment event records
          would be kept for reconciliation: <Placeholder>Record retention</Placeholder>.
        </p>
      </LegalSection>
    </div>
  );
}
