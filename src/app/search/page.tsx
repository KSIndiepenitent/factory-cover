import Link from "next/link";
import { getPrograms } from "@/lib/data";
import { categoryLabel, formatLongDate } from "@/lib/data";
import { carIsLinked } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/search",
    "Search Factory Warranty Extensions | Factory Cover",
    "Search NHTSA warranty extensions and special coverage programs by model, part, campaign number, or NHTSA document ID.",
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim().toLowerCase();
  const programs = query
    ? getPrograms()
        .filter((p) => {
          const hay = `${p.title} ${p.summary} ${p.tsb} ${p.id} ${p.components.join(" ")} ${p.vehicles
            .map((v) => `${v.year} ${v.make} ${v.model}`)
            .join(" ")}`.toLowerCase();
          return query.split(/\s+/).every((term) => hay.includes(term));
        })
        .slice(0, 40)
    : [];

  return (
    <section className="section">
      <div className="wrap">
        <p className="kicker">Program search</p>
        <h1 style={{ maxWidth: "none" }}>Search factory programs by model or part</h1>
        <form className="search-row" action="/search" method="get">
          <input type="search" name="q" defaultValue={q} placeholder="Model, part, or campaign" aria-label="Search" />
          <button type="submit">Search</button>
        </form>
        {query ? (
          <p className="note">{programs.length} result{programs.length === 1 ? "" : "s"} for “{q}”.</p>
        ) : (
          <p className="note">Try “Civic condenser”, “Sonata engine”, or a NHTSA ID.</p>
        )}
        <div className="list" style={{ marginTop: 16 }}>
          {programs.map((program) => {
            const v = program.vehicles.find((vehicle) => carIsLinked(vehicle.year, vehicle.makeSlug, vehicle.modelSlug));
            return (
              <article key={program.id} className="bulletin">
                <header>
                  <strong>{program.title}</strong>
                  <span className="pill">{categoryLabel(program.category)}</span>
                </header>
                <p className="meta-line">
                  Added {formatLongDate(program.dateAdded)} · NHTSA ID {program.id}
                </p>
                {v ? (
                  <Link href={`/vehicle/${v.year}/${v.makeSlug}/${v.modelSlug}`}>
                    {v.year} {v.make} {v.model} warranty and recall filings
                  </Link>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
