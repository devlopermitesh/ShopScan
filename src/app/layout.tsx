import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { SiteHeader } from "@/components/layout/site-header";
import { isClerkConfigured } from "@/lib/config/env";
import "./globals.css";

export const metadata: Metadata = {
  title: "StoreScan",
  description: "Multi-store QR analytics. Foundation build — not a launched service.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const authEnabled = isClerkConfigured();

  const content = (
    <>
      {!authEnabled && (
        <div className="demo-banner" role="status">
          DEMO build — authentication, database and billing are not configured. No customer data is
          shown.
        </div>
      )}
      <SiteHeader authEnabled={authEnabled} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
      <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
        StoreScan foundation build. Policies and pricing are not published yet.
      </footer>
    </>
  );

  return (
    <html lang="en">
      <body className="flex min-h-full flex-col antialiased">
        {authEnabled ? <ClerkProvider>{content}</ClerkProvider> : content}
      </body>
    </html>
  );
}
