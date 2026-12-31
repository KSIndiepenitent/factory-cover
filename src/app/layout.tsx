import type { Metadata } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { adsenseClient } from "@/lib/ads";
import { verificationContent } from "@/lib/verification";

export const metadata: Metadata = {
  title: {
    default: "Factory Cover: Is the factory paying for this repair?",
    template: "%s | Factory Cover",
  },
  description:
    "Look up manufacturer warranty extensions, RV and powersports service bulletins, and safety recalls filed with NHTSA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const bingVerification = verificationContent(process.env.BING_SITE_VERIFICATION);
  const yandexVerification = verificationContent(process.env.YANDEX_VERIFICATION);

  return (
    <html lang="en">
      <head>
        <meta
          name="impact-site-verification"
          content="2c3e46ca-84ee-4f48-87b2-64d0711f46dd"
          {...({ value: "2c3e46ca-84ee-4f48-87b2-64d0711f46dd" } as Record<string, string>)}
        />
        <meta name="p:domain_verify" content="cb3f31962019d1fdcec2cff9cb3194b3" />
        {bingVerification ? <meta name="msvalidate.01" content={bingVerification} /> : null}
        {yandexVerification ? <meta name="yandex-verification" content={yandexVerification} /> : null}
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
