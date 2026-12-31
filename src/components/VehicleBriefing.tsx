import Link from "next/link";

export function VehicleBriefing({
  sentences,
  updated,
  recordCount,
  indexable,
}: {
  sentences: string[];
  updated: string;
  recordCount: number;
  indexable: boolean;
}) {
  return (
    <section className="panel briefing" aria-label="What the filings show">
      <h2>What the filings show</h2>
      <p className="meta-line">
        Data last refreshed {updated}. This page draws on {recordCount} distinct filing
        {recordCount === 1 ? "" : "s"} in the current extract.
        {indexable
          ? ""
          : " This year, make, and model has a short list of filings. Treat the list as a starting point and confirm everything by VIN."}
      </p>
      {sentences.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      <p>
        Official VIN checks belong at{" "}
        <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">
          nhtsa.gov/recalls
        </a>
        . Factory Cover is an independent compilation of public filings. See the{" "}
        <Link href="/methodology">methodology</Link> for sources and limits.
      </p>
    </section>
  );
}
