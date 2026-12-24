import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { contactEmail } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/privacy",
    "Privacy Policy | Factory Cover",
    "Plain-English privacy policy for Factory Cover, covering Google AdSense cookies, affiliate links, hosting logs, and how to contact the site.",
  );
}

export default function PrivacyPage() {
  const email = contactEmail();

  return (
    <TrustPage
      kicker="Privacy"
      title="Privacy Policy"
      lede="This Privacy Policy explains how Factory Cover handles information when you use getfactorycover.com."
    >
      <p>
        The site is a public lookup. It has no user accounts, and it does not ask visitors to create
        a login or submit a personal profile. Factory Cover does not sell personal data. The operator
        does not maintain a customer list of site visitors, and the lookup pages do not collect
        names, VINs, or payment details from readers. This page was last updated on December 24,
        2026.
      </p>
      <h2>Hosting and request logs</h2>
      <p>
        The site is hosted on Vercel, with DNS and related edge services from Cloudflare. Those
        providers may keep standard server logs such as IP address, browser type, requested URL, and
        time of the request. Those logs are used to deliver the site, diagnose errors, and protect
        the service from abuse. Factory Cover does not use those logs to build advertising profiles
        of named individuals.
      </p>
      <h2>Google AdSense and advertising cookies</h2>
      <p>
        Factory Cover uses Google AdSense to show display ads. Third-party vendors, including Google,
        use cookies to serve ads based on prior visits to this site or other sites. Google's use of
        advertising cookies enables it and its partners to serve ads to visitors based on their
        visits to Factory Cover and other sites on the internet.
      </p>
      <p>
        Visitors may opt out of personalized advertising by visiting Google Ads Settings at{" "}
        <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">
          https://adssettings.google.com
        </a>
        . Visitors can also opt out of some third-party vendors' use of cookies for personalized
        advertising by visiting{" "}
        <a href="https://www.aboutads.info/choices/" target="_blank" rel="noreferrer">
          https://www.aboutads.info/choices/
        </a>
        . Browser settings can block or delete cookies, though some site features may work
        differently after cookies are blocked.
      </p>
      <h2>Affiliate disclosure</h2>
      <p>
        FTC affiliate disclosure: some pages include partner links to parts retailers or warranty
        providers. Clicking those links may earn Factory Cover a commission at no extra cost to the
        visitor. Partner sites have their own privacy policies, and Factory Cover does not control
        the cookies or data practices on those sites.
      </p>
      <h2>Children</h2>
      <p>
        Factory Cover is written for adult vehicle owners and shoppers. The site does not knowingly
        collect personal information from children under 13. If you believe a child sent personal
        information through the contact address, write to that address and the message can be
        deleted.
      </p>
      <h2>Contact</h2>
      <p>
        Privacy questions can go to <a href={`mailto:${email}`}>{email}</a>, which is also listed on
        the <Link href="/contact">contact page</Link>. Use that same address to ask about a log
        entry, a cookie concern, or a request to delete a message you sent.
      </p>
    </TrustPage>
  );
}
