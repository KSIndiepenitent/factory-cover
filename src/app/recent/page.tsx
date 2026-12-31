import Link from "next/link";
import { categoryLabel, formatLongDate, getRecent } from "@/lib/data";
import { carIsLinked, verticalIsLinked } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";
import { recentVerticalBulletins, verticalBase } from "@/lib/vertical";

export async function generateMetadata() {
  return pageMetadata(
    "/recent",
    "Recently Added Factory Filings for Cars, RVs, and Powersports | Factory Cover",
    "Newest warranty extensions, RV bulletins, and powersports bulletins in the public NHTSA manufacturer communications file.",
  );
}

export default function RecentPage() {
  const cars = getRecent().slice(0, 25);
  const rv = recentVerticalBulletins("rv", 15);
  const ps = recentVerticalBulletins("powersports", 15);

  return (
    <section className="section">
      <div className="wrap">
        <p className="kicker">Newest filings</p>
        <h1 style={{ maxWidth: "none" }}>Recently added factory filings</h1>
        <p className="lede">
          Sorted by the date NHTSA added the communication. Links open vehicle pages that have enough records to summarize.
          A new recall feed is also available at <Link href="/recalls.xml">/recalls.xml</Link>.
        </p>

        <h2>Cars and trucks</h2>
        <div className="list">
          {cars.map((item) => (
            <article key={item.id} className="bulletin">
              <header>
                <strong>{item.title}</strong>
                <span className="pill">{categoryLabel(item.category)}</span>
              </header>
              <p className="meta-line">
                Added {formatLongDate(item.dateAdded)} · NHTSA ID {item.id} · {item.type}
              </p>
              <p className="meta-line">
                {item.vehicles.map((v, i) => (
                  <span key={`${v.key}-${i}`}>
                    {i ? " · " : ""}
                    {carIsLinked(v.year, v.makeSlug, v.modelSlug) ? (
                      <Link href={`/vehicle/${v.year}/${v.makeSlug}/${v.modelSlug}`}>
                        {v.year} {v.make} {v.model} warranty and recall filings
                      </Link>
                    ) : (
                      <span>{v.year} {v.make} {v.model}</span>
                    )}
                  </span>
                ))}
                {item.vehicleCount > item.vehicles.length ? ` · +${item.vehicleCount - item.vehicles.length} more` : ""}
              </p>
              {item.pdfUrl ? (
                <a className="btn" href={item.pdfUrl} target="_blank" rel="noreferrer">Open Official Factory PDF</a>
              ) : null}
            </article>
          ))}
        </div>

        <h2>RVs</h2>
        <div className="list">
          {rv.map((item) => {
            const sample = item.sampleVehicle;
            const linked = sample && verticalIsLinked("rv", sample.year, sample.makeSlug, sample.modelSlug);
            return (
              <article key={item.id} className="bulletin">
                <header>
                  <strong>{item.title}</strong>
                  <span className="pill">{item.type || "Service bulletin"}</span>
                </header>
                <p className="meta-line">
                  Added {formatLongDate(item.dateAdded)} · NHTSA ID {item.id}
                </p>
                {sample && linked ? (
                  <Link href={`${verticalBase("rv")}/vehicle/${sample.year}/${sample.makeSlug}/${sample.modelSlug}`}>
                    {sample.year} {sample.make} {sample.model} RV recalls and bulletins
                  </Link>
                ) : sample ? (
                  <p className="note">{sample.year} {sample.make} {sample.model}</p>
                ) : null}
              </article>
            );
          })}
        </div>

        <h2>Powersports</h2>
        <div className="list">
          {ps.map((item) => {
            const sample = item.sampleVehicle;
            const linked = sample && verticalIsLinked("powersports", sample.year, sample.makeSlug, sample.modelSlug);
            return (
              <article key={item.id} className="bulletin">
                <header>
                  <strong>{item.title}</strong>
                  <span className="pill">{item.type || "Service bulletin"}</span>
                </header>
                <p className="meta-line">
                  Added {formatLongDate(item.dateAdded)} · NHTSA ID {item.id}
                </p>
                {sample && linked ? (
                  <Link href={`${verticalBase("powersports")}/vehicle/${sample.year}/${sample.makeSlug}/${sample.modelSlug}`}>
                    {sample.year} {sample.make} {sample.model} powersports recalls and bulletins
                  </Link>
                ) : sample ? (
                  <p className="note">{sample.year} {sample.make} {sample.model}</p>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
