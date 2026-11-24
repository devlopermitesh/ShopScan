import Link from "next/link";
import { ContactForm } from "@/components/marketing/contact-form";
import { PageIntro } from "@/components/marketing/page-intro";

export default function ContactPage() {
  const supportEmail = process.env.SUPPORT_EMAIL?.trim() || null;
  const privacyEmail = process.env.PRIVACY_CONTACT_EMAIL?.trim() || null;

  return (
    <div className="space-y-16 py-4">
      <PageIntro
        eyebrow="Get in touch"
        title="Contact details must be configured before launch"
        description="No support address, grievance contact, legal entity or response time is invented for this build. Values come only from local environment configuration."
      />

      <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]" aria-label="Contact options">
        <div className="space-y-4">
          <article className="card p-6">
            <p className="public-kicker">Email channels</p>
            <h2 className="mt-2 text-xl font-semibold">Support</h2>
            <p className="mt-3 break-words text-sm text-muted">
              {supportEmail ?? "[NOT CONFIGURED]"}
            </p>
            {supportEmail ? (
              <a
                href={`mailto:${supportEmail}`}
                className="mt-4 inline-block text-sm text-primary underline"
              >
                Send an email
              </a>
            ) : (
              <p className="mt-4 text-xs leading-5 text-muted">
                Set <code>SUPPORT_EMAIL</code> in the deployment environment.
              </p>
            )}
          </article>

          <article className="card p-6">
            <p className="public-kicker">Privacy and grievances</p>
            <h2 className="mt-2 text-xl font-semibold">Privacy contact</h2>
            <p className="mt-3 break-words text-sm text-muted">
              {privacyEmail ?? "[NOT CONFIGURED]"}
            </p>
            {privacyEmail ? (
              <a
                href={`mailto:${privacyEmail}`}
                className="mt-4 inline-block text-sm text-primary underline"
              >
                Send an email
              </a>
            ) : (
              <p className="mt-4 text-xs leading-5 text-muted">
                Set <code>PRIVACY_CONTACT_EMAIL</code> in the deployment environment.
              </p>
            )}
          </article>

          <article className="card p-6">
            <p className="public-kicker">Before publishing</p>
            <h2 className="mt-2 text-xl font-semibold">Details still required</h2>
            <ul className="mt-4 space-y-2 text-sm leading-6 text-muted">
              <li>• Confirm the legal business name and registered address.</li>
              <li>• Provide monitored support and privacy contact addresses.</li>
              <li>• Decide response timelines and jurisdiction with the appropriate reviewers.</li>
            </ul>
          </article>
        </div>

        <article className="card p-6">
          <p className="public-kicker">Send us a message</p>
          <h2 className="mt-2 text-xl font-semibold">Tell us what you need to verify</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            The form opens your email app with a prefilled message. It does not post to a server.
          </p>
          <div className="mt-6">
            <ContactForm supportEmail={supportEmail} />
          </div>
        </article>
      </section>

      <section className="card flex flex-col gap-5 p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="public-kicker">Fast-track answers</p>
          <h2 className="mt-2 text-xl font-semibold">Check the published status pages first</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Pricing is not published and legal pages are draft templates until reviewed.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/pricing" className="btn-secondary inline-flex items-center">
            Pricing status
          </Link>
          <Link href="/privacy" className="btn-secondary inline-flex items-center">
            Privacy draft
          </Link>
        </div>
      </section>
    </div>
  );
}
