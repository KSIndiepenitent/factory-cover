export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function urlsetXml(site: string, entries: { path: string; lastmod: string }[], pageUrl: (site: string, path: string) => string): string {
  const urls = entries
    .map((entry) => {
      const loc = escapeXml(pageUrl(site, entry.path));
      return `<url><loc>${loc}</loc><lastmod>${entry.lastmod}</lastmod></url>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

export function sitemapIndexXml(site: string, entries: { path: string; lastmod: string }[], pageUrl: (site: string, path: string) => string): string {
  const urls = entries
    .map((entry) => {
      const loc = escapeXml(pageUrl(site, entry.path));
      return `<sitemap><loc>${loc}</loc><lastmod>${entry.lastmod}</lastmod></sitemap>`;
    })
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</sitemapindex>`;
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
