import type { Metadata } from "next";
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
      </body>
    </html>
  );
}
