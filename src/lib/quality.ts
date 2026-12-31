import { uniqueProgramCount } from "./data";
import type { VehicleRecord, VerticalVehicle } from "./types";

/** Pages below this many distinct filings stay in the lookup but are noindexed. */
export const INDEX_MIN_RECORDS = 5;

export function carRecordCount(vehicle: VehicleRecord): number {
  return uniqueProgramCount(vehicle) + (vehicle.recallCount || 0);
}

export function carIndexable(vehicle: VehicleRecord): boolean {
  return carRecordCount(vehicle) >= INDEX_MIN_RECORDS;
}

export function verticalRecordCount(vehicle: VerticalVehicle): number {
  return vehicle.bulletinCount + vehicle.recallCount + vehicle.cpscCount;
}

export function verticalIndexable(vehicle: VerticalVehicle): boolean {
  return verticalRecordCount(vehicle) >= INDEX_MIN_RECORDS;
}
