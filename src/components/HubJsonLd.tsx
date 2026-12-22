import { JsonLd } from "@/components/JsonLd";
import { hubStructuredData } from "@/lib/jsonld";

export async function HubJsonLd({
  path,
  name,
  description,
  crumbs,
  includeWebSite = false,
}: {
  path: string;
  name: string;
  description: string;
  crumbs: { name: string; path: string }[];
  includeWebSite?: boolean;
}) {
  const data = await hubStructuredData({ path, name, description, crumbs, includeWebSite });
  return <JsonLd data={data} />;
}
