import {
  getVehicle,
  getVehicles,
  latestCarDate,
  makesDirectory,
  modelsForMake,
} from "./data";
import { carIndexable, carRecordCount, verticalIndexable, verticalRecordCount } from "./quality";
import type { VehicleRecord, VerticalId, VerticalVehicle } from "./types";
import {
  getVerticalVehicle,
  getVerticalVehicles,
  latestVerticalDate,
  verticalBase,
  verticalMakes,
} from "./vertical";

export type LinkedVehicle = {
  href: string;
  label: string;
  detail: string;
  records: number;
};

export function carHref(vehicle: VehicleRecord): string {
  return `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`;
}

export function verticalHref(vertical: VerticalId, vehicle: VerticalVehicle): string {
  return `${verticalBase(vertical)}/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`;
}

export function indexableCars(): VehicleRecord[] {
  return getVehicles().filter((vehicle) => carIndexable(vehicle));
}

export function indexableVertical(vertical: VerticalId): VerticalVehicle[] {
  return getVerticalVehicles(vertical).filter((vehicle) => verticalIndexable(vehicle));
}

export function strongestCars(limit = 30): LinkedVehicle[] {
  return indexableCars()
    .slice()
    .sort((a, b) => carRecordCount(b) - carRecordCount(a) || b.year - a.year)
    .slice(0, limit)
    .map((vehicle) => ({
      href: carHref(vehicle),
      label: `${vehicle.year} ${vehicle.make} ${vehicle.model} warranty and recall filings`,
      detail: `${carRecordCount(vehicle)} distinct filings`,
      records: carRecordCount(vehicle),
    }));
}

export function strongestVertical(vertical: VerticalId, limit = 30): LinkedVehicle[] {
  const noun = vertical === "rv" ? "RV" : "powersports";
  return indexableVertical(vertical)
    .slice()
    .sort((a, b) => verticalRecordCount(b) - verticalRecordCount(a) || b.year - a.year)
    .slice(0, limit)
    .map((vehicle) => ({
      href: verticalHref(vertical, vehicle),
      label: `${vehicle.year} ${vehicle.make} ${vehicle.model} ${noun} recalls and bulletins`,
      detail: `${verticalRecordCount(vehicle)} bulletins and recalls`,
      records: verticalRecordCount(vehicle),
    }));
}

export function strongestCarMakes(limit = 12) {
  const counts = new Map<string, { make: string; makeSlug: string; pages: number }>();
  for (const vehicle of indexableCars()) {
    const row = counts.get(vehicle.makeSlug) ?? { make: vehicle.make, makeSlug: vehicle.makeSlug, pages: 0 };
    row.pages += 1;
    counts.set(vehicle.makeSlug, row);
  }
  return [...counts.values()].sort((a, b) => b.pages - a.pages || a.make.localeCompare(b.make)).slice(0, limit);
}

export function strongestVerticalMakes(vertical: VerticalId, limit = 12) {
  const counts = new Map<string, { make: string; makeSlug: string; pages: number }>();
  for (const vehicle of indexableVertical(vertical)) {
    const row = counts.get(vehicle.makeSlug) ?? { make: vehicle.make, makeSlug: vehicle.makeSlug, pages: 0 };
    row.pages += 1;
    counts.set(vehicle.makeSlug, row);
  }
  return [...counts.values()].sort((a, b) => b.pages - a.pages || a.make.localeCompare(b.make)).slice(0, limit);
}

export function indexableModelsForMake(makeSlug: string) {
  return modelsForMake(makeSlug)
    .map((row) => {
      const years = row.years.filter((year) => {
        const vehicle = getVehicle(String(year), makeSlug, row.modelSlug);
        return vehicle ? carIndexable(vehicle) : false;
      });
      return { ...row, years };
    })
    .filter((row) => row.years.length > 0);
}

export function indexableModelsForVerticalMake(vertical: VerticalId, makeSlug: string) {
  const map = new Map<string, { model: string; modelSlug: string; years: number[]; bulletins: number; recalls: number }>();
  for (const vehicle of indexableVertical(vertical)) {
    if (vehicle.makeSlug !== makeSlug) continue;
    const row = map.get(vehicle.modelSlug) ?? {
      model: vehicle.model,
      modelSlug: vehicle.modelSlug,
      years: [],
      bulletins: 0,
      recalls: 0,
    };
    row.years.push(vehicle.year);
    row.bulletins += vehicle.bulletinCount;
    row.recalls += vehicle.recallCount + vehicle.cpscCount;
    map.set(vehicle.modelSlug, row);
  }
  return [...map.values()]
    .map((row) => ({ ...row, years: row.years.sort((a, b) => b - a) }))
    .sort((a, b) => a.model.localeCompare(b.model));
}

export function nearbyIndexableCarYears(vehicle: VehicleRecord) {
  const same = indexableCars()
    .filter((item) => item.makeSlug === vehicle.makeSlug && item.modelSlug === vehicle.modelSlug)
    .sort((a, b) => a.year - b.year);
  const index = same.findIndex((item) => item.year === vehicle.year);
  if (index >= 0) {
    return {
      older: index > 0 ? same[index - 1] : undefined,
      newer: index < same.length - 1 ? same[index + 1] : undefined,
    };
  }
  const older = [...same].reverse().find((item) => item.year < vehicle.year);
  const newer = same.find((item) => item.year > vehicle.year);
  return { older, newer };
}

export function nearbyIndexableVerticalYears(vertical: VerticalId, vehicle: VerticalVehicle) {
  const same = indexableVertical(vertical)
    .filter((item) => item.makeSlug === vehicle.makeSlug && item.modelSlug === vehicle.modelSlug)
    .sort((a, b) => a.year - b.year);
  const index = same.findIndex((item) => item.year === vehicle.year);
  if (index >= 0) {
    return {
      older: index > 0 ? same[index - 1] : undefined,
      newer: index < same.length - 1 ? same[index + 1] : undefined,
    };
  }
  const older = [...same].reverse().find((item) => item.year < vehicle.year);
  const newer = same.find((item) => item.year > vehicle.year);
  return { older, newer };
}

export function relatedIndexableCars(vehicle: VehicleRecord, limit = 8) {
  return indexableModelsForMake(vehicle.makeSlug)
    .filter((row) => row.modelSlug !== vehicle.modelSlug)
    .sort((a, b) => b.programs - a.programs || a.model.localeCompare(b.model))
    .slice(0, limit)
    .map((row) => ({
      ...row,
      year: row.years[0],
    }));
}

export function carIsLinked(year: number | string, makeSlug: string, modelSlug: string): boolean {
  const vehicle = getVehicle(String(year), makeSlug, modelSlug);
  return Boolean(vehicle && carIndexable(vehicle));
}

export function verticalIsLinked(
  vertical: VerticalId,
  year: number | string,
  makeSlug: string,
  modelSlug: string,
): boolean {
  const vehicle = getVerticalVehicle(vertical, String(year), makeSlug, modelSlug);
  return Boolean(vehicle && verticalIndexable(vehicle));
}

export function latestIndexedCarMakeDate(makeSlug: string, fallback: string): string {
  let latest = "";
  for (const vehicle of indexableCars()) {
    if (vehicle.makeSlug !== makeSlug) continue;
    const added = latestCarDate(vehicle, "");
    if (added > latest) latest = added;
  }
  return latest || fallback;
}

export function latestIndexedVerticalMakeDate(vertical: VerticalId, makeSlug: string, fallback: string): string {
  let latest = "";
  for (const vehicle of indexableVertical(vertical)) {
    if (vehicle.makeSlug !== makeSlug) continue;
    const added = latestVerticalDate(vertical, vehicle, "");
    if (added > latest) latest = added;
  }
  return latest || fallback;
}

export function carMakeDirectory() {
  return makesDirectory()
    .map((make) => ({
      ...make,
      indexedPages: indexableCars().filter((vehicle) => vehicle.makeSlug === make.makeSlug).length,
    }))
    .filter((make) => make.indexedPages > 0);
}

export function verticalMakeDirectory(vertical: VerticalId) {
  return verticalMakes(vertical)
    .map((make) => ({
      ...make,
      indexedPages: indexableVertical(vertical).filter((vehicle) => vehicle.makeSlug === make.makeSlug).length,
    }))
    .filter((make) => make.indexedPages > 0);
}
