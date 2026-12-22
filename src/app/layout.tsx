import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { adsenseClient } from "@/lib/ads";

export const metadata: Metadata = {
  title: {
    default: "Factory Cover: Is the factory paying for this repair?",
    template: "%s | Factory Cover",
  },
  description:
    "Look up manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta
          name="impact-site-verification"
          content="f3f906b4-6e5c-4945-9d40-74fae0e5277d"
          {...({ value: "f3f906b4-6e5c-4945-9d40-74fae0e5277d" } as Record<string, string>)}
        />
        {adsenseClient() ? (
          <script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClient()}`}
            crossOrigin="anonymous"
          />
        ) : null}
      </head>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
