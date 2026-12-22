import Link from "next/link";
import { VehiclePicker } from "@/components/VehiclePicker";
import { getFeatured, getMeta, getRecent } from "@/lib/data";
import { categoryLabel, formatLongDate } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/",
    "Factory Cover: Is the factory paying for this repair?",
    "Look up manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA, with links to the official factory PDFs.",
  );
}

export default function HomePage() {
  const meta = getMeta();
  const featured = getFeatured();
  const recent = getRecent().slice(0, 6);
  const updated = formatLongDate(meta.generatedAt.slice(0, 10));

  return (
    <>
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
            <span><strong>{meta.coveredVehicleCount.toLocaleString()}</strong> year/make/model pages with a match</span>
            <span><strong>{meta.makeCount}</strong> makes</span>
            <span>Updated {updated}</span>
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
              const v = item.vehicles[0];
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
                  <Link href={href}>Open vehicle page</Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
