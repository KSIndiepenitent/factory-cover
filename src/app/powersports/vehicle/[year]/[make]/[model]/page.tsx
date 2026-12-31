import type { Metadata } from "next";
import { VerticalVehicleView } from "@/components/VerticalVehicleView";
import { verticalIndexable } from "@/lib/quality";
import { pageMetadata } from "@/lib/seo";
import { bulletinsForVehicle, cpscForVehicle, getVerticalVehicle, recallsForVehicle } from "@/lib/vertical";

type Params = { year: string; make: string; model: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { year, make, model } = await params;
  const vehicle = getVerticalVehicle("powersports", year, make, model);
  if (!vehicle) return { title: "Vehicle not found" };
  const bulletins = bulletinsForVehicle("powersports", vehicle);
  const recalls = recallsForVehicle("powersports", vehicle);
  const cpsc = cpscForVehicle("powersports", vehicle);
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  return pageMetadata(
    `/powersports/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    `${name} Recalls and Service Bulletins | Factory Cover`,
    `${bulletins.length} manufacturer bulletins and ${recalls.length + cpsc.length} safety recalls for the ${name}.`,
    {
      index: verticalIndexable(vehicle),
      image: `/og/powersports/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    },
  );
}

export default async function PowersportsVehiclePage({ params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  return <VerticalVehicleView vertical="powersports" year={year} make={make} model={model} />;
}
