import { getCarRecalls, getVehicles } from "./data";
import { carHref, verticalHref } from "./links";
import { carIndexable, carRecordCount, verticalIndexable, verticalRecordCount } from "./quality";
import type { CarRecall, VerticalId, VerticalRecall } from "./types";
import { getVerticalRecalls, getVerticalVehicles } from "./vertical";

export type RecallVertical = "car" | VerticalId;

export type RecallPageMatch = {
  vertical: RecallVertical;
  path: string;
  year: number;
  make: string;
  model: string;
  makeSlug: string;
  modelSlug: string;
  records: number;
  popularity: number;
};

export type LinkedRecall = {
  vertical: RecallVertical;
  recall: CarRecall | VerticalRecall;
  page: RecallPageMatch;
};

type RankedPage = RecallPageMatch & { recallIds: string[] };

let carIndex: Map<string, RankedPage[]> | null = null;
const verticalIndexes: Record<VerticalId, Map<string, RankedPage[]> | null> = {
  rv: null,
  powersports: null,
};

function betterPage(a: RankedPage, b: RankedPage): number {
  return (
    b.records - a.records ||
    b.popularity - a.popularity ||
    b.year - a.year ||
    a.makeSlug.localeCompare(b.makeSlug) ||
    a.modelSlug.localeCompare(b.modelSlug)
  );
}

function invertIndex(
  pages: RankedPage[],
): Map<string, RankedPage[]> {
  const map = new Map<string, RankedPage[]>();
  for (const page of pages) {
    for (const id of page.recallIds) {
      const list = map.get(id) ?? [];
      list.push(page);
      map.set(id, list);
    }
  }
  for (const list of map.values()) list.sort(betterPage);
  return map;
}

function carPages(): Map<string, RankedPage[]> {
  if (!carIndex) {
    carIndex = invertIndex(
      getVehicles()
        .filter((vehicle) => carIndexable(vehicle))
        .map((vehicle) => ({
          vertical: "car" as const,
          path: carHref(vehicle),
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          makeSlug: vehicle.makeSlug,
          modelSlug: vehicle.modelSlug,
          records: carRecordCount(vehicle),
          popularity: vehicle.complaintCount || 0,
          recallIds: vehicle.recallIds || [],
        })),
    );
  }
  return carIndex;
}

function verticalPages(vertical: VerticalId): Map<string, RankedPage[]> {
  if (!verticalIndexes[vertical]) {
    verticalIndexes[vertical] = invertIndex(
      getVerticalVehicles(vertical)
        .filter((vehicle) => verticalIndexable(vehicle))
        .map((vehicle) => ({
          vertical,
          path: verticalHref(vertical, vehicle),
          year: vehicle.year,
          make: vehicle.make,
          model: vehicle.model,
          makeSlug: vehicle.makeSlug,
          modelSlug: vehicle.modelSlug,
          records: verticalRecordCount(vehicle),
          popularity: verticalRecordCount(vehicle),
          recallIds: vehicle.recallIds || [],
        })),
    );
  }
  return verticalIndexes[vertical]!;
}

function stripRank(page: RankedPage): RecallPageMatch {
  return {
    vertical: page.vertical,
    path: page.path,
    year: page.year,
    make: page.make,
    model: page.model,
    makeSlug: page.makeSlug,
    modelSlug: page.modelSlug,
    records: page.records,
    popularity: page.popularity,
  };
}

/** Strongest indexable Factory Cover page that lists this NHTSA campaign, if any. */
export function indexablePageForRecall(vertical: RecallVertical, campaignId: string): RecallPageMatch | undefined {
  const pages = vertical === "car" ? carPages().get(campaignId) : verticalPages(vertical).get(campaignId);
  return pages?.[0] ? stripRank(pages[0]) : undefined;
}

export function linkedCarRecalls(): LinkedRecall[] {
  const items: LinkedRecall[] = [];
  for (const recall of getCarRecalls()) {
    const page = indexablePageForRecall("car", recall.id);
    if (page) items.push({ vertical: "car", recall, page });
  }
  return items;
}

export function linkedVerticalRecalls(vertical: VerticalId): LinkedRecall[] {
  const items: LinkedRecall[] = [];
  for (const recall of getVerticalRecalls(vertical)) {
    const page = indexablePageForRecall(vertical, recall.id);
    if (page) items.push({ vertical, recall, page });
  }
  return items;
}

export function allLinkedRecalls(): LinkedRecall[] {
  return [...linkedCarRecalls(), ...linkedVerticalRecalls("rv"), ...linkedVerticalRecalls("powersports")];
}

export function vehicleOgPath(page: Pick<RecallPageMatch, "vertical" | "year" | "makeSlug" | "modelSlug">): string {
  if (page.vertical === "car") return `/og/vehicle/${page.year}/${page.makeSlug}/${page.modelSlug}`;
  return `/og/${page.vertical}/${page.year}/${page.makeSlug}/${page.modelSlug}`;
}

export function vehicleDisplayName(page: Pick<RecallPageMatch, "year" | "make" | "model">): string {
  return `${page.year} ${page.make} ${page.model}`;
}
