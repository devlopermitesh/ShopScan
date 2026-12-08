import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownToLine,
  BatteryFull,
  ChartNoAxesCombined,
  ChevronRight,
  Link2,
  ShieldCheck,
  ShoppingBag,
  Signal,
  Store,
} from "lucide-react";
import { cleanEnvValue } from "@/lib/config/env";
import "./download.css";

export const metadata: Metadata = {
  title: "Download the Android app — StoreScan",
  description: "Get StoreScan for Android and review store performance and QR codes on the go.",
};

const defaultApkUrl =
  "https://drive.google.com/uc?export=download&id=19QtD1E2UGIdygadpsGWjqcwzW-VwbGq2";

const benefits = [
  {
    icon: ChartNoAxesCombined,
    title: "Scan activity on the go",
    description: "Check which locations and channels bring in the most QR scans from your phone.",
  },
  {
    icon: Link2,
    title: "QR codes at your fingertips",
    description: "Find, preview and share the QR codes and links your stores already use.",
  },
  {
    icon: Store,
    title: "Easy store comparisons",
    description:
      "Compare two branches side by side and see how their scan activity changes over time.",
  },
];

const installSteps = [
  [
    "Download the StoreScan APK",
    "Use the Download APK button and follow any Google Drive prompts to save the installer.",
  ],
  [
    "Open the downloaded file",
    "If Android asks, allow installation from the app you used to open the file. Turn that permission off again after installing StoreScan.",
  ],
  [
    "Sign in to StoreScan",
    "Use your existing StoreScan account to access your workspace, stores and QR codes.",
  ],
];

const previewStores = [
  ["Ghansoli Outlet", "Entrance standee QR"],
  ["Powai Galleria", "Checkout counter QR"],
  ["Thane", "Window display QR"],
];

function getReleaseUrl(value: string | undefined) {
  const url = URL.parse(cleanEnvValue(value) ?? "");
  if (url?.protocol === "https:" && !url.username && !url.password) return url.href;
}

function PhonePreview() {
  return (
    <figure
      className="download-phone-stage"
      role="img"
      aria-label="StoreScan Android app preview showing a scan summary and three stores"
    >
      <div className="download-phone" aria-hidden="true">
        <div className="download-screen">
          <div className="download-screen-header">
            <div className="download-status-bar">
              <span>9:41</span>
              <span className="download-camera" />
              <span className="flex items-center gap-1">
                <Signal size={13} />
                <BatteryFull size={14} />
              </span>
            </div>
            <div className="download-app-bar">
              <span className="flex items-center gap-2 font-semibold">
                <Image
                  src="/assets/logo.png"
                  alt=""
                  width={26}
                  height={27}
                  className="rounded-md"
                />
                StoreScan
              </span>
              <span className="download-preview-badge">Preview</span>
            </div>
          </div>
          <div className="download-screen-body">
            <div className="download-scan-summary">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold">Today’s scan summary</p>
                <ChartNoAxesCombined size={16} className="download-phone-chart" />
              </div>
              <p className="download-phone-muted">Scan activity across all stores</p>
              <div className="download-scan-total">
                <span>3 active stores</span>
                <span>248 scans today</span>
              </div>
            </div>
            <ul className="download-store-list">
              {previewStores.map(([name, detail]) => (
                <li key={name}>
                  <span className="download-store-dot" />
                  <div className="flex-1">
                    <p className="font-medium">{name}</p>
                    <p className="download-phone-muted">{detail}</p>
                  </div>
                  <ChevronRight size={15} className="shrink-0" />
                </li>
              ))}
            </ul>
            <div className="download-preview-action">
              <ChartNoAxesCombined size={16} /> View store analytics
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default function DownloadPage() {
  const apkUrl = getReleaseUrl(process.env.STORESCAN_ANDROID_APK_URL) ?? defaultApkUrl;
  const playUrl = getReleaseUrl(process.env.STORESCAN_ANDROID_PLAY_URL);

  return (
    <div className="marketing-page">
      <section className="download-hero">
        <div className="download-wrap download-hero-grid">
          <div className="download-hero-copy">
            <p className="public-eyebrow">StoreScan mobile app · Android</p>
            <h1>Your stores’ QR activity, right in your pocket</h1>
            <p className="marketing-description download-lede">
              Check scan counts, compare branch performance and pull up your stores’ QR codes from
              your phone.
            </p>
            <div className="download-options">
              <div className="download-actions">
                <a className="download-button download-primary" href={apkUrl} download>
                  <ArrowDownToLine aria-hidden="true" size={18} /> Download APK
                </a>
                {playUrl ? (
                  <a className="download-button" href={playUrl}>
                    <ShoppingBag aria-hidden="true" size={18} /> Get it on Google Play
                  </a>
                ) : (
                  <button className="download-button" type="button" disabled>
                    <ShoppingBag aria-hidden="true" size={18} /> Google Play · Coming soon
                  </button>
                )}
              </div>
              <a className="download-install-link" href="#install-steps">
                How to install the APK
              </a>
            </div>
          </div>
          <PhonePreview />
        </div>
      </section>

      <div className="download-wrap download-content">
        <section aria-labelledby="app-benefits">
          <h2 id="app-benefits" className="download-section-title">
            Built for busy store floors
          </h2>
          <div className="download-cards">
            {benefits.map(({ icon: Icon, title, description }) => (
              <article key={title} className="download-card marketing-reveal">
                <span className="download-feature-icon">
                  <Icon aria-hidden="true" size={20} />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="install-steps" className="download-install" aria-labelledby="install-title">
          <h2 id="install-title">How to install the APK</h2>
          <p>Follow these steps on your Android device.</p>
          <ol className="download-cards">
            {installSteps.map(([title, description]) => (
              <li key={title} className="download-step">
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ol>
          <p className="download-install-note">
            <ShieldCheck aria-hidden="true" size={19} />
            Use the download link on this page to get the official StoreScan APK.
          </p>
        </section>
      </div>

      <section className="download-cta" aria-labelledby="download-cta">
        <div className="download-wrap download-cta-inner">
          <h2 className="download-section-title" id="download-cta">
            Ready to track your stores on the go?
          </h2>
          <div className="download-actions">
            <a className="download-button download-cta-button" href={apkUrl} download>
              <ArrowDownToLine aria-hidden="true" size={18} /> Download APK
            </a>
            <Link className="download-button download-cta-secondary" href="/sign-up">
              Get started
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
