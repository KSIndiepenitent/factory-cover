import { VerticalMakeView } from "@/components/VerticalMakeView";
import { pageMetadata } from "@/lib/seo";
import { getVerticalVehicles, modelsForVerticalMake } from "@/lib/vertical";

type Params = { make: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = modelsForVerticalMake("rv", make);
  const name = getVerticalVehicles("rv").find((vehicle) => vehicle.makeSlug === make)?.make;
  if (!name) return { title: "Make not found" };
  return pageMetadata(
    `/rv/make/${make}`,
    `${name} RV Recalls and Service Bulletins | Factory Cover`,
    `Browse ${models.length} ${name} models and the model years that have RV service bulletins or NHTSA safety recalls.`,
  );
}

export default async function RvMakePage({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  return <VerticalMakeView vertical="rv" make={make} />;
}
