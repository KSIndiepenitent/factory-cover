import { sitemapIndexEntries } from "@/lib/sitemap";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import { sitemapIndexXml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await resolveSiteUrl();
  return xmlResponse(sitemapIndexXml(site, sitemapIndexEntries(), pageUrl));
}
