import Link from "next/link";
import { TrustPage } from "@/components/TrustPage";
import { formatLongDate, getMeta } from "@/lib/data";
import { GUIDES } from "@/lib/guides";
import { pageMetadata } from "@/lib/seo";
import { getVerticalMeta } from "@/lib/vertical";

export async function generateMetadata() {
  return pageMetadata(
    "/guides",
    "Owner Guides for Recalls, TSBs, and Warranty Filings | Factory Cover",
    "Plain owner guides for checking a VIN recall, reading a technical service bulletin, handling a refused recall repair, and looking up RV or powersports campaigns.",
  );
}

export default function GuidesPage() {
  const cars = formatLongDate(getMeta().generatedAt.slice(0, 10));
  const rv = formatLongDate(getVerticalMeta("rv").generatedAt.slice(0, 10));
  return (
    <TrustPage
      kicker="Owner guides"
      title="Recall and bulletin guides"
      lede="These notes explain how to use a year, make, and model listing without treating it as proof that a specific VIN is covered."
    >
      <p>
        Factory Cover compiles public NHTSA filings. The vehicle pages show what the manufacturer
        reported for that year, make, and model. The guides below cover the steps that still have to
        happen after you find a listing: a VIN check, a dealer confirmation, and a written record of
        the repair.
      </p>
      <p className="note">
        Car extract refreshed {cars}. RV extract refreshed {rv}. Confirm open recalls at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>{" "}
        with the VIN.
      </p>
      <div className="cards" style={{ marginTop: 18 }}>
        {GUIDES.map((guide) => (
          <Link key={guide.href} href={guide.href} className="card">
            <span className="tag">Guide</span>
            <strong>{guide.title}</strong>
            <span>{guide.blurb}</span>
          </Link>
        ))}
      </div>
      <p style={{ marginTop: 22 }}>
        For the files, filters, and refresh schedule behind the lookup, read the{" "}
        <Link href="/methodology">methodology and data sources</Link> page.
      </p>
    </TrustPage>
  );
}
