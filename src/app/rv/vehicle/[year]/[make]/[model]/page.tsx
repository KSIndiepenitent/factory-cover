import type { Metadata } from "next";
import { VerticalVehicleView } from "@/components/VerticalVehicleView";
import { verticalIndexable } from "@/lib/quality";
import { pageMetadata } from "@/lib/seo";
import { bulletinsForVehicle, getVerticalVehicle, recallsForVehicle } from "@/lib/vertical";

type Params = { year: string; make: string; model: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { year, make, model } = await params;
  const vehicle = getVerticalVehicle("rv", year, make, model);
  if (!vehicle) return { title: "RV not found" };
  const bulletins = bulletinsForVehicle("rv", vehicle);
  const recalls = recallsForVehicle("rv", vehicle);
  const name = `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
  return pageMetadata(
    `/rv/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    `${name} RV Recalls and Service Bulletins | Factory Cover`,
    `${bulletins.length} manufacturer bulletins and ${recalls.length} NHTSA safety recalls for the ${name}.`,
    {
      index: verticalIndexable(vehicle),
      image: `/og/rv/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
    },
  );
}

export default async function RvVehiclePage({ params }: { params: Promise<Params> }) {
  const { year, make, model } = await params;
  return <VerticalVehicleView vertical="rv" year={year} make={make} model={model} />;
}
