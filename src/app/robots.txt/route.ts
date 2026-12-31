import { pageUrl, resolveSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  const site = await resolveSiteUrl();
  const index = pageUrl(site, "/sitemap-index.xml");
  const sitemap = pageUrl(site, "/sitemap.xml");
  const body = `User-agent: *\nAllow: /\n\nSitemap: ${index}\nSitemap: ${sitemap}\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
