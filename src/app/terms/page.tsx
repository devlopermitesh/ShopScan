import { LegalDraftNotice, LegalSection, Placeholder } from "@/components/marketing/legal-draft";
import { PageIntro } from "@/components/marketing/page-intro";

export default function TermsPage() {
  return (
    <div className="space-y-6 py-8">
      <PageIntro
        eyebrow="Policy draft"
        title="Terms of Service template"
        description="No live service is offered on this page. These fields exist so that reviewed terms can be written before launch."
      />
      <LegalDraftNotice />

      <LegalSection title="Parties">
        <p>
          The offering entity would be <Placeholder>Legal business name</Placeholder> of{" "}
          <Placeholder>Registered address</Placeholder>. Effective date:{" "}
          <Placeholder>Effective date</Placeholder>.
        </p>
      </LegalSection>

      <LegalSection title="Accounts and organizations">
        <p>
          Access would be controlled through Clerk users and organizations. One organization maps to
          one company; users may only act within their granted role and organization. Account
          creation, invitations, removal and ownership transfer rules must be completed before
          launch.
        </p>
      </LegalSection>

      <LegalSection title="QR destinations and customer responsibilities">
        <p>
          Customers remain responsible for the content and legality of destinations behind their QR
          codes and for ensuring printed material points to the intended short link. The app
          validates destination syntax and scheme, but no external security certification is
          claimed.
        </p>
      </LegalSection>

      <LegalSection title="Availability and measurement">
        <p>
          Scan telemetry is best-effort and is not exactly-once event logging. Analytics distinguish
          raw hits from estimated human scans. No uptime, latency or accuracy guarantee is made on
          this draft page.
        </p>
      </LegalSection>

      <LegalSection title="Billing, suspension and termination">
        <p>
          Plans, prices, trial terms, refunds, suspension grounds and notice periods are not
          published: <Placeholder>Billing terms</Placeholder>. No payment is requested by this
          build.
        </p>
      </LegalSection>

      <LegalSection title="Remaining legal fields">
        <p>
          Intellectual property: <Placeholder>IP terms</Placeholder>. Liability and dispute terms:{" "}
          <Placeholder>Liability terms</Placeholder>. Governing law:{" "}
          <Placeholder>Governing law</Placeholder>. Contact:{" "}
          <Placeholder>Support email</Placeholder>.
        </p>
      </LegalSection>
    </div>
  );
}
