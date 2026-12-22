import Link from "next/link";
import { makesDirectory } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/makes",
    "Browse Car Makes for Factory Warranty Extensions | Factory Cover",
    "Browse 50 passenger-car and light-truck makes and open each model's NHTSA warranty extension and special coverage filings.",
  );
}

export default function MakesPage() {
  const makes = makesDirectory();
  return (
    <section className="section">
      <div className="wrap">
        <p className="kicker">Make directory</p>
        <h1 style={{ maxWidth: "none" }}>Browse warranty filings by make</h1>
        <p className="lede">Every mainstream passenger-car and light-truck make in the current extract, for model years 2000 to 2027.</p>
        <div className="make-grid">
          {makes.map((m) => (
            <Link key={m.makeSlug} href={`/makes/${m.makeSlug}`}>
              <strong>{m.make}</strong>
              <small>{m.models} models · {m.programs} program links</small>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
