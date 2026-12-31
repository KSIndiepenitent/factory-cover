import { sitemapGroupEntries, type SitemapGroup } from "@/lib/sitemap";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import { urlsetXml, xmlResponse } from "@/lib/xml";

export const dynamic = "force-dynamic";

const GROUPS = new Set(["hubs.xml", "cars.xml", "rv.xml", "powersports.xml"]);

export async function GET(_request: Request, { params }: { params: Promise<{ group: string }> }) {
  const { group } = await params;
  if (!GROUPS.has(group)) {
    return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const site = await resolveSiteUrl();
  const key = group.replace(/\.xml$/, "") as SitemapGroup;
  return xmlResponse(urlsetXml(site, sitemapGroupEntries(key), pageUrl));
}
