import { categoryLabel, groupPrograms } from "./data";
import type { CarRecall, Program, VerticalBulletin, VerticalCpsc, VerticalRecall } from "./types";

export type CountRow = { label: string; count: number };

function tally(values: string[]): CountRow[] {
  const map = new Map<string, number>();
  for (const value of values) {
    const label = value.trim();
    if (!label) continue;
    map.set(label, (map.get(label) || 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function topComponentsFromPrograms(programs: Program[], limit = 4): CountRow[] {
  return tally(programs.flatMap((program) => program.components)).slice(0, limit);
}

export function topComponentsFromVertical(
  bulletins: VerticalBulletin[],
  recalls: VerticalRecall[],
  limit = 4,
): CountRow[] {
  return tally([
    ...bulletins.flatMap((item) => item.components),
    ...recalls.map((item) => item.component),
  ]).slice(0, limit);
}

export function categoryCounts(programs: Program[]): CountRow[] {
  return tally(programs.map((program) => categoryLabel(program.category)));
}

export function remedyStatus(recalls: { remedy: string }[]): {
  withRemedy: number;
  pending: number;
} {
  let withRemedy = 0;
  let pending = 0;
  for (const recall of recalls) {
    const text = (recall.remedy || "").toLowerCase();
    if (!text) continue;
    if (text.includes("under development") || text.includes("not yet available") || text.includes("remedy not available")) {
      pending += 1;
    } else {
      withRemedy += 1;
    }
  }
  return { withRemedy, pending };
}

export function urgentRecallCount(recalls: { doNotDrive: boolean; parkOutside: boolean }[]): number {
  return recalls.filter((recall) => recall.doNotDrive || recall.parkOutside).length;
}

export function dateSpan(dates: string[]): { earliest: string; latest: string } | null {
  const clean = dates.filter(Boolean).sort();
  if (!clean.length) return null;
  return { earliest: clean[0], latest: clean[clean.length - 1] };
}

export function carBriefingSentences(args: {
  name: string;
  programs: Program[];
  recalls: CarRecall[];
}): string[] {
  const groups = groupPrograms(args.programs);
  const sentences: string[] = [];
  const programBit = groups.length
    ? `${groups.length} distinct factory program${groups.length === 1 ? "" : "s"}`
    : "no matching warranty extension or special-coverage filing";
  const recallBit = args.recalls.length
    ? `${args.recalls.length} NHTSA safety recall${args.recalls.length === 1 ? "" : "s"}`
    : "no NHTSA safety recall matched to this year, make, and model in the downloaded file";
  sentences.push(`This page lists ${programBit} and ${recallBit} for the ${args.name}.`);

  const components = topComponentsFromPrograms(args.programs, 3);
  if (components.length) {
    const named = components.map((row) => `${row.label} (${row.count})`).join(", ");
    sentences.push(`The factory programs name these components most often: ${named}.`);
  }

  const categories = categoryCounts(args.programs);
  if (categories.length) {
    sentences.push(
      `Those programs break down as ${categories.map((row) => `${row.count} ${row.label.toLowerCase()}`).join(", ")}.`,
    );
  }

  const urgent = urgentRecallCount(args.recalls);
  if (urgent) {
    sentences.push(
      `${urgent} of the matched recalls ${urgent === 1 ? "is" : "are"} marked Do Not Drive or Park Outside. Follow that warning before you drive the vehicle.`,
    );
  }

  const remedy = remedyStatus(args.recalls);
  if (args.recalls.length) {
    if (remedy.pending && remedy.withRemedy) {
      sentences.push(
        `${remedy.withRemedy} recall${remedy.withRemedy === 1 ? "" : "s"} list a remedy, and ${remedy.pending} still say the remedy is not ready. Confirm parts status with the dealer.`,
      );
    } else if (remedy.pending) {
      sentences.push(
        `The matched recall filings say the remedy is still under development or not yet available. Ask the dealer when the repair can be scheduled.`,
      );
    } else if (remedy.withRemedy) {
      sentences.push(
        `The matched recall filings include remedy instructions. A dealer still has to confirm that this VIN is included and that the repair is still open.`,
      );
    }
  }

  sentences.push(
    `A year, make, and model match does not prove this VIN is covered. Check open recalls at nhtsa.gov/recalls with the 17-character VIN, and ask an authorized dealer to confirm warranty or special-coverage eligibility.`,
  );
  return sentences;
}

export function verticalBriefingSentences(args: {
  name: string;
  noun: string;
  bulletins: VerticalBulletin[];
  recalls: VerticalRecall[];
  cpsc: VerticalCpsc[];
}): string[] {
  const sentences: string[] = [];
  const bulletinBit = `${args.bulletins.length} manufacturer bulletin${args.bulletins.length === 1 ? "" : "s"}`;
  const recallTotal = args.recalls.length + args.cpsc.length;
  const recallBit = `${recallTotal} safety recall${recallTotal === 1 ? "" : "s"}`;
  sentences.push(`This page lists ${bulletinBit} and ${recallBit} for the ${args.name}.`);

  const components = topComponentsFromVertical(args.bulletins, args.recalls, 3);
  if (components.length) {
    sentences.push(
      `The filings name these components most often: ${components.map((row) => `${row.label} (${row.count})`).join(", ")}.`,
    );
  }

  const urgent = urgentRecallCount(args.recalls);
  if (urgent) {
    sentences.push(
      `${urgent} NHTSA recall${urgent === 1 ? " is" : "s are"} marked Do Not Drive or Park Outside. Follow that warning before using the ${args.noun}.`,
    );
  }

  const remedy = remedyStatus(args.recalls);
  if (args.recalls.length) {
    if (remedy.pending && !remedy.withRemedy) {
      sentences.push(
        `The NHTSA recall filings say the remedy is still under development or not yet available. Ask the dealer when parts and repair instructions will be ready.`,
      );
    } else if (remedy.withRemedy) {
      sentences.push(
        `The NHTSA recall filings include remedy instructions. The dealer still has to confirm the VIN before the work is done under the recall.`,
      );
    }
  }

  if (args.cpsc.length) {
    sentences.push(
      `${args.cpsc.length} CPSC recall${args.cpsc.length === 1 ? "" : "s"} matched this year, make, and model. Off-road machines are often handled by CPSC rather than NHTSA.`,
    );
  }

  sentences.push(
    `Confirm open recalls with the VIN. For on-road vehicles, use nhtsa.gov/recalls. For off-road ATVs, UTVs, and similar machines, also check cpsc.gov/Recalls.`,
  );
  return sentences;
}
