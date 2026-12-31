import Link from "next/link";
import { HubJsonLd } from "@/components/HubJsonLd";
import { VerticalPicker } from "@/components/VerticalPicker";
import { formatLongDate } from "@/lib/data";
import { guidesForVertical } from "@/lib/guides";
import { LinkedVehicleList } from "@/components/LinkedVehicleList";
import { strongestVertical, strongestVerticalMakes, verticalIsLinked } from "@/lib/links";
import type { VerticalId } from "@/lib/types";
import {
  getVerticalMeta,
  recentVerticalBulletins,
  verticalBase,
} from "@/lib/vertical";

export function VerticalHub({
  vertical,
  kicker,
  title,
  lede,
}: {
  vertical: VerticalId;
  kicker: string;
  title: string;
  lede: string;
}) {
  const meta = getVerticalMeta(vertical);
  const makes = strongestVerticalMakes(vertical, 40);
  const strongPages = strongestVertical(vertical, 24);
  const recent = recentVerticalBulletins(vertical, 6);
  const base = verticalBase(vertical);
  const updated = formatLongDate(meta.generatedAt.slice(0, 10));
  const guides = guidesForVertical(vertical);

  const hubName =
    vertical === "rv"
      ? "RV Recalls and Service Bulletins Lookup | Factory Cover"
      : "Powersports Recalls and Service Bulletins Lookup | Factory Cover";
  const hubDescription =
    vertical === "rv"
      ? "Look up Forest River, Keystone, Jayco, Winnebago, Thor, Newmar, and other RV manufacturer service bulletins and NHTSA safety recalls by year, make, and model."
      : "Look up Harley-Davidson, Indian, Can-Am, Polaris, Yamaha, Honda, and other powersports service bulletins and recalls by year, make, and model.";

  return (
    <>
      <HubJsonLd
        path={base}
        name={hubName}
        description={hubDescription}
        crumbs={[
          { name: "Lookup", path: "/" },
          { name: vertical === "rv" ? "RVs" : "Powersports", path: base },
        ]}
      />
      <section className="hero">
        <div className="wrap">
          <p className="kicker">{kicker}</p>
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
          <VerticalPicker vertical={vertical} />
          <div className="stats">
            <span><strong>{meta.bulletinCount.toLocaleString()}</strong> service bulletins</span>
            <span><strong>{meta.recallCount.toLocaleString()}</strong> NHTSA recalls</span>
            {meta.cpscCount ? <span><strong>{meta.cpscCount.toLocaleString()}</strong> CPSC recalls</span> : null}
            <span><strong>{meta.vehicleCount.toLocaleString()}</strong> year/make/model pages</span>
            <span><strong>{meta.makeCount}</strong> makes</span>
            <span>Updated {updated}</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Owner guides</h2>
          <p className="sub">
            Confirm the VIN after you find a listing. Extract refreshed {updated}.{" "}
            <Link href="/methodology">Methodology and data sources</Link>.
          </p>
          <div className="cards cards-3">
            {guides.map((guide) => (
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
        heading={vertical === "rv" ? "RV pages with the most filings" : "Powersports pages with the most filings"}
        intro="These year, make, and model pages have the largest set of bulletins and recalls in the current extract."
        items={strongPages}
      />

      <section className="section">
        <div className="wrap">
          <h2>Browse by make</h2>
          <p className="sub">Open a make to see models and the years that have enough bulletins or recalls to summarize.</p>
          <div className="make-grid">
            {makes.map((make) => (
              <Link key={make.makeSlug} href={`${base}/make/${make.makeSlug}`}>
                <strong>{make.make} recalls and bulletins</strong>
                <small>{make.pages} summarized model years</small>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <h2>Recently added service bulletins</h2>
          <p className="sub">Newest manufacturer communications in the current NHTSA extract.</p>
          <div className="list">
            {recent.map((item) => (
              <article key={item.id} className="bulletin">
                <header>
                  <strong>{item.title}</strong>
                  <span className="pill">{item.type || "Service bulletin"}</span>
                </header>
                <p className="meta-line">
                  Added {formatLongDate(item.dateAdded)} · NHTSA ID {item.id}
                  {item.vehicleCount ? ` · ${item.vehicleCount} year/make/model matches` : ""}
                </p>
                <div className="actions">
                  {item.sampleVehicle && verticalIsLinked(vertical, item.sampleVehicle.year, item.sampleVehicle.makeSlug, item.sampleVehicle.modelSlug) ? (
                    <Link href={`${base}/vehicle/${item.sampleVehicle.year}/${item.sampleVehicle.makeSlug}/${item.sampleVehicle.modelSlug}`}>
                      {item.sampleVehicle.year} {item.sampleVehicle.make} {item.sampleVehicle.model} recalls and bulletins
                    </Link>
                  ) : null}
                  {item.pdfUrl ? (
                    <a className="btn" href={item.pdfUrl} target="_blank" rel="noreferrer">
                      Open Official Factory PDF
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
