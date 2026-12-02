import Image from "next/image";
import { MarketingCta, MarketingHeading } from "@/components/marketing/marketing-sections";
import { PricingPlans } from "@/components/marketing/pricing-plans";

export const metadata = {
  title: "Pricing — StoreScan",
  description: "Preview the Starter, Growth, and Business plans for multi-store QR analytics.",
};

const comparison = [
  {
    title: "Store capacity & deployments",
    rows: [
      ["Store locations", "5 stores", "Up to 25 stores", "Custom"],
      ["Dynamic QR codes", "20 codes", "100 codes", "Custom"],
      ["Regional store clusters", "—", "Included", "Custom clusters"],
      ["Store manager seats", "2 seats", "10 seats", "Role-scoped"],
    ],
  },
  {
    title: "Analytics & telemetry",
    rows: [
      ["Historical data retention", "30 days", "12 months", "Custom"],
      ["Scan counter updates", "Periodic", "Real-time", "Real-time"],
      ["Hourly rush-hour patterns", "—", "✓", "✓"],
      ["Store leaderboard", "—", "✓", "✓"],
      ["CSV exports", "Monthly", "Daily / on demand", "Automated options"],
    ],
  },
  {
    title: "Integrations & hardware",
    rows: [
      ["Printable QR assets", "✓", "✓", "✓"],
      ["Enterprise API sync", "—", "—", "✓"],
      ["Custom webhooks & POS", "—", "Webhooks", "Custom integration"],
    ],
  },
  {
    title: "Support & governance",
    rows: [
      ["Support channels", "Email", "Priority chat and email", "Dedicated support"],
      ["Service commitments", "—", "—", "Custom SLA"],
      ["Governance", "Organization access", "Team access", "Custom SSO and audit logs"],
    ],
  },
];

const faqs = [
  [
    "What happens to my printed QR codes if I change or pause my subscription?",
    "A printed code keeps the same link when you edit its destination. Routing during a plan pause will depend on the final subscription terms.",
  ],
  [
    "How does the up-to-25-stores limit work in the Growth tier?",
    "The preview shows up to 25 locations in one organization. Each location has its own set of QR links and analytics.",
  ],
  [
    "Can I switch between monthly and yearly billing?",
    "Use the toggle above to compare both billing options in the preview. Billing and plan changes are not active in this preview.",
  ],
  [
    "What is your cancellation and refund policy?",
    "Cancellation and refund terms are being drafted. Contact the team for the status of a specific rollout.",
  ],
  [
    "Do we need special scanners, tablets, or in-store hardware?",
    "Shoppers can scan a printed QR code with a standard smartphone camera. Use the counters and printed materials you already have.",
  ],
  [
    "How do you filter bots and accidental scans?",
    "StoreScan flags known automated traffic and shows estimated human scans alongside raw hits. The figures describe scan activity.",
  ],
];

export default function PricingPage() {
  return (
    <div className="marketing-page marketing-wrap pricing-page">
      <section className="marketing-hero is-centered">
        <div>
          <p className="marketing-pill">Retail pricing · Plan preview</p>
          <h1>Simple pricing that scales with your store footprint</h1>
          <p className="marketing-description">
            Explore example prices and plan allowances for your fleet. Contact StoreScan for current
            availability.
          </p>
        </div>
      </section>

      <PricingPlans />

      <section className="marketing-section marketing-split pricing-floor">
        <div className="marketing-reveal">
          <MarketingHeading
            eyebrow="Retail floor telemetry"
            title="Designed for registers, trial rooms, and entrance lobbies"
          >
            Print QR codes for standard acrylic stands and update the destination when a festival,
            sale, or seasonal campaign changes.
          </MarketingHeading>
          <div className="marketing-grid pricing-floor-stats">
            <div>
              <strong>0</strong>
              <small>Dedicated scanners</small>
            </div>
            <div>
              <strong>A6 &amp; 4×6</strong>
              <small>Countertop formats</small>
            </div>
            <div>
              <strong>Reusable</strong>
              <small>Printed QR links</small>
            </div>
          </div>
        </div>
        <Image
          className="pricing-photo marketing-reveal"
          src="/assets/pricing-retail-counter.webp"
          alt="A printed QR standee beside a laptop at a retail checkout"
          width={441}
          height={232}
          sizes="(min-width: 864px) 42vw, 100vw"
        />
      </section>

      <section className="marketing-section" aria-labelledby="plan-comparison">
        <div className="marketing-reveal">
          <MarketingHeading id="plan-comparison" centered title="Compare all features across tiers">
            Compare the allowances, analytics, and support proposed for each tier.
          </MarketingHeading>
        </div>
        <div
          className="pricing-table-wrap marketing-reveal"
          tabIndex={0}
          role="region"
          aria-labelledby="plan-comparison"
        >
          <table className="pricing-table">
            <thead>
              <tr>
                <th scope="col">Capabilities</th>
                <th scope="col">
                  Starter<small>5 stores</small>
                </th>
                <th scope="col">
                  Growth<small>25 stores</small>
                </th>
                <th scope="col">
                  Business<small>Custom</small>
                </th>
              </tr>
            </thead>
            {comparison.map(({ title, rows }) => (
              <tbody key={title}>
                <tr className="pricing-table-category">
                  <th colSpan={4} scope="rowgroup">
                    {title}
                  </th>
                </tr>
                {rows.map(([label, ...values]) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {values.map((value, index) => (
                      <td key={index}>
                        {value === "✓" ? (
                          <>
                            <span aria-hidden="true">✓</span>
                            <span className="sr-only">Included</span>
                          </>
                        ) : value === "—" ? (
                          <>
                            <span aria-hidden="true">—</span>
                            <span className="sr-only">Unavailable</span>
                          </>
                        ) : (
                          value
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>

      <section id="faq" className="marketing-section pricing-faq">
        <div className="marketing-reveal">
          <MarketingHeading centered eyebrow="Common inquiries" title="Frequently Asked Questions">
            Billing, printed QR codes, and store analytics.
          </MarketingHeading>
        </div>
        <div>
          {faqs.map(([question, answer]) => (
            <details key={question} name="pricing-faq">
              <summary>
                {question}
                <span aria-hidden="true" />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <MarketingCta
        eyebrow="Explore StoreScan"
        title="Ready to put your store’s QR scan data to work?"
        primary="Explore the demo"
        primaryHref="/#demo"
      >
        See the dashboard with example data, or schedule a walkthrough to discuss your stores.
      </MarketingCta>
    </div>
  );
}
