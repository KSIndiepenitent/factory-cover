import { vehicleOgImage } from "@/lib/og-card";
import { getVerticalVehicle } from "@/lib/vertical";

export const runtime = "nodejs";

type Params = { year: string; make: string; model: string };

export async function GET(_request: Request, { params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  const vehicle = getVerticalVehicle("rv", year, make, model);
  if (!vehicle) return new Response("Not found", { status: 404 });
  return vehicleOgImage({
    kicker: "RV recall and bulletin lookup",
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    detail: `${vehicle.bulletinCount} bulletin${vehicle.bulletinCount === 1 ? "" : "s"} and ${vehicle.recallCount} safety recall${vehicle.recallCount === 1 ? "" : "s"}`,
  });
}
