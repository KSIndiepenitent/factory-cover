import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import type { VerticalId } from "@/lib/types";
import { indexableModelsForVerticalMake } from "@/lib/links";
import { getVerticalVehicles, verticalBase } from "@/lib/vertical";

export function VerticalMakeView({ vertical, make }: { vertical: VerticalId; make: string }) {
  const models = indexableModelsForVerticalMake(vertical, make);
  const name = getVerticalVehicles(vertical).find((vehicle) => vehicle.makeSlug === make)?.make;
  if (!name || models.length === 0) notFound();
  const base = verticalBase(vertical);
  const yearCount = models.reduce((sum, row) => sum + row.years.length, 0);

  return (
    <section className="section">
      <div className="wrap">
        <p className="crumb">
          <Link href={base}>{vertical === "rv" ? "RVs" : "Powersports"}</Link> / {name}
        </p>
        <h1 style={{ maxWidth: "none" }}>{name}</h1>
        <p className="lede">
          {models.length} models and {yearCount} model years have enough bulletins or recalls to summarize.
          Jump to a model, then open a year.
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
                <span className="pill">{row.bulletins} bulletins · {row.recalls} recalls</span>
              </header>
              <p className="meta-line">
                {row.years.map((year, i) => (
                  <span key={year}>
                    {i ? " · " : ""}
                    <Link href={`${base}/vehicle/${year}/${make}/${row.modelSlug}`}>
                      {year} {name} {row.model} recalls and bulletins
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
