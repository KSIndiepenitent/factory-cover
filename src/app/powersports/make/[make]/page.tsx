import { VerticalMakeView } from "@/components/VerticalMakeView";
import { pageMetadata } from "@/lib/seo";
import { getVerticalVehicles, modelsForVerticalMake } from "@/lib/vertical";

type Params = { make: string };

export async function generateMetadata({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  const models = modelsForVerticalMake("powersports", make);
  const name = getVerticalVehicles("powersports").find((vehicle) => vehicle.makeSlug === make)?.make;
  if (!name) return { title: "Make not found" };
  return pageMetadata(
    `/powersports/make/${make}`,
    `${name} Recalls and Service Bulletins | Factory Cover`,
    `Browse ${models.length} ${name} models and the model years that have powersports service bulletins or safety recalls.`,
  );
}

export default async function PowersportsMakePage({ params }: { params: Promise<Params> }) {
  const { make } = await params;
  return <VerticalMakeView vertical="powersports" make={make} />;
}
