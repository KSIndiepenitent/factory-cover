import { getVehicle, recallsForVehicle, uniqueProgramCount } from "@/lib/data";
import { vehicleOgImage } from "@/lib/og-card";

export const runtime = "nodejs";

type Params = { year: string; make: string; model: string };

export async function GET(_request: Request, { params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  const vehicle = getVehicle(year, make, model);
  if (!vehicle) return new Response("Not found", { status: 404 });
  const programs = uniqueProgramCount(vehicle);
  const recalls = recallsForVehicle(vehicle).length;
  return vehicleOgImage({
    kicker: "Car warranty and recall lookup",
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    detail: `${programs} factory program${programs === 1 ? "" : "s"} and ${recalls} safety recall${recalls === 1 ? "" : "s"}`,
  });
}
