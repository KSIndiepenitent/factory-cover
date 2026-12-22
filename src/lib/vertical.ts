import { readFileSync } from "fs";
import path from "path";
import type {
  VerticalBulletin,
  VerticalCpsc,
  VerticalId,
  VerticalMeta,
  VerticalRecall,
  VerticalVehicle,
} from "./types";

const DATA = path.join(process.cwd(), "data", "generated");

type VerticalStore = {
  meta: VerticalMeta | null;
  vehicles: VerticalVehicle[] | null;
  bulletins: VerticalBulletin[] | null;
  recalls: VerticalRecall[] | null;
  cpsc: VerticalCpsc[] | null;
  vehicleIndex: Map<string, VerticalVehicle> | null;
  bulletinIndex: Map<string, VerticalBulletin> | null;
  recallIndex: Map<string, VerticalRecall> | null;
  cpscIndex: Map<string, VerticalCpsc> | null;
};

const stores: Record<VerticalId, VerticalStore> = {
  rv: emptyStore(),
  powersports: emptyStore(),
};

function emptyStore(): VerticalStore {
  return {
    meta: null,
    vehicles: null,
    bulletins: null,
    recalls: null,
    cpsc: null,
    vehicleIndex: null,
    bulletinIndex: null,
    recallIndex: null,
    cpscIndex: null,
  };
}

function readJson<T>(vertical: VerticalId, name: string): T {
  return JSON.parse(readFileSync(path.join(DATA, vertical, name), "utf8")) as T;
}

export function verticalBase(vertical: VerticalId): string {
  return vertical === "rv" ? "/rv" : "/powersports";
}

export function verticalLabel(vertical: VerticalId): string {
  return vertical === "rv" ? "RVs" : "Powersports";
}

export function getVerticalMeta(vertical: VerticalId): VerticalMeta {
  const store = stores[vertical];
  if (!store.meta) store.meta = readJson<VerticalMeta>(vertical, "meta.json");
  return store.meta;
}

export function getVerticalVehicles(vertical: VerticalId): VerticalVehicle[] {
  const store = stores[vertical];
  if (!store.vehicles) store.vehicles = readJson<VerticalVehicle[]>(vertical, "vehicles.json");
  return store.vehicles;
}

export function getVerticalBulletins(vertical: VerticalId): VerticalBulletin[] {
  const store = stores[vertical];
  if (!store.bulletins) store.bulletins = readJson<VerticalBulletin[]>(vertical, "bulletins.json");
  return store.bulletins;
}

export function getVerticalRecalls(vertical: VerticalId): VerticalRecall[] {
  const store = stores[vertical];
  if (!store.recalls) store.recalls = readJson<VerticalRecall[]>(vertical, "recalls.json");
  return store.recalls;
}

export function getVerticalCpsc(vertical: VerticalId): VerticalCpsc[] {
  const store = stores[vertical];
  if (!store.cpsc) store.cpsc = readJson<VerticalCpsc[]>(vertical, "cpsc.json");
  return store.cpsc;
}

export function getVerticalVehicle(
  vertical: VerticalId,
  year: string,
  makeSlug: string,
  modelSlug: string,
): VerticalVehicle | undefined {
  const store = stores[vertical];
  if (!store.vehicleIndex) {
    store.vehicleIndex = new Map(
      getVerticalVehicles(vertical).map((v) => [`${v.year}|${v.makeSlug}|${v.modelSlug}`, v]),
    );
  }
  return store.vehicleIndex.get(`${year}|${makeSlug}|${modelSlug}`);
}

export function bulletinsForVehicle(vertical: VerticalId, vehicle: VerticalVehicle): VerticalBulletin[] {
  const store = stores[vertical];
  if (!store.bulletinIndex) {
    store.bulletinIndex = new Map(getVerticalBulletins(vertical).map((item) => [item.id, item]));
  }
  return vehicle.bulletinIds
    .map((id) => store.bulletinIndex?.get(id))
    .filter((item): item is VerticalBulletin => Boolean(item))
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
}

export function recallsForVehicle(vertical: VerticalId, vehicle: VerticalVehicle): VerticalRecall[] {
  const store = stores[vertical];
  if (!store.recallIndex) {
    store.recallIndex = new Map(getVerticalRecalls(vertical).map((item) => [item.id, item]));
  }
  return vehicle.recallIds
    .map((id) => store.recallIndex?.get(id))
    .filter((item): item is VerticalRecall => Boolean(item))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function cpscForVehicle(vertical: VerticalId, vehicle: VerticalVehicle): VerticalCpsc[] {
  const store = stores[vertical];
  if (!store.cpscIndex) {
    store.cpscIndex = new Map(getVerticalCpsc(vertical).map((item) => [item.id, item]));
  }
  return vehicle.cpscIds
    .map((id) => store.cpscIndex?.get(id))
    .filter((item): item is VerticalCpsc => Boolean(item))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function verticalMakes(vertical: VerticalId): { make: string; makeSlug: string; models: number; pages: number }[] {
  const map = new Map<string, { make: string; makeSlug: string; models: Set<string>; pages: number }>();
  for (const vehicle of getVerticalVehicles(vertical)) {
    const row = map.get(vehicle.makeSlug) ?? {
      make: vehicle.make,
      makeSlug: vehicle.makeSlug,
      models: new Set<string>(),
      pages: 0,
    };
    row.models.add(vehicle.modelSlug);
    row.pages += 1;
    map.set(vehicle.makeSlug, row);
  }
  return [...map.values()]
    .map((row) => ({ make: row.make, makeSlug: row.makeSlug, models: row.models.size, pages: row.pages }))
    .sort((a, b) => a.make.localeCompare(b.make));
}

export function modelsForVerticalMake(vertical: VerticalId, makeSlug: string) {
  const map = new Map<string, { model: string; modelSlug: string; years: number[]; bulletins: number; recalls: number }>();
  for (const vehicle of getVerticalVehicles(vertical)) {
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

export function adjacentVerticalYears(vertical: VerticalId, vehicle: VerticalVehicle) {
  const same = getVerticalVehicles(vertical)
    .filter((item) => item.makeSlug === vehicle.makeSlug && item.modelSlug === vehicle.modelSlug)
    .sort((a, b) => a.year - b.year);
  const index = same.findIndex((item) => item.year === vehicle.year);
  return {
    older: index > 0 ? same[index - 1] : undefined,
    newer: index >= 0 && index < same.length - 1 ? same[index + 1] : undefined,
  };
}

export function latestVerticalDate(vertical: VerticalId, vehicle: VerticalVehicle, fallback: string): string {
  let latest = "";
  for (const item of bulletinsForVehicle(vertical, vehicle)) {
    if (item.dateAdded > latest) latest = item.dateAdded;
  }
  for (const item of recallsForVehicle(vertical, vehicle)) {
    if (item.date > latest) latest = item.date;
  }
  for (const item of cpscForVehicle(vertical, vehicle)) {
    if (item.date > latest) latest = item.date;
  }
  return latest || fallback;
}

export function recentVerticalBulletins(vertical: VerticalId, limit = 8): VerticalBulletin[] {
  return getVerticalBulletins(vertical).slice(0, limit);
}
