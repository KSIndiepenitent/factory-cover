import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { contactEmail } from "@/lib/contact";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/terms",
    "Terms of Use and Disclaimer | Factory Cover",
    "Factory Cover terms of use and informational disclaimer. Recall and service bulletin records come from public NHTSA datasets and may lag VIN-specific updates.",
  );
}

export default function TermsPage() {
  const email = contactEmail();

  return (
    <TrustPage
      kicker="Terms"
      title="Terms of Use and Disclaimer"
      lede="Factory Cover is an informational lookup. Always verify open recalls by VIN with NHTSA.gov or an authorized dealer before making safety or repair decisions."
    >
      <p>
        Recall and service bulletin records on this site come from public NHTSA datasets and may lag
        the latest filings. Those datasets may also omit VIN-specific campaign updates that a dealer
        system can see. A listing on Factory Cover does not prove that a specific vehicle is covered,
        that a repair is free, or that a campaign is still open. This page was last updated on
        December 24, 2026.
      </p>
      <p>
        Mileage limits, production dates, and remedy status can change after a filing is posted.
        Confirm coverage, parts availability, and repair authorization with an authorized dealer
        before you pay for the work.
      </p>
      <h2>Third-party links</h2>
      <p>
        Pages on this site may link to NHTSA, CPSC, manufacturer documents, parts retailers, warranty
        providers, and other outside sites. Factory Cover does not control those sites and is not
        responsible for their content, availability, or practices. A partner link may earn Factory
        Cover a commission at no extra cost to the visitor, as described in the{" "}
        <Link href="/privacy">Privacy Policy</Link>.
      </p>
      <h2>No warranty</h2>
      <p>
        The lookup is provided as is, with no warranty of accuracy, completeness, timeliness, or
        fitness for a particular purpose. Public datasets can contain errors, delayed updates, or
        records that do not apply to every vehicle of a given year, make, and model. Use of the site
        is at your own risk.
      </p>
      <h2>Limitation of liability</h2>
      <p>
        To the fullest extent allowed by law, Factory Cover and its operator are not liable for any
        loss, damage, repair cost, injury, or other claim that arises from use of this site or from
        reliance on a listing, bulletin, recall record, or third-party link. That limit applies even
        if Factory Cover was told that such a loss was possible.
      </p>
      <p>
        Factory Cover cannot schedule recall repairs or file official safety complaints. Owners
        should use a franchised dealer or{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          https://www.nhtsa.gov/recalls
        </a>{" "}
        for official VIN checks and safety reports.
      </p>
      <p>
        These terms apply to use of getfactorycover.com. Continued use of the lookup means you accept
        these terms. Questions about these terms can go to{" "}
        <a href={`mailto:${email}`}>{email}</a> or the <Link href="/contact">contact page</Link>.
      </p>
    </TrustPage>
  );
}
