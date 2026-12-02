import Link from "next/link";
import { QrMark } from "@/components/layout/qr-mark";
import {
  MarketingActions,
  MarketingCta,
  MarketingHeading,
  QrIllustration,
} from "@/components/marketing/marketing-sections";

export const metadata = {
  title: "About — StoreScan",
  description:
    "Why StoreScan builds editable printed QR links and clear scan analytics for physical retail.",
};

const principles = [
  [
    "∞",
    "Printed QR codes should keep working",
    "Campaigns change more often than counter displays. An editable destination lets you reuse the same printed QR code.",
  ],
  [
    "◴",
    "Simple numbers over complex dashboards",
    "Find the branches getting scans, see their busiest times, and find out which channels shoppers visit.",
  ],
  [
    "◇",
    "Keep scan data minimal",
    "Use store-level patterns and broad device categories to understand what is happening on the retail floor.",
  ],
];

const dataPractices = [
  [
    "Minimal scan records",
    "The analytics tables use the code, time, broad device type, and bot flag.",
  ],
  [
    "Reusable printed materials",
    "Change where a standee, table mat, or shopfront decal sends shoppers.",
  ],
  [
    "Local business dates",
    "Reports use Kolkata business dates so stores can compare the same trading day.",
  ],
  ["Exportable analytics", "Authorized teams can download filtered CSV reports for their stores."],
];

export default function AboutPage() {
  return (
    <div className="marketing-page marketing-wrap about-page">
      <section className="marketing-hero">
        <div>
          <p className="marketing-pill">About StoreScan · Built for Indian retailers</p>
          <h1>Built for shops that print QR codes and wonder if they work</h1>
          <p className="marketing-description">
            StoreScan brings together scan analytics and editable destinations for the QR codes you
            print on storefronts, counters, and packaging.
          </p>
          <MarketingActions secondary="Read our backstory" secondaryHref="#our-story" />
        </div>
        <QrIllustration className="about-hero-art">
          <div className="marketing-card about-qr-card">
            <span className="feature-qr-mark">
              <QrMark />
            </span>
            <div>
              <small>Window decal</small>
              <strong>Follow on Instagram</strong>
              <small>Ghansoli · Front entrance</small>
              <small className="text-positive">Example · 1,429 scans</small>
            </div>
          </div>
          <div className="marketing-card about-qr-card">
            <span className="feature-qr-mark">
              <QrMark />
            </span>
            <div>
              <small>Acrylic standee</small>
              <strong>Rate us on Google</strong>
              <small>Billing counter 01 · Main desk</small>
              <small className="text-positive">Editable QR destination</small>
            </div>
          </div>
          <p>♻ Reuse the standee when the destination changes</p>
        </QrIllustration>
      </section>

      <section id="our-story" className="marketing-section about-story">
        <div className="marketing-reveal">
          <MarketingHeading
            centered
            eyebrow="Origin & purpose"
            title="Started on the retail floor, not in a slide deck"
          />
          <div className="about-story-copy">
            <p>
              Every branch had acrylic stands, bag inserts, and window decals. The printed codes
              were easy to put out, but it was hard to tell which store or placement brought
              shoppers to a digital channel.
            </p>
            <p>
              When an Instagram promotion ended or a catalog link changed, replacing every standee
              took time. We built StoreScan to let teams see which codes get scanned and change
              where they lead from one place.
            </p>
          </div>
          <div className="marketing-panel about-story-note">
            <span className="marketing-icon" aria-hidden="true">
              ♻
            </span>
            <div>
              <strong>Zero reprints when a destination changes</strong>
              <small>The printed code stays on the counter while the link is updated.</small>
            </div>
          </div>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="What we believe"
            title="Three principles that guide every decision we make"
          />
        </div>
        <div className="marketing-grid marketing-grid-3">
          {principles.map(([icon, title, detail]) => (
            <article key={title} className="marketing-card marketing-reveal">
              <span className="marketing-icon" aria-hidden="true">
                {icon}
              </span>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="Transparency & data privacy"
            title="How we handle physical-to-digital data"
          />
        </div>
        <div className="marketing-card about-data marketing-reveal">
          <div className="about-data-head">
            <span className="marketing-status">Store-level analytics</span>
          </div>
          <ul className="marketing-grid marketing-grid-2 marketing-checklist">
            {dataPractices.map(([title, detail]) => (
              <li key={title}>
                <span aria-hidden="true">✓</span>
                <div>
                  <strong>{title}</strong>
                  <p>{detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/privacy" className="marketing-text-link">
            Read the privacy policy draft
          </Link>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading eyebrow="The team" title="The people behind StoreScan">
            Talk to the team building StoreScan about your stores, printed QR codes, and reporting
            needs.
          </MarketingHeading>
        </div>
        <div className="marketing-split about-team">
          <article className="marketing-card marketing-reveal">
            <div className="about-founder">
              <span aria-hidden="true">MG</span>
              <div>
                <h3>Mitesh Gehlot</h3>
                <p>Founder &amp; Product Engineer</p>
              </div>
            </div>
            <p>
              StoreScan is built around the daily work of retail teams, from setting up a store
              counter to comparing scans across a fleet.
            </p>
          </article>
          <article className="marketing-card marketing-reveal">
            <h3>Team &amp; operations</h3>
            <div className="marketing-grid marketing-grid-2">
              <div className="marketing-panel">
                <small>Product</small>
                <strong>StoreScan Retail Intelligence</strong>
              </div>
              <div className="marketing-panel">
                <small>Region</small>
                <strong>Mumbai Metropolitan Region</strong>
              </div>
              <div className="marketing-panel">
                <small>Support</small>
                <Link href="/contact">Contact the team</Link>
              </div>
              <div className="marketing-panel">
                <small>Retail rollout</small>
                <Link href="/contact#send-message">Arrange a walkthrough</Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section className="marketing-panel about-contact marketing-reveal">
        <div>
          <p className="marketing-kicker">Direct access</p>
          <h2>Questions? Talk to a real person</h2>
          <p>Tell us how you plan to use StoreScan across your locations.</p>
        </div>
        <Link href="/contact" className="marketing-button marketing-button-secondary">
          Contact the StoreScan team
        </Link>
      </section>

      <MarketingCta
        accent
        eyebrow="Reusable QR codes"
        title="Ready to know which store brings the crowd?"
      >
        Bring your store links, QR codes, and scan activity together in one dashboard.
      </MarketingCta>
    </div>
  );
}
