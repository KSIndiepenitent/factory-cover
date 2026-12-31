import { readFileSync } from "fs";
import path from "path";
import type { CarRecall, Featured, Meta, Program, RecentItem, VehicleRecord } from "./types";

const DATA = path.join(process.cwd(), "data", "generated");

function readJson<T>(name: string): T {
  return JSON.parse(readFileSync(path.join(DATA, name), "utf8")) as T;
}

let programsCache: Program[] | null = null;
let vehiclesCache: VehicleRecord[] | null = null;
let vehicleIndex: Map<string, VehicleRecord> | null = null;
let programIndex: Map<string, Program> | null = null;
let carRecallsCache: CarRecall[] | null = null;
let carRecallIndex: Map<string, CarRecall> | null = null;

export function getMeta(): Meta {
  return readJson<Meta>("meta.json");
}

export function getPrograms(): Program[] {
  if (!programsCache) programsCache = readJson<Program[]>("programs.json");
  return programsCache;
}

export function getVehicles(): VehicleRecord[] {
  if (!vehiclesCache) vehiclesCache = readJson<VehicleRecord[]>("vehicles.json");
  return vehiclesCache;
}

export function getFeatured(): Featured[] {
  return readJson<Featured[]>("featured.json");
}

export function getRecent(): RecentItem[] {
  return readJson<RecentItem[]>("recent.json");
}

export function vehicleKey(year: number | string, makeSlug: string, modelSlug: string): string {
  return `${year}|${makeSlug}|${modelSlug}`;
}

export function getVehicle(year: string, makeSlug: string, modelSlug: string): VehicleRecord | undefined {
  if (!vehicleIndex) {
    vehicleIndex = new Map(getVehicles().map((v) => [vehicleKey(v.year, v.makeSlug, v.modelSlug), v]));
  }
  return vehicleIndex.get(vehicleKey(year, makeSlug, modelSlug));
}

export function getProgram(id: string): Program | undefined {
  if (!programIndex) {
    programIndex = new Map(getPrograms().map((p) => [p.id, p]));
  }
  return programIndex.get(id);
}

export function getCarRecalls(): CarRecall[] {
  if (!carRecallsCache) carRecallsCache = readJson<CarRecall[]>("car-recalls.json");
  return carRecallsCache;
}

export function getCarRecall(id: string): CarRecall | undefined {
  if (!carRecallIndex) {
    carRecallIndex = new Map(getCarRecalls().map((item) => [item.id, item]));
  }
  return carRecallIndex.get(id);
}

export function recallsForVehicle(vehicle: VehicleRecord): CarRecall[] {
  return (vehicle.recallIds || [])
    .map((id) => getCarRecall(id))
    .filter((item): item is CarRecall => Boolean(item))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export type ProgramGroup = {
  key: string;
  primary: Program;
  copies: Program[];
};

export function programGroupKey(program: Program): string {
  return (program.tsb || program.id).trim() || program.id;
}

export function groupPrograms(programs: Program[]): ProgramGroup[] {
  const groups = new Map<string, Program[]>();
  for (const program of programs) {
    const key = programGroupKey(program);
    const list = groups.get(key) ?? [];
    list.push(program);
    groups.set(key, list);
  }
  return [...groups.entries()].map(([key, copies]) => {
    const ordered = [...copies].sort((a, b) => b.dateAdded.localeCompare(a.dateAdded));
    return { key, primary: ordered[0], copies: ordered };
  });
}

export function uniqueProgramCount(vehicle: VehicleRecord): number {
  return groupPrograms(programsForVehicle(vehicle)).length;
}

export function programsForVehicle(vehicle: VehicleRecord): Program[] {
  const rank: Record<string, number> = {
    "warranty-extension": 0,
    "special-coverage": 1,
    "customer-satisfaction": 2,
  };
  return vehicle.programIds
    .map((id) => getProgram(id))
    .filter((p): p is Program => Boolean(p))
    .sort((a, b) => {
      const byCat = (rank[a.category] ?? 9) - (rank[b.category] ?? 9);
      if (byCat) return byCat;
      return b.dateAdded.localeCompare(a.dateAdded);
    });
}

export function makesDirectory(): { make: string; makeSlug: string; models: number; programs: number }[] {
  const map = new Map<string, { make: string; makeSlug: string; models: Set<string>; programs: number }>();
  for (const v of getVehicles()) {
    const row = map.get(v.makeSlug) ?? { make: v.make, makeSlug: v.makeSlug, models: new Set<string>(), programs: 0 };
    row.models.add(v.modelSlug);
    row.programs += v.programCount;
    map.set(v.makeSlug, row);
  }
  return [...map.values()]
    .map((row) => ({ make: row.make, makeSlug: row.makeSlug, models: row.models.size, programs: row.programs }))
    .sort((a, b) => a.make.localeCompare(b.make));
}

export function modelsForMake(makeSlug: string): { model: string; modelSlug: string; years: number[]; programs: number }[] {
  const map = new Map<string, { model: string; modelSlug: string; years: number[]; programs: number }>();
  for (const v of getVehicles()) {
    if (v.makeSlug !== makeSlug) continue;
    const row = map.get(v.modelSlug) ?? { model: v.model, modelSlug: v.modelSlug, years: [], programs: 0 };
    row.years.push(v.year);
    row.programs += v.programCount;
    map.set(v.modelSlug, row);
  }
  return [...map.values()]
    .map((row) => ({ ...row, years: row.years.sort((a, b) => b - a) }))
    .sort((a, b) => a.model.localeCompare(b.model));
}

export function adjacentYears(vehicle: VehicleRecord): { older?: VehicleRecord; newer?: VehicleRecord } {
  const same = getVehicles()
    .filter((v) => v.makeSlug === vehicle.makeSlug && v.modelSlug === vehicle.modelSlug)
    .sort((a, b) => a.year - b.year);
  const index = same.findIndex((v) => v.year === vehicle.year);
  return {
    older: index > 0 ? same[index - 1] : undefined,
    newer: index >= 0 && index < same.length - 1 ? same[index + 1] : undefined,
  };
}

export function topModelsForMake(makeSlug: string, excludeModel: string, limit = 8) {
  return modelsForMake(makeSlug)
    .filter((row) => row.modelSlug !== excludeModel && row.years.length > 0)
    .sort((a, b) => b.programs - a.programs || a.model.localeCompare(b.model))
    .slice(0, limit)
    .map((row) => ({
      ...row,
      year: row.years[0],
    }));
}

export function latestProgramDate(programIds: string[], fallback: string): string {
  let latest = "";
  for (const id of programIds) {
    const added = getProgram(id)?.dateAdded || "";
    if (added > latest) latest = added;
  }
  return latest || fallback;
}

export function latestCarDate(vehicle: VehicleRecord, fallback: string): string {
  let latest = latestProgramDate(vehicle.programIds, "");
  for (const recall of recallsForVehicle(vehicle)) {
    if (recall.date > latest) latest = recall.date;
  }
  return latest || fallback;
}

export function categoryLabel(category: string): string {
  if (category === "warranty-extension") return "Warranty extension";
  if (category === "special-coverage") return "Special coverage";
  return "Customer satisfaction";
}

export function formatLongDate(iso: string): string {
  if (!iso) return "Date not listed";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}
