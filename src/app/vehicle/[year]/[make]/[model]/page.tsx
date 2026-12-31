import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PartnerCards } from "@/components/PartnerCards";
import { AdSlot } from "@/components/AdSlot";
import { SafetyPanel } from "@/components/SafetyPanel";
import { GuideLinks } from "@/components/GuideLinks";
import { VehicleBriefing } from "@/components/VehicleBriefing";
import {
  categoryLabel,
  formatLongDate,
  getMeta,
  getVehicle,
  groupPrograms,
  programsForVehicle,
  recallsForVehicle,
  latestCarDate,
} from "@/lib/data";
import { nearbyIndexableCarYears, relatedIndexableCars } from "@/lib/links";
import { carBriefingSentences } from "@/lib/briefing";
import { carIndexable, carRecordCount } from "@/lib/quality";
import { pageMetadata, vehicleDescription, vehicleFaqs, vehicleTitle } from "@/lib/seo";
import { pageUrl, resolveSiteUrl } from "@/lib/site";

type Params = { year: string; make: string; model: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { year, make, model } = await params;
  const vehicle = getVehicle(year, make, model);
  if (!vehicle) return { title: "Vehicle not found" };
  const programs = programsForVehicle(vehicle);
  const recalls = recallsForVehicle(vehicle);
  return pageMetadata(
    `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    vehicleTitle(vehicle, programs.length),
    vehicleDescription(vehicle, programs, recalls.length),
    {
      index: carIndexable(vehicle),
      image: `/og/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    },
  );
}

export default async function VehiclePage({ params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  const vehicle = getVehicle(year, make, model);
  if (!vehicle) notFound();
  const programs = programsForVehicle(vehicle);
  const groups = groupPrograms(programs);
  const recalls = recallsForVehicle(vehicle);
  const nearby = nearbyIndexableCarYears(vehicle);
  const related = relatedIndexableCars(vehicle);
  const faqs = vehicleFaqs(vehicle, programs);
  const site = await resolveSiteUrl();
  const meta = getMeta();
  const path = `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`;
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const newest = latestCarDate(vehicle, meta.generatedAt.slice(0, 10));
  const updated = formatLongDate(newest);
  const recordCount = carRecordCount(vehicle);
  const indexable = carIndexable(vehicle);
  const briefing = carBriefingSentences({ name, programs, recalls });
  const crumbs = [
    { name: "Lookup", path: "/" },
    { name: "Makes", path: "/makes" },
    { name: vehicle.make, path: `/makes/${vehicle.makeSlug}` },
    { name: `${vehicle.year} ${vehicle.model}`, path },
  ];
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          item: pageUrl(site, crumb.path),
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <section className="section">
      <div className="wrap">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
        <p className="crumb">
          <Link href="/">Lookup</Link> / <Link href="/makes">Makes</Link> /{" "}
          <Link href={`/makes/${vehicle.makeSlug}`}>{vehicle.make}</Link>
        </p>
        <h1 style={{ maxWidth: "none" }}>
          {vehicle.year} {vehicle.make} {vehicle.model}
        </h1>
        <p className="lede">
          {groups.length || recalls.length
            ? `${groups.length} distinct factory program${groups.length === 1 ? "" : "s"} and ${recalls.length} safety recall${recalls.length === 1 ? "" : "s"} in this lookup name this vehicle.`
            : "No warranty extension, special-coverage program, customer-satisfaction campaign, or matched safety recall in this lookup names this year, make, and model."}
        </p>
        <p className="meta-line">
          Newest filing on this page: {updated}. Confirm open recalls by VIN at nhtsa.gov/recalls.
        </p>

        <VehicleBriefing
          sentences={briefing}
          updated={updated}
          recordCount={recordCount}
          indexable={indexable}
        />

        <nav className="panel" aria-label="Related vehicles" style={{ marginBottom: 16 }}>
          <h2>Other model years and {vehicle.make} models</h2>
          <p>
            {nearby.older ? (
              <Link href={`/vehicle/${nearby.older.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`}>
                {nearby.older.year} {vehicle.make} {vehicle.model}
              </Link>
            ) : null}
            {nearby.older && nearby.newer ? " · " : null}
            {nearby.newer ? (
              <Link href={`/vehicle/${nearby.newer.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`}>
                {nearby.newer.year} {vehicle.make} {vehicle.model}
              </Link>
            ) : null}
            {!nearby.older && !nearby.newer
              ? `The ${vehicle.year} ${vehicle.make} ${vehicle.model} is the only model year of this name in the passenger-car extract.`
              : null}
          </p>
          <p>
            {related.map((row, index) => (
              <span key={row.modelSlug}>
                {index ? " · " : ""}
                <Link href={`/vehicle/${row.year}/${vehicle.makeSlug}/${row.modelSlug}`}>
                  {row.year} {vehicle.make} {row.model} filings
                </Link>
              </span>
            ))}
          </p>
          <p>
            <Link href={`/makes/${vehicle.makeSlug}`}>All {vehicle.make} models with enough filings to summarize</Link> are listed on the make page.
          </p>
        </nav>

        <div className="two">
          <div className="list">
            <h2>Factory programs</h2>
            {groups.length === 0 ? (
              <div className="empty">
                <p>
                  <strong>No matching factory program is on file for this vehicle.</strong> NHTSA’s public file does not list a matching extension in the filters used here. Ask an authorized dealer to check the VIN, and review the recalls below.
                </p>
              </div>
            ) : (
              groups.map((group) => {
                const program = group.primary;
                return (
                  <article key={group.key} className="bulletin" id={`doc-${program.id}`}>
                    <header>
                      <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{program.title}</h2>
                      <span className={`pill ${program.category === "special-coverage" ? "special" : program.category === "customer-satisfaction" ? "sat" : ""}`}>
                        {categoryLabel(program.category)}
                      </span>
                    </header>
                    <p className="meta-line">
                      {program.components.length ? program.components.join(" · ") : "Component not listed"}
                      {" · "}
                      Received {formatLongDate(program.dateAdded)}
                      {" · "}
                      NHTSA ID {program.id}
                      {program.tsb ? ` · Doc ${program.tsb}` : ""}
                    </p>
                    {group.copies.length > 1 ? (
                      <p className="note">
                        NHTSA has {group.copies.length} filings for this document number. The newest copy is shown here.
                        Earlier IDs: {group.copies.slice(1).map((copy) => copy.id).join(", ")}.
                      </p>
                    ) : null}
                    <p>{program.summary}</p>
                    <div className="actions">
                      {program.pdfUrl ? (
                        <a className="btn" href={program.pdfUrl} target="_blank" rel="noreferrer">
                          Open Official Factory PDF
                        </a>
                      ) : (
                        <span className="note">NHTSA has not posted a PDF link for this document.</span>
                      )}
                    </div>
                  </article>
                );
              })
            )}

            <h2>Safety recalls</h2>
            {recalls.length === 0 ? (
              <div className="empty">
                <p>
                  <strong>No matching safety recall is on file for this year, make, and model.</strong> Confirm open recalls by VIN at{" "}
                  <a href="https://www.nhtsa.gov/recalls" target="_blank" rel="noreferrer">nhtsa.gov/recalls</a>.
                </p>
              </div>
            ) : (
              recalls.map((item) => (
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
              ))
            )}

            <section className="panel" aria-label="Questions">
              <h2>Questions about this {vehicle.year} {vehicle.make} {vehicle.model}</h2>
              {faqs.map((faq) => (
                <div key={faq.question}>
                  <h3>{faq.question}</h3>
                  <p>{faq.answer}</p>
                </div>
              ))}
            </section>
            <GuideLinks vertical="car" />
            <AdSlot placement="incontent" />
          </div>
          <div className="list">
            <section className="panel side-card">
              <h2>Next steps</h2>
              <p>
                Check the VIN at nhtsa.gov/recalls. Then ask an authorized {vehicle.make} dealer to confirm any open recall and any warranty extension or special-coverage program on that VIN.
              </p>
              <p className="note">
                Print the official PDF for the filing that matches the failed part. Bring the VIN, the campaign or document number, and prior repair orders for the same symptom.
              </p>
              <p>
                <Link href="/guides/check-whether-a-recall-was-done">How to check whether a recall was already done</Link>
              </p>
            </section>
            <SafetyPanel
              recallCount={recalls.length}
              complaintCount={vehicle.complaintCount || 0}
              complaintComponents={vehicle.complaintComponents || []}
            />
            <PartnerCards hasPrograms={programs.length > 0} />
            <AdSlot placement="sidebar" />
          </div>
        </div>
      </div>
    </section>
  );
}
