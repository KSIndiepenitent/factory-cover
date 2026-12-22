import Link from "next/link";
import { notFound } from "next/navigation";
import { getVehicles, modelsForMake } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";
import { AdSlot } from "@/components/AdSlot";

type Params = { make: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = modelsForMake(make);
  const name = getVehicles().find((v) => v.makeSlug === make)?.make;
  if (!name) return { title: "Make not found" };
  return pageMetadata(
    `/makes/${make}`,
    `${name} Warranty Extensions & Special Coverage | Factory Cover`,
    `Browse ${models.length} ${name} models and the model years that have factory warranty extensions or special coverage filings in the NHTSA extract.`,
  );
}

export default async function MakePage({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = modelsForMake(make);
  const name = getVehicles().find((v) => v.makeSlug === make)?.make;
  if (!name || models.length === 0) notFound();

  return (
    <section className="section">
      <div className="wrap">
        <p className="crumb"><Link href="/makes">Makes</Link> / {name}</p>
        <h1 style={{ maxWidth: "none" }}>{name}</h1>
        <p className="lede">Choose a model, then a year. A program count is the number of matching filings across all years of that model.</p>
        <div className="list">
          {models.map((row) => (
            <article key={row.modelSlug} className="bulletin">
              <header>
                <strong>{row.model}</strong>
                <span className="pill">{row.programs} links</span>
              </header>
              <p className="meta-line">
                {row.years.map((year, i) => (
                  <span key={year}>
                    {i ? " · " : ""}
                    <Link href={`/vehicle/${year}/${make}/${row.modelSlug}`}>{year}</Link>
                  </span>
                ))}
              </p>
            </article>
          ))}
        </div>
        <AdSlot placement="incontent" />
      </div>
    </section>
  );
}
