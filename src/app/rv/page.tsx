import { VerticalHub } from "@/components/VerticalHub";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  return pageMetadata(
    "/rv",
    "RV Recalls and Service Bulletins Lookup | Factory Cover",
    "Look up Forest River, Keystone, Jayco, Winnebago, Thor, Newmar, and other RV manufacturer service bulletins and NHTSA safety recalls by year, make, and model.",
  );
}

export default function RvHubPage() {
  return (
    <VerticalHub
      vertical="rv"
      kicker="RV lookup"
      title="RV recalls and service bulletins"
      lede="Pick a year, make, and model to see manufacturer service bulletins, campaigns, and NHTSA safety recalls. Each bulletin links to the official factory PDF when NHTSA has posted one."
    />
  );
}
