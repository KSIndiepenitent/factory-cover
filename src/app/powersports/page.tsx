import { VerticalHub } from "@/components/VerticalHub";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/powersports",
    "Powersports Recalls and Service Bulletins Lookup | Factory Cover",
    "Look up Harley-Davidson, Indian, Can-Am, Polaris, Yamaha, Honda, and other powersports service bulletins and recalls by year, make, and model.",
  );
}

export default function PowersportsHubPage() {
  return (
    <VerticalHub
      vertical="powersports"
      kicker="Powersports lookup"
      title="Motorcycle, ATV, and UTV recalls and bulletins"
      lede="Pick a year, make, and model to see manufacturer service bulletins and safety recalls. Honda motorcycle, ATV, and UTV models are listed separately from Honda cars. Bulletins link to the official factory PDF when NHTSA has posted one."
    />
  );
}
