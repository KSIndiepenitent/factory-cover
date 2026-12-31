import type { Metadata } from "next";
import type { Program, VehicleRecord } from "./types";
import { pageUrl, resolveSiteUrl } from "./site";

export async function pageMetadata(
  path: string,
  title: string,
  description: string,
  options?: { index?: boolean; image?: string },
): Promise<Metadata> {
  const site = await resolveSiteUrl();
  const url = pageUrl(site, path);
  const index = options?.index !== false;
  const image = options?.image ? pageUrl(site, options.image) : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url: site ? url : undefined,
      type: "website",
      siteName: "Factory Cover",
      images: image ? [{ url: image, width: 1200, height: 630, alt: title }] : undefined,
    },
    twitter: image
      ? {
          card: "summary_large_image",
          title,
          description,
          images: [image],
        }
      : undefined,
  };
}

export function vehicleTitle(vehicle: VehicleRecord, count: number): string {
  const programs = count === 1 ? "1 Program" : `${count} Programs`;
  return `${vehicle.year} ${vehicle.make} ${vehicle.model} Warranty Extensions & Special Coverage (${programs}) | Factory Cover`;
}

export function vehicleDescription(vehicle: VehicleRecord, programs: Program[], recallCount = 0): string {
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  if (!programs.length && !recallCount) {
    return `Warranty and recall lookup for the ${name}. No matching special coverage filing or NHTSA safety recall is in this extract. Confirm the VIN at nhtsa.gov/recalls.`;
  }
  const parts = [...new Set(programs.flatMap((program) => program.components))].slice(0, 3);
  const partText = parts.length ? ` Components named in the filings include ${parts.join(", ")}.` : "";
  const recallText = recallCount
    ? ` ${recallCount} NHTSA safety recall${recallCount === 1 ? "" : "s"} also match this year, make, and model.`
    : "";
  return `${programs.length} warranty extension and special coverage filings for the ${name}, taken from public NHTSA manufacturer communications.${recallText}${partText}`;
}

export function vehicleFaqs(vehicle: VehicleRecord, programs: Program[]): { question: string; answer: string }[] {
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  const components = [...new Set(programs.flatMap((program) => program.components))].slice(0, 4);
  if (!programs.length) {
    return [
      {
        question: `Does this lookup list a factory program for the ${name}?`,
        answer: `This lookup does not list a warranty extension, special coverage program, or customer satisfaction campaign for the ${name}. An authorized dealer can still check the VIN for a program that applies only to certain vehicles.`,
      },
      {
        question: `Should the owner still ask a dealer about the ${name}?`,
        answer: `Bring the VIN to an authorized ${vehicle.make} dealer and ask the dealer to check factory coverage, open recalls, and any mileage limit on file for that exact vehicle.`,
      },
    ];
  }
  const componentAnswer = components.length
    ? `These filings name ${components.join(", ")} in the NHTSA component field for the ${name}.`
    : `NHTSA left the component field blank on the filings that name the ${name} in this lookup.`;
  return [
    {
      question: `How many factory programs name the ${name}?`,
      answer: `This page lists ${programs.length} manufacturer communications that name the ${name} and match a warranty extension, special coverage program, or customer satisfaction campaign in the public NHTSA file.`,
    },
    {
      question: `Which parts do the ${name} filings mention?`,
      answer: componentAnswer,
    },
    {
      question: `Does a listing mean the factory will pay for a ${name} repair?`,
      answer: `A listing means the manufacturer filed a communication for this model year with NHTSA. An authorized dealer still has to confirm the VIN, the mileage, and the build date before the factory is billed for the repair.`,
    },
    {
      question: `Where is the official document for the ${name}?`,
      answer: `Each record shows the NHTSA document ID and the date NHTSA received the filing. When NHTSA has posted the file, the button opens the official PDF on static.nhtsa.gov.`,
    },
    {
      question: `How do I check open recalls for a specific ${name}?`,
      answer: `Enter the 17-character VIN at nhtsa.gov/recalls. That lookup shows unrepaired safety recalls for that VIN. A year, make, and model page cannot tell you whether a prior owner already had the recall repaired.`,
    },
  ];
}
