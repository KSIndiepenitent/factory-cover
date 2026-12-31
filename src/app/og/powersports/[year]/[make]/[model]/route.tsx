import { vehicleOgImage } from "@/lib/og-card";
import { getVerticalVehicle } from "@/lib/vertical";

export const runtime = "nodejs";

type Params = { year: string; make: string; model: string };

export async function GET(_request: Request, { params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  const vehicle = getVerticalVehicle("powersports", year, make, model);
  if (!vehicle) return new Response("Not found", { status: 404 });
  const recalls = vehicle.recallCount + vehicle.cpscCount;
  return vehicleOgImage({
    kicker: "Powersports recall and bulletin lookup",
    name: `${vehicle.year} ${vehicle.make} ${vehicle.model}`,
    detail: `${vehicle.bulletinCount} bulletin${vehicle.bulletinCount === 1 ? "" : "s"} and ${recalls} safety recall${recalls === 1 ? "" : "s"}`,
  });
}
