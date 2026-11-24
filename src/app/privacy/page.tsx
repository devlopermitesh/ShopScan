import { LegalDraftNotice, LegalSection, Placeholder } from "@/components/marketing/legal-draft";
import { PageIntro } from "@/components/marketing/page-intro";

export default function PrivacyPage() {
  return (
    <div className="space-y-6 py-8">
      <PageIntro
        eyebrow="Policy draft"
        title="Privacy Policy template"
        description="This template records the data map and the decisions that must be completed before any policy can be published."
      />
      <LegalDraftNotice />

      <LegalSection title="Controller and scope">
        <p>
          The controller would be <Placeholder>Legal business name</Placeholder>, registered at{" "}
          <Placeholder>Registered address</Placeholder>. Effective date:{" "}
          <Placeholder>Effective date</Placeholder>. This draft does not apply to any live service.
        </p>
      </LegalSection>

      <LegalSection title="Information described in this build">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            Clerk holds user identity, authentication and organization membership data. The app
            stores the mapped company and authorization metadata.
          </li>
          <li>
            The app stores company, store and QR destination details, plus subscription metadata if
            billing is enabled later.
          </li>
          <li>
            A QR scan record contains the slug, UTC timestamp, broad device category and bot flag.
            Raw IP addresses are not stored in the application analytics tables by default.
          </li>
          <li>
            Hosting and identity providers may process network information in their own logs. Do not
            claim that no IP address is processed anywhere.
          </li>
          <li>
            Razorpay would handle payment credentials; the app must store only necessary identifiers
            and statuses, never card details.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Purposes">
        <p>
          Data would be used to authenticate users, resolve the correct tenant, serve approved QR
          destinations, produce store/channel analytics, respond to support requests and meet legal
          obligations. Any new purpose requires review before launch.
        </p>
      </LegalSection>

      <LegalSection title="Retention and deletion">
        <p>
          Raw scan retention: <Placeholder>Raw scan retention</Placeholder>. Aggregate retention:{" "}
          <Placeholder>Aggregate retention</Placeholder>. Backup retention:{" "}
          <Placeholder>Backup retention</Placeholder>. Deletion and anonymization workflow:{" "}
          <Placeholder>Deletion workflow</Placeholder>.
        </p>
      </LegalSection>

      <LegalSection title="Processors and transfers">
        <p>
          Expected processors include Clerk, Vercel and Neon, with optional Upstash and Razorpay.
          The final list, locations, subprocessor notices and cross-border transfer assessment must
          be completed: <Placeholder>Subprocessors</Placeholder>.
        </p>
      </LegalSection>

      <LegalSection title="Contact and grievances">
        <p>
          Privacy contact: <Placeholder>Privacy contact</Placeholder>. Grievance contact:{" "}
          <Placeholder>Grievance contact</Placeholder>. Support:{" "}
          <Placeholder>Support email</Placeholder>. Governing law:{" "}
          <Placeholder>Governing law</Placeholder>.
        </p>
      </LegalSection>
    </div>
  );
}
