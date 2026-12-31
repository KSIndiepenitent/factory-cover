import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { formatLongDate, getMeta } from "@/lib/data";
import { INDEX_MIN_RECORDS } from "@/lib/quality";
import { pageMetadata } from "@/lib/seo";
import { getVerticalMeta } from "@/lib/vertical";

export async function generateMetadata() {
  return pageMetadata(
    "/methodology",
    "Methodology and Data Sources | Factory Cover",
    "How Factory Cover builds car, RV, and powersports pages from public NHTSA manufacturer communications, NHTSA recalls, and selected CPSC recalls.",
  );
}

export default function MethodologyPage() {
  const cars = getMeta();
  const rv = getVerticalMeta("rv");
  const ps = getVerticalMeta("powersports");
  return (
    <TrustPage
      kicker="Data sources"
      title="Methodology and data sources"
      lede="Factory Cover is an independent compilation of public filings. This page explains which files are used, what is left out, and how often the extract is refreshed."
    >
      <p>
        Car extract refreshed {formatLongDate(cars.generatedAt.slice(0, 10))}. RV extract refreshed{" "}
        {formatLongDate(rv.generatedAt.slice(0, 10))}. Powersports extract refreshed{" "}
        {formatLongDate(ps.generatedAt.slice(0, 10))}. A nightly job downloads the current NHTSA
        files and rebuilds the lookup when the records change.
      </p>
      <h2>Where the records come from</h2>
      <p>
        Manufacturer communications come from NHTSA’s public TSBS flat files, currently covering
        received years 1995 through 2026 in the download set. Safety recalls come from NHTSA’s
        FLAT_RCL_POST_2010 recalls file. Official bulletin PDFs are resolved from NHTSA’s public
        safety-issue records when a file is posted. Powersports pages can also show a CPSC off-road
        recall from the public CPSC recall feed when the year, make, and model match cleanly.
      </p>
      <p>
        Source pages:{" "}
        <a href="https://www.nhtsa.gov/nhtsa-datasets-and-apis" target="_blank" rel="noreferrer">
          NHTSA datasets and APIs
        </a>
        ,{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          NHTSA recalls
        </a>
        , and{" "}
        <a href="https://www.cpsc.gov/Recalls" target="_blank" rel="noreferrer">
          CPSC recalls
        </a>
        .
      </p>
      <h2>What car pages include</h2>
      <p>
        Car pages cover mainstream passenger cars and light trucks for model years 2000 through
        2027. A manufacturer communication is kept when NHTSA types it as a warranty program or
        extension, or when the summary mentions a warranty extension, extended warranty coverage,
        special coverage, a warranty enhancement, or a customer-satisfaction campaign. Matching
        NHTSA safety recalls for the same year, make, and model are listed on the same page.
      </p>
      <p>
        The current car extract holds {cars.programCount.toLocaleString()} program filings
        {cars.recallCount ? ` and ${cars.recallCount.toLocaleString()} matched safety recalls` : ""}.
        Repeat NHTSA filings of the same document number are grouped on the vehicle page so one
        campaign is not shown as several unrelated programs.
      </p>
      <h2>What RV and powersports pages include</h2>
      <p>
        RV pages keep manufacturer service bulletins and NHTSA safety recalls for the covered RV
        makes. The current RV extract holds {rv.bulletinCount.toLocaleString()} bulletins and{" "}
        {rv.recallCount.toLocaleString()} recalls. Powersports pages keep bulletins and recalls for
        the covered motorcycle, ATV, and UTV makes, plus {ps.cpscCount.toLocaleString()} CPSC
        recalls in the current extract. Honda, BMW, and Suzuki cars stay in the car lookup.
        Powersports models from those brands stay in the powersports lookup.
      </p>
      <h2>Which pages are offered for indexing</h2>
      <p>
        Every year, make, and model in the extract still has a lookup page, because an owner may
        need a single filing. Pages with at least {INDEX_MIN_RECORDS} distinct filings are the ones
        listed in the sitemap. Pages with fewer records stay available from the picker. Make pages
        link only to the summarized years.
      </p>
      {cars.complaintCount ? (
        <p>
          Car pages also show {cars.complaintCount.toLocaleString()} matched NHTSA complaint records
          from the public complaints file. Those counts are stored during the nightly refresh.
        </p>
      ) : null}
      <h2>Limits</h2>
      <p>
        A year, make, and model match does not prove that a specific VIN is included. Production
        dates, mileage caps, and remedy status can change after a filing is posted. NHTSA’s VIN
        lookup shows unrepaired safety recalls. It does not replace a dealer check of warranty or
        special-coverage eligibility. Factory Cover is not affiliated with NHTSA, CPSC, or any
        manufacturer.
      </p>
      <p>
        Confirm open recalls at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>{" "}
        with the VIN. Owner steps are collected on the <Link href="/guides">guides page</Link>.
        Questions about a mismatch belong on the <Link href="/contact">contact page</Link>.
      </p>
    </TrustPage>
  );
}
