import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/about",
    "About Factory Cover | Factory Cover",
    "Factory Cover is an independent automated lookup for vehicle recalls and service bulletins covering cars, RVs, and powersports, built from public NHTSA datasets.",
  );
}

export default function AboutPage() {
  return (
    <TrustPage
      kicker="About this lookup"
      title="About Factory Cover"
      lede="Factory Cover is an independent, automated vehicle recall and service bulletin lookup covering cars, RVs, and powersports vehicles."
    >
      <p>
        Owners pick a year, make, and model to see public filings that name that vehicle. Car pages
        focus on warranty extensions, special-coverage programs, and customer-satisfaction campaigns.
        RV and powersports pages list manufacturer service bulletins and safety recalls from the same
        public files.
      </p>
      <h2>Where the records come from</h2>
      <p>
        The lookup is built from official public NHTSA recall datasets and manufacturer
        communications datasets. A nightly refresh downloads the current NHTSA files, rebuilds the
        site data, and publishes the updated pages. Powersports pages can also show a CPSC off-road
        recall when the year, make, and model match cleanly with the NHTSA extract. The{" "}
        <Link href="/methodology">methodology page</Link> lists the files, filters, and refresh
        dates. Owner steps for VIN checks and refused repairs are on the{" "}
        <Link href="/guides">guides page</Link>.
      </p>
      <h2>Independent of NHTSA and manufacturers</h2>
      <p>
        Factory Cover is an independent resource with no affiliation to NHTSA, CPSC, or any vehicle
        manufacturer. A listing on this site points to a public filing. Dealers and NHTSA remain the
        sources for VIN-level eligibility, repair authorization, and official safety notices.
      </p>
      <h2>How the site stays free</h2>
      <p>
        The site stays free through display advertising served by Google AdSense and through
        affiliate links to parts retailers and warranty providers. A click on a partner link may earn
        Factory Cover a commission, and the visitor pays the same price either way. Hosting and the
        nightly data refresh are paid from that advertising and affiliate income.
      </p>
      <p>
        Questions about a listing, a data mismatch, or a partnership belong on the{" "}
        <Link href="/contact">contact page</Link>. Factory Cover cannot schedule recall repairs or
        file official safety complaints. Owners who need a VIN check or a safety report should use a
        franchised dealer or{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          NHTSA.gov
        </a>
        .
      </p>
    </TrustPage>
  );
}
