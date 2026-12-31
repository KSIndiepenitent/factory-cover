import { sitemapEntries } from "@/lib/sitemap";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import { urlsetXml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await resolveSiteUrl();
  return xmlResponse(urlsetXml(site, sitemapEntries(), pageUrl));
}
