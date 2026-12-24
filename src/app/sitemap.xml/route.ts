import { getMeta, getVehicles, latestProgramDate, makesDirectory } from "@/lib/data";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import {
  getVerticalMeta,
  getVerticalVehicles,
  latestVerticalDate,
  verticalMakes,
} from "@/lib/vertical";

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
  const meta = getMeta();
  const fallback = meta.generatedAt.slice(0, 10);
  const vehicles = getVehicles().filter((vehicle) => vehicle.programCount > 0);
  const makes = makesDirectory();
  const makeLastMod = new Map<string, string>();
  for (const vehicle of vehicles) {
    const added = latestProgramDate(vehicle.programIds, fallback);
    const current = makeLastMod.get(vehicle.makeSlug) || "";
    if (added > current) makeLastMod.set(vehicle.makeSlug, added);
  }

  const rvMeta = getVerticalMeta("rv");
  const psMeta = getVerticalMeta("powersports");
  const rvFallback = rvMeta.generatedAt.slice(0, 10);
  const psFallback = psMeta.generatedAt.slice(0, 10);
  const rvVehicles = getVerticalVehicles("rv");
  const psVehicles = getVerticalVehicles("powersports");
  const rvMakes = verticalMakes("rv");
  const psMakes = verticalMakes("powersports");

  const entries: { path: string; lastmod: string }[] = [
    { path: "/", lastmod: fallback },
    { path: "/makes", lastmod: fallback },
    { path: "/recent", lastmod: fallback },
    { path: "/about", lastmod: fallback },
    { path: "/contact", lastmod: fallback },
    { path: "/privacy", lastmod: fallback },
    { path: "/terms", lastmod: fallback },
    { path: "/rv", lastmod: rvFallback },
    { path: "/powersports", lastmod: psFallback },
    ...makes.map((make) => ({
      path: `/makes/${make.makeSlug}`,
      lastmod: makeLastMod.get(make.makeSlug) || fallback,
    })),
    ...vehicles.map((vehicle) => ({
      path: `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestProgramDate(vehicle.programIds, fallback),
    })),
    ...rvMakes.map((make) => ({
      path: `/rv/make/${make.makeSlug}`,
      lastmod: rvFallback,
    })),
    ...rvVehicles.map((vehicle) => ({
      path: `/rv/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestVerticalDate("rv", vehicle, rvFallback),
    })),
    ...psMakes.map((make) => ({
      path: `/powersports/make/${make.makeSlug}`,
      lastmod: psFallback,
    })),
    ...psVehicles.map((vehicle) => ({
      path: `/powersports/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestVerticalDate("powersports", vehicle, psFallback),
    })),
  ];

  const urls = entries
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
