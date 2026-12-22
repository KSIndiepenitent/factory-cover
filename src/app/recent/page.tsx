import Link from "next/link";
import { categoryLabel, formatLongDate, getRecent } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/recent",
    "Recently Added Factory Warranty Extensions | Factory Cover",
    "Newest warranty extensions, special coverage programs, and customer satisfaction campaigns in the public NHTSA manufacturer communications file.",
  );
}

export default function RecentPage() {
  const recent = getRecent();
  return (
    <section className="section">
      <div className="wrap">
        <p className="kicker">Newest filings</p>
        <h1 style={{ maxWidth: "none" }}>Recently added factory extensions</h1>
        <p className="lede">Sorted by the date NHTSA added the communication to the public file.</p>
        <div className="list">
          {recent.map((item) => (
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
                    <Link href={`/vehicle/${v.year}/${v.makeSlug}/${v.modelSlug}`}>
                      {v.year} {v.make} {v.model}
                    </Link>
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
      </div>
    </section>
  );
}
