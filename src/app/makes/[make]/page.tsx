import Link from "next/link";
import { notFound } from "next/navigation";
import { getVehicles } from "@/lib/data";
import { indexableModelsForMake } from "@/lib/links";
import { pageMetadata } from "@/lib/seo";
import { AdSlot } from "@/components/AdSlot";

type Params = { make: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = indexableModelsForMake(make);
  const name = getVehicles().find((v) => v.makeSlug === make)?.make;
  if (!name) return { title: "Make not found" };
  return pageMetadata(
    `/makes/${make}`,
    `${name} Warranty Extensions and Special Coverage | Factory Cover`,
    `Browse ${models.length} ${name} models with enough factory filings to summarize, then open a model year page.`,
  );
}

export default async function MakePage({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = indexableModelsForMake(make);
  const name = getVehicles().find((v) => v.makeSlug === make)?.make;
  if (!name || models.length === 0) notFound();
  const yearCount = models.reduce((sum, row) => sum + row.years.length, 0);

  return (
    <section className="section">
      <div className="wrap">
        <p className="crumb"><Link href="/makes">Makes</Link> / {name}</p>
        <h1 style={{ maxWidth: "none" }}>{name}</h1>
        <p className="lede">
          {models.length} models and {yearCount} model years have enough factory programs or safety recalls to summarize.
          Other years stay in the lookup picker. Jump to a model, then open a year.
        </p>
        <nav className="panel jump-list" aria-label={`${name} models`}>
          <h2>Models</h2>
          <p>
            {models.map((row, index) => (
              <span key={row.modelSlug}>
                {index ? " · " : ""}
                <a href={`#model-${row.modelSlug}`}>{row.model}</a>
              </span>
            ))}
          </p>
        </nav>
        <div className="list">
          {models.map((row) => (
            <article key={row.modelSlug} className="bulletin" id={`model-${row.modelSlug}`}>
              <header>
                <strong>{row.model}</strong>
                <span className="pill">{row.years.length} model years</span>
              </header>
              <p className="meta-line">
                {row.years.map((year, i) => (
                  <span key={year}>
                    {i ? " · " : ""}
                    <Link href={`/vehicle/${year}/${make}/${row.modelSlug}`}>
                      {year} {name} {row.model} filings
                    </Link>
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
