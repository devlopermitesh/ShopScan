import { PageIntro } from "@/components/marketing/page-intro";

export default function ContactPage() {
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || "[NOT CONFIGURED]";
  const privacyEmail = process.env.PRIVACY_CONTACT_EMAIL?.trim() || "[NOT CONFIGURED]";

  return (
    <div className="space-y-10 py-8">
      <PageIntro
        eyebrow="Contact"
        title="Contact details must be configured before launch"
        description="No support address, grievance contact or legal entity is being invented for this build. The values below come only from local environment configuration."
      />

      <section className="grid gap-3 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="font-semibold">Support</h2>
          <p className="mt-2 break-words text-sm text-muted">{supportEmail}</p>
          {supportEmail.startsWith("[") ? (
            <p className="mt-4 text-xs text-muted">
              Set <code>SUPPORT_EMAIL</code> in the deployment environment.
            </p>
          ) : (
            <a
              href={`mailto:${supportEmail}`}
              className="mt-4 inline-block text-sm text-primary underline"
            >
              Send an email
            </a>
          )}
        </div>
        <div className="card p-6">
          <h2 className="font-semibold">Privacy and grievances</h2>
          <p className="mt-2 break-words text-sm text-muted">{privacyEmail}</p>
          {privacyEmail.startsWith("[") ? (
            <p className="mt-4 text-xs text-muted">
              Set <code>PRIVACY_CONTACT_EMAIL</code> in the deployment environment.
            </p>
          ) : (
            <a
              href={`mailto:${privacyEmail}`}
              className="mt-4 inline-block text-sm text-primary underline"
            >
              Send an email
            </a>
          )}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-semibold">Before publishing this page</h2>
        <ul className="mt-4 space-y-2 text-sm leading-6 text-muted">
          <li>Confirm the legal business name and registered address.</li>
          <li>Provide a monitored support email and privacy/grievance contact.</li>
          <li>Decide response timelines and jurisdiction with the appropriate reviewers.</li>
        </ul>
      </section>
    </div>
  );
}
