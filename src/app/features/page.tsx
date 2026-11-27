import Link from "next/link";
import { QrMark } from "@/components/layout/qr-mark";
import { FeatureTelemetry, TelemetryCurve } from "@/components/marketing/feature-telemetry";
import {
  MarketingActions,
  MarketingCta,
  MarketingHeading,
  MarketingSteps,
  QrIllustration,
} from "@/components/marketing/marketing-sections";

export const metadata = {
  title: "Features — StoreScan",
  description: "Explore QR routing, store comparisons, and scan analytics for physical retail.",
};

const examples = [
  {
    category: "Storefront decal",
    material: "Glass vinyl",
    title: "Window Decal Sticker",
    subtitle: "Follow on Instagram · Ghansoli front entrance",
    destination: "@ghansoli_store",
    result: "426 example scans",
    goal: "Brand reach",
    color: "var(--color-channel-ig)",
  },
  {
    category: "Countertop A6",
    material: "Clear acrylic",
    title: "Acrylic Counter Standee",
    subtitle: "Rate us on Google · Billing desk 01",
    destination: "Google Maps place",
    result: "512 example scans",
    goal: "Local discovery",
    color: "var(--color-channel-google)",
  },
  {
    category: "Kraft paper tag",
    material: "350 GSM hang tag",
    title: "Shopping Bag Tag",
    subtitle: "Reorder on WhatsApp · Takeaway tag",
    destination: "WhatsApp catalog",
    result: "346 example scans",
    goal: "Repeat orders",
    color: "var(--color-channel-web)",
  },
];

const ranks = [
  ["Ghansoli Outlet", "Palm Beach Corridor", "1,284", "+18.4%"],
  ["Powai Galleria", "Central Avenue", "871", "+12.0%"],
  ["Thane Viviana", "Eastern Express Mall", "640", "+5.4%"],
];

const capabilities = [
  [
    "▤",
    "Store-wise reports",
    "Export filtered CSV reports for store managers, franchise partners, and regional teams.",
  ],
  [
    "◷",
    "Time-of-day scan curves",
    "See how scans move across shifts and find the busiest times at each location.",
  ],
  [
    "▯",
    "Device breakdown",
    "Compare broad device categories to better understand how shoppers open QR links.",
  ],
  [
    "♙",
    "Organization access",
    "Keep store analytics and QR management scoped to the signed-in organization.",
  ],
  [
    "✓",
    "Bot filtering",
    "Compare estimated human scans with raw traffic, which can include bots and link previews.",
  ],
  [
    "◐",
    "Light and dark views",
    "Use the theme toggle to switch between light counters and low-light environments.",
  ],
];

export default function FeaturesPage() {
  return (
    <div className="marketing-page marketing-wrap features-page">
      <section className="marketing-hero">
        <div>
          <p className="marketing-pill">Features &amp; capabilities · Built for physical retail</p>
          <h1>Everything you need to know which store brings the crowd</h1>
          <p className="marketing-description">
            Scan telemetry, editable QR destinations, and store-by-store benchmarking built for
            retail operators in India.
          </p>
          <MarketingActions secondary="See pricing" secondaryHref="/pricing" />
          <ul className="feature-perks">
            <li>✓ No dedicated hardware</li>
            <li>ϟ Editable redirects</li>
            <li>▧ Works with any printer</li>
          </ul>
        </div>
        <QrIllustration className="feature-hero-art">
          <div className="marketing-card feature-float feature-float-back">
            <span className="marketing-status">Example standees</span>
            <p>▦ Billing Desk Standee #01</p>
            <p>▦ Entrance Door Decal #02</p>
          </div>
          <div className="marketing-card feature-float feature-float-middle">
            <p className="marketing-kicker">Fleet scan rankings</p>
            {ranks.slice(0, 2).map(([name, , count]) => (
              <p key={name}>
                {name}
                <strong>{count} scans</strong>
              </p>
            ))}
          </div>
          <div className="marketing-card feature-float feature-float-front">
            <div>
              <span>Example network volume</span>
              <strong>
                12,386 <small>+24.8%</small>
              </strong>
            </div>
            <TelemetryCurve />
          </div>
        </QrIllustration>
      </section>

      <section className="marketing-section marketing-split">
        <div className="marketing-reveal">
          <MarketingHeading eyebrow="Scan telemetry" title="Track each in-store QR scan">
            See when a shopper scans a standee or a door decal. StoreScan records the scan as it
            routes the shopper to the destination.
          </MarketingHeading>
          <ul className="marketing-checklist">
            {[
              "Update the destination while keeping the printed QR code",
              "Review bot-filtered estimates alongside raw hits",
              "See activity by store, channel, and business date",
            ].map((text) => (
              <li key={text}>
                <span aria-hidden="true">✓</span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <FeatureTelemetry />
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="Flexible destinations"
            title="A QR destination for every counter"
          >
            Use store QR codes for menus, seasonal offers, reviews, and catalogs. Point each channel
            to the page that matters to your shoppers.
          </MarketingHeading>
          <ul className="feature-channel-tags">
            {["Instagram", "Google Reviews", "Menu / Catalog", "WhatsApp", "Offers"].map(
              (label) => (
                <li key={label}>{label}</li>
              ),
            )}
          </ul>
        </div>
        <div className="marketing-grid marketing-grid-3 mt-6">
          {examples.map((example) => (
            <article
              key={example.title}
              className="marketing-card feature-qr-card marketing-reveal"
            >
              <div className="feature-sample-meta">
                <strong style={{ color: example.color }}>{example.category}</strong>
                <span>{example.material}</span>
              </div>
              <h3>{example.title}</h3>
              <p>{example.subtitle}</p>
              <div className="marketing-panel feature-qr-panel">
                <span className="feature-qr-mark">
                  <QrMark />
                </span>
                <div>
                  <small>Destination</small>
                  <strong>{example.destination}</strong>
                  <small className="text-positive">{example.result}</small>
                </div>
              </div>
              <small>Target · {example.goal}</small>
            </article>
          ))}
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading eyebrow="Benchmarking" title="See who is winning across your fleet">
            Compare outlets side by side and see which store and channel combinations are worth
            repeating.
          </MarketingHeading>
        </div>
        <div className="marketing-split features-compare">
          <div className="marketing-card marketing-reveal">
            <div className="telemetry-toolbar">
              <h3>Store Leaderboard</h3>
              <small>Sample · Last 7 days</small>
            </div>
            <ol className="feature-ranks">
              {ranks.map(([name, location, count, growth], index) => (
                <li key={name} className="marketing-panel">
                  <span className="feature-rank">{index + 1}</span>
                  <div>
                    <strong>{name}</strong>
                    <small>{location}</small>
                  </div>
                  <div>
                    <strong>{count}</strong>
                    <small className="text-positive">{growth}</small>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/#leaderboard" className="marketing-text-link">
              Explore the demo leaderboard
            </Link>
          </div>
          <div className="marketing-card marketing-reveal">
            <div className="telemetry-toolbar">
              <h3>Head-to-Head Branch Analytics</h3>
              <small>Sample · Last 7 days</small>
            </div>
            <div className="marketing-grid marketing-grid-2 feature-compare-outlets">
              {(
                [
                  [ranks[0], "Branch A"],
                  [ranks[1], "Branch B"],
                ] as const
              ).map(([outlet, label]) => (
                <div key={label} className="marketing-panel">
                  <small>{label}</small>
                  <strong>{outlet[0]}</strong>
                  <small>{outlet[1]}</small>
                </div>
              ))}
            </div>
            {[
              ["Weekly scans", "1,284", "871", 60],
              ["Estimated scan activity", "58%", "42%", 58],
            ].map(([label, left, right, percent]) => (
              <div key={label} className="feature-bar">
                <div>
                  <strong>{left}</strong>
                  <span>{label}</span>
                  <strong>{right}</strong>
                </div>
                <div className="feature-bar-track" aria-hidden="true">
                  <span style={{ width: `${percent}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-section marketing-split">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="Dynamic redirection"
            title="Edit destination links without touching the printer"
          >
            Reuse the same acrylic standees, tabletop tents, and laminated stickers as campaigns
            change.
          </MarketingHeading>
          <p className="marketing-panel">
            <strong>Keep the QR code you already printed.</strong>
            <br />
            Change the URL in your dashboard and keep the same store link on the counter.
          </p>
        </div>
        <div className="marketing-card feature-editor marketing-reveal">
          <div className="telemetry-toolbar">
            <h3>Edit QR Destination</h3>
            <span className="marketing-status">Preview</span>
          </div>
          <dl>
            <div>
              <dt>Campaign name</dt>
              <dd className="marketing-panel">Ghansoli · Monsoon Clearance Catalog</dd>
            </div>
            <div>
              <dt>Destination URL</dt>
              <dd className="marketing-panel">https://example.com/monsoon-catalog</dd>
            </div>
            <div>
              <dt>Printed asset</dt>
              <dd className="marketing-panel">Standee #02 · Ghansoli billing desk</dd>
            </div>
          </dl>
          <Link href="/app/links" className="marketing-button marketing-button-primary">
            Manage QR links
          </Link>
        </div>
      </section>

      <section className="marketing-section">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="Built-in capabilities"
            title="Everything else your retail operations need"
          >
            Give store managers a clear view of scan activity and give regional teams reports they
            can share.
          </MarketingHeading>
        </div>
        <div className="marketing-grid marketing-grid-3">
          {capabilities.map(([icon, label, detail]) => (
            <article key={label} className="marketing-card marketing-reveal">
              <span className="marketing-icon" aria-hidden="true">
                {icon}
              </span>
              <h3>{label}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>

      <MarketingSteps />
      <MarketingCta
        accent
        eyebrow="Multi-store QR analytics"
        title="Ready to know which store brings the crowd?"
      >
        Set up your first branch and use the QR codes you already plan to print.
      </MarketingCta>
    </div>
  );
}
