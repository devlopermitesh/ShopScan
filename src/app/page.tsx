import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { QrMark } from "@/components/layout/qr-mark";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { HomeLeaderboard } from "@/components/marketing/home-leaderboard";
import { formatDemoScans, getDemoOutlets } from "@/components/marketing/home-demo-data";
import "./home.css";

const metrics = [
  ["Total scans", "12,386", "↑+18.4%"],
  ["Active outlets", "24", "/ 24 reporting"],
  ["Top channel", "Instagram", "(42%)"],
  ["Redirection time", "312ms", "99.99% edge"],
];

const channels = [
  {
    name: "Instagram",
    color: "#e52b66",
    icon: "◎",
    code: "IG",
    title: "Instagram Follower Surge",
    description:
      "Give walk-in shoppers a quick route to your store’s Instagram profile, reels, and stories.",
    metric: "Scan-to-follow",
    value: "34.8%",
  },
  {
    name: "Facebook",
    color: "#1478ef",
    icon: "♧",
    code: "FB",
    title: "Hyperlocal Community",
    description:
      "Share local offers, store anniversary discounts, and neighborhood updates from a single printed link.",
    metric: "Engagement",
    value: "19.2%",
  },
  {
    name: "Google Reviews",
    color: "#ee9300",
    icon: "☆",
    code: "GMB",
    title: "Google Maps Authority",
    description:
      "Make it easy for shoppers to review the right location directly from the checkout counter.",
    metric: "Monthly ratings",
    value: "+3.4×",
  },
  {
    name: "Website / Catalog",
    color: "#0d9488",
    icon: "⊕",
    code: "WEB",
    title: "Direct Digital Catalog",
    description: "Route customers to your WhatsApp catalog, online storefront, or seasonal menu.",
    metric: "Catalog link clicks",
    value: "51.2%",
  },
];

const insights = [
  ["◷", "Peak Footfall Hours", "Compare scan activity across hours of the day"],
  ["▣", "Scanner Device Mix", "See how visits break down by device"],
  ["✓", "Bot Filtering", "Review estimated human scans alongside raw hits"],
];

const steps = [
  [
    "Add your stores",
    "Create a location and configure links for Instagram, Facebook, Google Reviews, and your website or catalog.",
    "Four default destinations",
    "▦",
  ],
  [
    "Place the standees",
    "Download the QR codes for your counter material. Update a destination later while keeping the same printed link.",
    "Downloadable QR codes",
    "▤",
  ],
  [
    "Watch the numbers roll in",
    "Compare scan hits by store, channel, and date in your organization’s dashboard.",
    "Store and channel analytics",
    "⌁",
  ],
];

function SectionHeading({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: string;
}) {
  return (
    <div className="mx-auto mb-8 max-w-3xl text-center">
      <p className="home-kicker">{kicker}</p>
      <h2 className="home-heading">{title}</h2>
      <p className="home-lede">{children}</p>
    </div>
  );
}

function ScanChart() {
  return (
    <div className="home-panel home-chart">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">Hourly Scan Telemetry</h3>
          <p className="text-xs text-muted">Illustrative scan activity across Mumbai MMR</p>
        </div>
        <span className="flex items-center gap-2 text-xs text-muted">
          <span className="home-dot bg-primary" />
          Today
        </span>
      </div>
      <svg
        className="mt-4 h-32 w-full sm:h-46"
        viewBox="0 0 530 184"
        preserveAspectRatio="none"
        role="img"
        aria-label="Example scan activity rises throughout the day, peaks around 7 PM, then declines."
      >
        <defs>
          <linearGradient id="home-scan-fill" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="var(--color-primary)" stopOpacity=".23" />
            <stop offset="1" stopColor="var(--color-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 44H530M0 88H530M0 132H530" stroke="var(--color-line)" strokeDasharray="4 4" />
        <path
          className="home-chart-fill"
          d="M0 154C45 144 77 130 107 114S176 87 211 93S278 88 318 55S386 15 424 22S492 38 530 50V184H0Z"
          fill="url(#home-scan-fill)"
        />
        <path
          className="home-chart-line"
          pathLength="1"
          d="M0 154C45 144 77 130 107 114S176 87 211 93S278 88 318 55S386 15 424 22S492 38 530 50"
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle
          className="home-chart-point"
          cx="318"
          cy="55"
          r="4"
          fill="var(--color-card)"
          stroke="var(--color-primary)"
          strokeWidth="3"
        />
        <circle
          className="home-chart-point"
          cx="424"
          cy="22"
          r="5"
          fill="var(--color-primary)"
          stroke="var(--color-card)"
          strokeWidth="2"
        />
      </svg>
      <div className="flex justify-between gap-1 border-t border-line pt-2 text-[0.6875rem] text-muted sm:text-xs">
        <span>10:00 AM</span>
        <span>1:00 PM</span>
        <span>4:00 PM</span>
        <span className="home-accent">7:00 PM</span>
        <span>10:00 PM</span>
      </div>
    </div>
  );
}

function DashboardPreview() {
  return (
    <Card id="demo" className="home-dashboard">
      <div className="home-dashboard-bar">
        <span className="flex items-center gap-2 text-xs text-muted">
          <span aria-hidden="true" className="mr-1 flex gap-2">
            <i className="home-dot bg-[#c84242]" />
            <i className="home-dot bg-[#c4c3c8]" />
            <i className="home-dot bg-[#53d773]" />
          </span>
          Network Dashboard · 24 Retail Outlets
        </span>
        <div className="flex flex-wrap gap-1">
          <Badge className="bg-positive/10 text-positive">Example network</Badge>
          <Badge className="home-chip">Today (IST)</Badge>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-4">
        {metrics.map(([label, value, detail], index) => (
          <div key={label} className={`home-panel min-w-0 p-3 sm:p-4`}>
            <p className="home-kicker">{label}</p>
            <div className="flex flex-wrap items-baseline gap-x-1">
              <span className="text-lg font-bold tracking-tight sm:text-2xl xl:text-[1.75rem]">
                {index === 2 && <span className="home-dot mr-1 align-middle bg-channel-ig" />}
                {value}
              </span>
              <span
                className={`text-xs ${index === 0 || index === 3 ? "text-positive" : "text-muted"}`}
              >
                {detail}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.42fr)_minmax(0,1fr)]">
        <ScanChart />
        <div className="rounded-xl border border-line p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold">Top Performing Outlets</h3>
            <span className={`text-xs home-accent`}>Ranked by volume</span>
          </div>
          <ol className="space-y-1">
            {getDemoOutlets("Today")
              .slice(0, 3)
              .map(({ name, channel, channelScans, scans, growth }, index) => (
                <li
                  key={name}
                  className={`flex items-center gap-2 rounded-lg p-2 ${index === 0 ? "home-surface" : ""}`}
                >
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full text-xs font-semibold ${index === 0 ? "bg-primary text-[#1a1c1c]" : "home-chip"}`}
                  >
                    {index + 1}
                  </span>
                  <span className="flex-1 text-sm font-medium">
                    {name}
                    <small className="mt-1 block text-xs font-normal text-muted">
                      {channel} ({channelScans})
                    </small>
                  </span>
                  <span className="text-right font-semibold tabular-nums">
                    {formatDemoScans(scans)}
                    <small className="mt-1 block text-xs text-positive">{growth}</small>
                  </span>
                </li>
              ))}
          </ol>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-line pt-2">
            <span className="text-xs text-muted">Showing 3 leading outlets</span>
            <Link href="#leaderboard" className={`text-sm font-medium hover:underline home-accent`}>
              Full table
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function HomePage() {
  return (
    <div className="marketing-page home-page">
      <section className="home-hero">
        <Badge className={`home-chip border border-line uppercase`}>
          <span className="home-dot bg-primary" />
          Built for multi-store Indian retail
        </Badge>
        <h1>
          Know which store brings <span>the crowd</span>
        </h1>
        <p className={`home-lede mx-auto max-w-[37rem]`}>
          Track QR scans across all your stores in one dashboard. See when shoppers scan, compare
          branch performance, and find your busiest digital channels.
        </p>
        <div className="home-actions">
          <Link href="/sign-up" className="home-primary">
            Get started
          </Link>
          <Link href="/download" className="home-secondary home-app-link">
            <Image src="/assets/logo.png" alt="" width={22} height={23} />
            Download mobile app
            <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </div>
        <ul className="home-perks">
          <li>
            <span aria-hidden="true">✓</span> No dedicated hardware
          </li>
          <li>
            <span aria-hidden="true">ϟ</span> Editable QR destinations
          </li>
          <li>
            <span aria-hidden="true">▦</span> One view across outlets
          </li>
        </ul>
      </section>
      <DashboardPreview />

      <section className="home-proof marketing-reveal" aria-label="Illustrative network metrics">
        <div className="home-wrap">
          {[
            ["24 Outlets", "Outlets in the example network"],
            ["12,386", "Example in-store scans"],
            ["99.99%", "Example redirection uptime"],
            ["<350ms", "Example edge routing latency"],
          ].map(([value, label]) => (
            <div key={label}>
              <strong>{value}</strong>
              <p>{label}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="home-wrap">
        <section className="home-channels marketing-reveal">
          <SectionHeading
            kicker="Countertop QR codes"
            title="One acrylic standee. 4 calibrated channels."
          >
            Turn printed links into trackable QR destinations for cashier desks, trial rooms, and
            dining tables.
          </SectionHeading>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:gap-6">
            {channels.map((channel) => (
              <Card key={channel.code} className="flex flex-col p-4 xl:p-6">
                <div className="mb-1 flex items-center justify-between">
                  <Badge className="home-chip">
                    <span className="home-dot" style={{ background: channel.color }} />
                    {channel.name}
                  </Badge>
                  <span aria-hidden="true" className="text-xl leading-none text-muted">
                    {channel.icon}
                  </span>
                </div>
                <div className="home-qr-stage">
                  <div
                    className="home-qr-tile"
                    style={{
                      borderColor: `color-mix(in srgb, ${channel.color} 42%, transparent)`,
                      color: channel.color,
                    }}
                  >
                    <QrMark className="size-8" />
                    <span>STORE MUMBAI / {channel.code}</span>
                  </div>
                </div>
                <h3 className="mt-4 font-semibold">{channel.title}</h3>
                <p className="mt-1 flex-1 text-sm leading-[1.6] text-muted">
                  {channel.description}
                </p>
                <div className="mt-4 flex flex-wrap justify-between gap-1 border-t border-line pt-2 text-xs text-muted">
                  <span>Example {channel.metric.toLowerCase()}</span>
                  <strong className="text-ink">{channel.value}</strong>
                </div>
              </Card>
            ))}
          </div>
        </section>

        <section className="home-analytics marketing-reveal" aria-label="Example branch analytics">
          <HomeLeaderboard />
          <div className="grid gap-4">
            <Card className="py-6">
              <CardContent>
                <span aria-hidden="true" className="home-insight-icon">
                  ⌁
                </span>
                <h2 className="mt-2 text-xl font-semibold tracking-tight">
                  See how each branch performs
                </h2>
                <p className="mt-1 text-sm leading-[1.6] text-muted">
                  Compare in-store digital interactions and spot outlets that may need a better
                  countertop placement.
                </p>
                <ul className="mt-4 space-y-1">
                  {insights.map(([icon, title, detail]) => (
                    <li key={title} className={`home-panel flex items-center gap-2 p-3`}>
                      <span aria-hidden="true" className="home-accent">
                        {icon}
                      </span>
                      <div>
                        <p className="text-xs font-semibold">{title}</p>
                        <p className="mt-1 text-xs text-muted">{detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
            <Card className={`home-surface flex items-center gap-4 p-4`}>
              <span aria-hidden="true" className="home-insight-icon">
                ✓
              </span>
              <p className="text-sm leading-relaxed text-muted">
                Use scan patterns to compare counter placements before and after moving a standee.
              </p>
            </Card>
          </div>
        </section>

        <section className="home-steps marketing-reveal">
          <SectionHeading kicker="Effortless onboarding" title="How StoreScan Works in 3 Steps">
            Set up a store, place a QR code, and start tracking scans.
          </SectionHeading>
          <ol className="grid gap-6 md:grid-cols-3">
            {steps.map(([title, detail, note, icon], index) => (
              <li key={title}>
                <Card className="flex h-full flex-col p-6">
                  <div className="flex items-start justify-between">
                    <span aria-hidden="true" className="home-step-number">
                      0{index + 1}
                    </span>
                    <span aria-hidden="true" className="home-step-icon">
                      {icon}
                    </span>
                  </div>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1 flex-1 text-sm leading-[1.65] text-muted">{detail}</p>
                  <p className="mt-6 border-t border-line pt-2 text-xs text-muted">
                    <span className="mr-2 text-positive" aria-hidden="true">
                      ✓
                    </span>
                    {note}
                  </p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <Card className="home-standees marketing-reveal">
          <div>
            <p className={`home-kicker home-accent`}>Countertop aesthetics</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              Designed to fit seamlessly into upscale retail spaces
            </h2>
            <p className="mt-2 text-sm leading-[1.65] text-muted">
              From boutique apparel counters to cafés and bakeries, a compact standee keeps your QR
              codes visible where customers already spend time.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {[
                "Minimal matte black",
                "Clear acrylic",
                "Polished birch wood",
                "A6 & tabletop mini",
              ].map((material) => (
                <li key={material}>
                  <Badge className="home-chip">{material}</Badge>
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Image
              src="/assets/storescanboard1.png"
              width={284}
              height={190}
              alt="QR standee beside the card readers on a boutique checkout counter"
              className="home-photo"
            />
            <Image
              src="/assets/storescanboard2.png"
              width={284}
              height={190}
              alt="Black QR standee on a café table"
              className="home-photo"
            />
          </div>
        </Card>

        <section className="home-cta marketing-reveal">
          <Badge className="bg-primary/15 uppercase">
            <span aria-hidden="true" className="home-accent">
              ▦
            </span>{" "}
            Multi-branch deployment
          </Badge>
          <h2 className="home-heading">Ready to see which store brings the crowd?</h2>
          <p className={`home-lede mx-auto max-w-xl`}>
            Bring your stores, QR links, and scan activity together in one dashboard.
          </p>
          <div className="home-actions">
            <Link href="/sign-up" className="home-primary">
              Get started
            </Link>
            <Link href="/contact" className="home-secondary">
              Request a demo
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
