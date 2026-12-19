import type { Metadata } from "next";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { isClerkConfigured } from "@/lib/config/env";
import "./globals.css";
import "./marketing.css";

export const metadata: Metadata = {
  title: "StoreScan",
  description:
    "Multi-store QR codes and scan analytics for Indian retailers. In-development build, not a launched service.",
};

const themeScript = `(()=>{try{const value=localStorage.getItem('storescan-theme');if(value==='dark'||value==='light'){document.documentElement.dataset.theme=value;}}catch{}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const authEnabled = isClerkConfigured();

  const content = (
    <>
      <SiteHeader authEnabled={authEnabled} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
      {!authEnabled && (
        <div className="demo-banner" role="status">
          DEMO build — authentication, database and billing are not configured. No customer data is
          shown.
        </div>
      )}
      <SiteFooter />
    </>
  );

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col antialiased">
        {authEnabled ? <ClerkProvider>{content}</ClerkProvider> : content}
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1481955480793371');fbq('track','PageView');`}
        </Script>
        <noscript>
          {/* Meta Pixel fallback for browsers with JavaScript disabled. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1481955480793371&ev=PageView&noscript=1"
            alt=""
          />
        </noscript>
      </body>
    </html>
  );
}
