import Link from "next/link";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/404",
    "Page not in this lookup | Factory Cover",
    "That year, make, or model is outside this lookup, or the address was mistyped.",
  );
}

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap">
        <h1 style={{ maxWidth: "none" }}>That page is not in this lookup</h1>
        <p className="lede">The year, make, or model may be outside the car, RV, or powersports extract, or the address may be mistyped.</p>
        <p>
          <Link className="btn" href="/">Cars</Link>{" "}
          <Link className="btn" href="/rv">RVs</Link>{" "}
          <Link className="btn" href="/powersports">Powersports</Link>
        </p>
      </div>
    </section>
  );
}
