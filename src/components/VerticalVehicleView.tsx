import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { GuideLinks } from "@/components/GuideLinks";
import { VehicleBriefing } from "@/components/VehicleBriefing";
import { VerticalPartnerCards } from "@/components/VerticalPartnerCards";
import { formatLongDate } from "@/lib/data";
import { verticalBriefingSentences } from "@/lib/briefing";
import { verticalIndexable, verticalRecordCount } from "@/lib/quality";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import type { VerticalId } from "@/lib/types";
import {
  bulletinsForVehicle,
  cpscForVehicle,
  getVerticalMeta,
  getVerticalVehicle,
  latestVerticalDate,
  recallsForVehicle,
  verticalBase,
} from "@/lib/vertical";
import { nearbyIndexableVerticalYears } from "@/lib/links";

export async function VerticalVehicleView({
  vertical,
  year,
  make,
  model,
}: {
  vertical: VerticalId;
  year: string;
  make: string;
  model: string;
}) {
  const vehicle = getVerticalVehicle(vertical, year, make, model);
  if (!vehicle) notFound();
  const bulletins = bulletinsForVehicle(vertical, vehicle);
  const recalls = recallsForVehicle(vertical, vehicle);
  const cpsc = cpscForVehicle(vertical, vehicle);
  const nearby = nearbyIndexableVerticalYears(vertical, vehicle);
  const site = await resolveSiteUrl();
  const meta = getVerticalMeta(vertical);
  const base = verticalBase(vertical);
  const path = `${base}/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`;
  const noun = vertical === "rv" ? "RV" : "vehicle";
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const newest = latestVerticalDate(vertical, vehicle, meta.generatedAt.slice(0, 10));
  const updated = formatLongDate(newest);
  const recordCount = verticalRecordCount(vehicle);
  const indexable = verticalIndexable(vehicle);
  const briefing = verticalBriefingSentences({ name, noun, bulletins, recalls, cpsc });
  const crumbs = [
    { name: vertical === "rv" ? "RVs" : "Powersports", path: base },
    { name: vehicle.make, path: `${base}/make/${vehicle.makeSlug}` },
    { name: `${vehicle.year} ${vehicle.model}`, path },
  ];
  const structured = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: pageUrl(site, crumb.path),
    })),
  };

  return (
    <section className="section">
      <div className="wrap">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
        <p className="crumb">
          <Link href={base}>{vertical === "rv" ? "RVs" : "Powersports"}</Link> /{" "}
          <Link href={`${base}/make/${vehicle.makeSlug}`}>{vehicle.make}</Link>
        </p>
        <h1 style={{ maxWidth: "none" }}>
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h1>
        <p className="lede">
          {bulletins.length || recalls.length || cpsc.length
            ? `${bulletins.length} manufacturer bulletin${bulletins.length === 1 ? "" : "s"} and ${recalls.length + cpsc.length} recall${recalls.length + cpsc.length === 1 ? "" : "s"} name this ${noun}.`
            : `No bulletin or recall in this lookup names this year, make, and model.`}
        </p>
        <p className="meta-line">
          Newest filing on this page: {updated}. Confirm open recalls by VIN.
        </p>

        <VehicleBriefing
          sentences={briefing}
          updated={updated}
          recordCount={recordCount}
          indexable={indexable}
        />

        <nav className="panel" aria-label="Related vehicles" style={{ marginBottom: 16 }}>
          <h2>Other model years</h2>
          <p>
            {nearby.older ? (
              <Link href={`${base}/vehicle/${nearby.older.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`}>
                {nearby.older.year} {vehicle.make} {vehicle.model}
              </Link>
            ) : null}
            {nearby.older && nearby.newer ? " · " : null}
            {nearby.newer ? (
              <Link href={`${base}/vehicle/${nearby.newer.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`}>
                {nearby.newer.year} {vehicle.make} {vehicle.model}
              </Link>
            ) : null}
            {!nearby.older && !nearby.newer
              ? `The ${vehicle.year} ${vehicle.make} ${vehicle.model} is the only model year of this name in this extract.`
              : null}
          </p>
          <p>
            <Link href={`${base}/make/${vehicle.makeSlug}`}>All {vehicle.make} models</Link>
          </p>
        </nav>

        <div className="two">
          <div className="list">
            <h2>Service bulletins and campaigns</h2>
            {bulletins.length === 0 ? (
              <div className="empty">
                <p>
                  <strong>No manufacturer bulletin in this lookup names this {noun}.</strong> Ask an authorized dealer to check the VIN, and review the recalls below.
                </p>
              </div>
            ) : (
              bulletins.map((item) => (
                <article key={item.id} className="bulletin" id={`doc-${item.id}`}>
                  <header>
                    <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{item.title}</h2>
                    <span className="pill">{item.type || "Service bulletin"}</span>
                  </header>
                  <p className="meta-line">
                    {item.components.length ? item.components.join(" · ") : "Component not listed"}
                    {" · "}
                    Received {formatLongDate(item.dateAdded)}
                    {" · "}
                    NHTSA ID {item.id}
                    {item.tsb ? ` · Doc ${item.tsb}` : ""}
                  </p>
                  <p>{item.summary}</p>
                  <div className="actions">
                    {item.pdfUrl ? (
                      <a className="btn" href={item.pdfUrl} target="_blank" rel="noreferrer">
                        Open Official Factory PDF
                      </a>
                    ) : (
                      <span className="note">NHTSA has not posted a PDF link for this document.</span>
                    )}
                  </div>
                </article>
              ))
            )}

            <h2>Safety recalls</h2>
            {recalls.length === 0 && cpsc.length === 0 ? (
              <div className="empty">
                <p>
                  <strong>No matching safety recall is on file for this {noun}.</strong> Confirm open recalls by VIN at{" "}
                  <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">nhtsa.gov/recalls</a>
                  {vertical === "powersports" ? (
                    <>
                      {" "}and, for off-road machines, at{" "}
                      <a href="https://www.cpsc.gov/Recalls" target="_blank" rel="noreferrer">cpsc.gov/Recalls</a>
                    </>
                  ) : null}
                  .
                </p>
              </div>
            ) : null}
            {recalls.map((item) => (
              <article key={item.id} className="bulletin" id={`recall-${item.id}`}>
                <header>
                  <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{item.component || "NHTSA safety recall"}</h2>
                  <span className="pill special">NHTSA recall</span>
                </header>
                <p className="meta-line">
                  Campaign {item.id}
                  {item.mfrCampaign ? ` · Maker ${item.mfrCampaign}` : ""}
                  {item.date ? ` · Reported ${formatLongDate(item.date)}` : ""}
                </p>
                {item.doNotDrive || item.parkOutside ? (
                  <p className="note">
                    {item.doNotDrive ? "NHTSA marked this recall Do Not Drive. " : ""}
                    {item.parkOutside ? "NHTSA marked this recall Park Outside." : ""}
                  </p>
                ) : null}
                <p>{item.defect}</p>
                {item.consequence ? <p className="note">{item.consequence}</p> : null}
                {item.remedy ? <p>{item.remedy}</p> : null}
                <div className="actions">
                  <a className="btn" href={item.url} target="_blank" rel="noreferrer">
                    Open NHTSA recall
                  </a>
                </div>
              </article>
            ))}
            {cpsc.map((item) => (
              <article key={item.id} className="bulletin" id={`cpsc-${item.id}`}>
                <header>
                  <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{item.title}</h2>
                  <span className="pill sat">CPSC recall</span>
                </header>
                <p className="meta-line">
                  CPSC {item.id}
                  {item.date ? ` · ${formatLongDate(item.date)}` : ""}
                </p>
                <p>{item.summary}</p>
                {item.url ? (
                  <div className="actions">
                    <a className="btn" href={item.url} target="_blank" rel="noreferrer">
                      Open CPSC recall
                    </a>
                  </div>
                ) : null}
              </article>
            ))}
            <GuideLinks vertical={vertical} />
            <AdSlot placement="incontent" />
          </div>
          <div className="list">
            <section className="panel side-card">
              <h2>Next steps</h2>
              <p>
                Print the official PDF for the bulletin that matches the failed part, and note any open recall campaign number.
              </p>
              <p className="note">
                A listing means the manufacturer filed that year, make, and model with NHTSA. The dealer still has to confirm the VIN.
              </p>
              <p>
                {vertical === "rv" ? (
                  <Link href="/guides/rv-recall-tips">RV recall tips</Link>
                ) : (
                  <Link href="/guides/powersports-recall-tips">Powersports recall tips</Link>
                )}
              </p>
            </section>
            <VerticalPartnerCards vertical={vertical} />
            <AdSlot placement="sidebar" />
          </div>
        </div>
      </div>
    </section>
  );
}
