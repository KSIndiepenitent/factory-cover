import { sitemapEntries } from "@/lib/sitemap";
import { pageUrl, resolveSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET() {
  const site = await resolveSiteUrl();
  const urls = sitemapEntries()
    .map((entry) => {
      const loc = escapeXml(pageUrl(site, entry.path));
      return `<url><loc>${loc}</loc><lastmod>${entry.lastmod}</lastmod></url>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
