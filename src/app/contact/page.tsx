import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "@/components/marketing/contact-form";

export const metadata = {
  title: "Contact — StoreScan",
  description:
    "Talk to StoreScan about QR standees, store scan analytics, or a multi-store rollout.",
};

function configuredEmail(value: string | undefined) {
  const email = value?.trim();
  return email && /^[^\s@<>?#]+@[^\s@<>?#]+\.[^\s@<>?#]+$/.test(email) ? email : null;
}

export default function ContactPage() {
  const supportEmail = configuredEmail(process.env.SUPPORT_EMAIL);
  const privacyEmail = configuredEmail(process.env.PRIVACY_CONTACT_EMAIL);

  return (
    <div className="marketing-page marketing-wrap contact-page">
      <section className="marketing-hero">
        <div>
          <p className="marketing-pill">Get in touch · We’re here to help</p>
          <h1>Speak with our retail telemetry team</h1>
          <p className="marketing-description">
            Whether you operate a handful of boutiques or a regional chain, talk to us about QR
            standees, scan reporting, and rollout across your stores.
          </p>
        </div>
        <div className="marketing-panel contact-region">
          <span className="marketing-icon" aria-hidden="true">
            ◎
          </span>
          <div>
            <strong>Mumbai Metropolitan Region</strong>
            <small>Retail deployment enquiries</small>
          </div>
        </div>
      </section>

      <section className="marketing-split contact-grid" aria-label="Contact StoreScan">
        <div className="contact-details marketing-reveal">
          <h2>Contact details</h2>
          <p className="marketing-description">
            Reach the team about getting started, setting up your QR links, or reviewing scan data.
          </p>
          <ul className="contact-list">
            <li>
              <span className="marketing-icon" aria-hidden="true">
                ✉
              </span>
              <div>
                <h3>Email channels</h3>
                {supportEmail ? (
                  <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
                ) : (
                  <span>Support email is currently unavailable.</span>
                )}
                {privacyEmail ? (
                  <a href={`mailto:${privacyEmail}`}>{privacyEmail}</a>
                ) : (
                  <Link href="/privacy">Privacy policy draft</Link>
                )}
              </div>
            </li>
            <li>
              <span className="marketing-icon" aria-hidden="true">
                ▦
              </span>
              <div>
                <h3>Retail onboarding</h3>
                <p>Discuss printed standees and QR destinations for your team.</p>
              </div>
            </li>
            <li>
              <span className="marketing-icon" aria-hidden="true">
                ◎
              </span>
              <div>
                <h3>Regional focus</h3>
                <p>Powai, Mumbai, Maharashtra</p>
              </div>
            </li>
            <li>
              <span className="marketing-icon" aria-hidden="true">
                ◷
              </span>
              <div>
                <h3>Walkthroughs</h3>
                <p>Share your fleet size and which channels you want to measure.</p>
              </div>
            </li>
          </ul>
          <div className="marketing-panel contact-note">
            <strong>Planning a multi-store rollout?</strong>
            <p>Include your store count, printed formats, and any links you want to keep using.</p>
          </div>

          <figure className="contact-map">
            <figcaption>
              <strong>Powai, Mumbai</strong>
              <small>Regional map</small>
            </figcaption>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Powai%2C%20Mumbai"
              aria-label="View Powai, Mumbai on Google Maps"
            >
              <Image
                src="/assets/contact-powai-map.webp"
                alt="Map of Powai and the surrounding Mumbai area"
                width={426}
                height={137}
                sizes="(min-width: 864px) 35vw, 100vw"
              />
              <span>View on Google Maps</span>
            </a>
          </figure>
        </div>

        <div id="send-message" className="marketing-card contact-message marketing-reveal">
          <h2>Send us a message</h2>
          <p className="marketing-description">
            Tell us about your retail fleet and what you’d like to see in a walkthrough.
          </p>
          <ContactForm supportEmail={supportEmail} />
        </div>
      </section>

      <section className="marketing-panel contact-answers marketing-reveal">
        <div>
          <p className="marketing-kicker">Fast-track answers</p>
          <h2>Have a quick question?</h2>
          <p className="marketing-description">
            Find answers about pricing, printed standees, and editable QR links.
          </p>
        </div>
        <Link href="/pricing#faq" className="marketing-button marketing-button-secondary">
          View frequently asked questions
        </Link>
      </section>
    </div>
  );
}
