import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import type { VerticalId } from "@/lib/types";
import { getVerticalVehicles, modelsForVerticalMake, verticalBase } from "@/lib/vertical";

export function VerticalMakeView({ vertical, make }: { vertical: VerticalId; make: string }) {
  const models = modelsForVerticalMake(vertical, make);
  const name = getVerticalVehicles(vertical).find((vehicle) => vehicle.makeSlug === make)?.make;
  if (!name || models.length === 0) notFound();
  const base = verticalBase(vertical);

  return (
    <section className="section">
      <div className="wrap">
        <p className="crumb">
          <Link href={base}>{vertical === "rv" ? "RVs" : "Powersports"}</Link> / {name}
        </p>
        <h1 style={{ maxWidth: "none" }}>{name}</h1>
        <p className="lede">
          Choose a model, then a year. Counts show bulletins and recalls across all years of that model.
        </p>
        <div className="list">
          {models.map((row) => (
            <article key={row.modelSlug} className="bulletin">
              <header>
                <strong>{row.model}</strong>
                <span className="pill">{row.bulletins} bulletins · {row.recalls} recalls</span>
              </header>
              <p className="meta-line">
                {row.years.map((year, i) => (
                  <span key={year}>
                    {i ? " · " : ""}
                    <Link href={`${base}/vehicle/${year}/${make}/${row.modelSlug}`}>{year}</Link>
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
