import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { PartnerCards } from "@/components/PartnerCards";
import { AdSlot } from "@/components/AdSlot";
import { SafetyPanel } from "@/components/SafetyPanel";
import {
  adjacentYears,
  categoryLabel,
  formatLongDate,
  getVehicle,
  programsForVehicle,
  topModelsForMake,
} from "@/lib/data";
import { pageMetadata, vehicleDescription, vehicleFaqs, vehicleTitle } from "@/lib/seo";
import { pageUrl, resolveSiteUrl } from "@/lib/site";

type Params = { year: string; make: string; model: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { year, make, model } = await params;
  const vehicle = getVehicle(year, make, model);
  if (!vehicle) return { title: "Vehicle not found" };
  const programs = programsForVehicle(vehicle);
  return pageMetadata(
    `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    vehicleTitle(vehicle, programs.length),
    vehicleDescription(vehicle, programs),
  );
}

export default async function VehiclePage({ params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  const vehicle = getVehicle(year, make, model);
  if (!vehicle) notFound();
  const programs = programsForVehicle(vehicle);
  const nearby = adjacentYears(vehicle);
  const related = topModelsForMake(vehicle.makeSlug, vehicle.modelSlug);
  const faqs = vehicleFaqs(vehicle, programs);
  const site = await resolveSiteUrl();
  const path = `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`;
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
          {programs.length
            ? `${programs.length} manufacturer communication${programs.length === 1 ? "" : "s"} in this lookup mention a warranty extension, special coverage, or customer-satisfaction program for this vehicle.`
            : "No warranty extension, special-coverage program, or customer-satisfaction campaign in this lookup names this year, make, and model."}
        </p>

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
                  {row.year} {row.model}
                </Link>
              </span>
            ))}
          </p>
          <p>
            <Link href={`/makes/${vehicle.makeSlug}`}>All {vehicle.make} models</Link> are listed on the make page, with a year link for every model in this lookup.
          </p>
        </nav>

        <div className="two">
          <div className="list">
            {programs.length === 0 ? (
              <div className="empty">
                <p>
                  <strong>No matching factory program is on file for this vehicle.</strong> NHTSA’s public file does not list a matching extension in the filters used here. Ask an authorized dealer to check the VIN, and review open recalls separately.
                </p>
              </div>
            ) : (
              programs.map((program) => (
                <article key={program.id} className="bulletin" id={`doc-${program.id}`}>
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
            <AdSlot placement="incontent" />
          </div>
          <div className="list">
            <SafetyPanel year={vehicle.year} apiMake={vehicle.apiMake} apiModel={vehicle.apiModel} />
            <PartnerCards hasPrograms={programs.length > 0} />
            <AdSlot placement="sidebar" />
          </div>
        </div>
      </div>
    </section>
  );
}
