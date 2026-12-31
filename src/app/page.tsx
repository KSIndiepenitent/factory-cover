import Link from "next/link";
import { HubJsonLd } from "@/components/HubJsonLd";
import { VehiclePicker } from "@/components/VehiclePicker";
import { getFeatured, getMeta, getRecent } from "@/lib/data";
import { categoryLabel, formatLongDate } from "@/lib/data";
import { GUIDES } from "@/lib/guides";
import { carIsLinked, strongestCarMakes, strongestCars } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";
import { LinkedVehicleList } from "@/components/LinkedVehicleList";

export async function generateMetadata() {
  return pageMetadata(
    "/",
    "Factory Cover: Is the factory paying for this repair?",
    "Look up manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA, with links to the official factory PDFs. RV and powersports recall lookups are also available.",
  );
}

export default function HomePage() {
  const meta = getMeta();
  const featured = getFeatured().filter((item) => carIsLinked(item.year, item.makeSlug, item.modelSlug));
  const recent = getRecent().slice(0, 6);
  const strongCars = strongestCars(24);
  const strongMakes = strongestCarMakes(12);
  const updated = formatLongDate(meta.generatedAt.slice(0, 10));

  return (
    <>
      <HubJsonLd
        path="/"
        name="Factory Cover: Is the factory paying for this repair?"
        description="Look up manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA, with links to the official factory PDFs. RV and powersports recall lookups are also available."
        crumbs={[{ name: "Lookup", path: "/" }]}
        includeWebSite
      />
      <section className="hero">
        <div className="wrap">
          <p className="kicker">Public NHTSA filings</p>
          <h1>Is the factory paying for this repair?</h1>
          <p className="lede">
            Pick a year, make, and model to see warranty extensions, special-coverage programs,
            and customer-satisfaction campaigns the manufacturer filed with NHTSA. Each result
            links to the official factory PDF when NHTSA has posted one.
          </p>
          <VehiclePicker />
          <div className="stats">
            <span><strong>{meta.programCount.toLocaleString()}</strong> programs</span>
            {meta.recallCount ? <span><strong>{meta.recallCount.toLocaleString()}</strong> matched safety recalls</span> : null}
            <span><strong>{meta.coveredVehicleCount.toLocaleString()}</strong> year/make/model pages with a match</span>
            <span><strong>{meta.makeCount}</strong> makes</span>
            <span>Updated {updated}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Look up cars, RVs, or powersports</h2>
          <p className="sub">Each hub uses the same Factory Cover layout and the current NHTSA extract.</p>
          <div className="cards cards-3">
            <Link href="/" className="card">
              <span className="tag">Cars</span>
              <strong>Warranty extensions and special coverage</strong>
              <span>See factory programs that may pay for a car or truck repair.</span>
            </Link>
            <Link href="/rv" className="card">
              <span className="tag">RVs</span>
              <strong>RV recalls and service bulletins</strong>
              <span>Forest River, Jayco, Winnebago, Thor, Newmar, and other RV makers.</span>
            </Link>
            <Link href="/powersports" className="card">
              <span className="tag">Powersports</span>
              <strong>Motorcycle, ATV, and UTV recalls</strong>
              <span>Harley-Davidson, Indian, Can-Am, Polaris, Honda powersports, and more.</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Owner guides</h2>
          <p className="sub">
            These notes cover VIN checks, bulletins, and what to do when a shop will not complete a recall.{" "}
            <Link href="/methodology">How the data is built</Link>.
          </p>
          <div className="cards">
            {GUIDES.slice(0, 4).map((guide) => (
              <Link key={guide.href} href={guide.href} className="card">
                <span className="tag">Guide</span>
                <strong>{guide.title}</strong>
                <span>{guide.blurb}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <LinkedVehicleList
        heading="Car pages with the most filings"
        intro="These year, make, and model pages have the largest set of factory programs and matched safety recalls in the current extract."
        items={strongCars}
      />

      <section className="section">
        <div className="wrap">
          <h2>Makes with the most summarized pages</h2>
          <p className="sub">Open a make to jump to models and the years that have enough filings to summarize.</p>
          <div className="make-grid">
            {strongMakes.map((make) => (
              <Link key={make.makeSlug} href={`/makes/${make.makeSlug}`}>
                <strong>{make.make} warranty and recall pages</strong>
                <small>{make.pages} summarized model years</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Programs owners ask about</h2>
          <p className="sub">These cards open a real vehicle page from the current NHTSA extract.</p>
          <div className="cards">
            {featured.map((item) => (
              <Link key={item.id} href={item.href} className="card">
                <span className="tag">{item.label}</span>
                <strong>{item.year} {item.make} {item.model}</strong>
                <span>{item.title}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Recently added factory extensions</h2>
          <p className="sub">Newest matching communications in the NHTSA file. <Link href="/recent">See the full feed</Link>.</p>
          <div className="list">
            {recent.map((item) => {
              const v = item.vehicles.find((vehicle) => carIsLinked(vehicle.year, vehicle.makeSlug, vehicle.modelSlug));
              const href = v ? `/vehicle/${v.year}/${v.makeSlug}/${v.modelSlug}` : "/recent";
              return (
                <article key={item.id} className="bulletin">
                  <header>
                    <strong>{item.title}</strong>
                    <span className="pill">{categoryLabel(item.category)}</span>
                  </header>
                  <p className="meta-line">
                    Added {formatLongDate(item.dateAdded)} · {item.type} · NHTSA ID {item.id}
                    {v ? ` · ${v.year} ${v.make} ${v.model}` : ""}
                    {item.vehicleCount > 1 ? ` and ${item.vehicleCount - 1} more` : ""}
                  </p>
                  <Link href={href}>{v ? `${v.year} ${v.make} ${v.model} warranty and recall filings` : "See recently added filings"}</Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
