import { getMeta, latestCarDate } from "@/lib/data";
import { getVerticalMeta } from "@/lib/vertical";
import { PAGE_LASTMOD } from "@/lib/dates";
import { GUIDES } from "@/lib/guides";
import {
  carMakeDirectory,
  indexableCars,
  indexableVertical,
  latestIndexedCarMakeDate,
  latestIndexedVerticalMakeDate,
  verticalMakeDirectory,
} from "@/lib/links";
import { pageUrl } from "@/lib/site";
import { latestVerticalDate } from "@/lib/vertical";

export type SitemapEntry = { path: string; lastmod: string };
export type SitemapGroup = "hubs" | "cars" | "rv" | "powersports";

function maxDate(values: string[], fallback: string): string {
  let latest = "";
  for (const value of values) {
    if (value > latest) latest = value;
  }
  return latest || fallback;
}

export function hubsSitemapEntries(): SitemapEntry[] {
  const carLatest = getMeta().generatedAt.slice(0, 10);
  const rvLatest = getVerticalMeta("rv").generatedAt.slice(0, 10);
  const psLatest = getVerticalMeta("powersports").generatedAt.slice(0, 10);

  return [
    { path: "/", lastmod: carLatest },
    { path: "/makes", lastmod: carLatest },
    { path: "/recent", lastmod: maxDate([carLatest, rvLatest, psLatest], PAGE_LASTMOD.guides) },
    { path: "/guides", lastmod: PAGE_LASTMOD.guides },
    { path: "/methodology", lastmod: PAGE_LASTMOD.methodology },
    { path: "/about", lastmod: PAGE_LASTMOD.about },
    { path: "/contact", lastmod: PAGE_LASTMOD.contact },
    { path: "/privacy", lastmod: PAGE_LASTMOD.privacy },
    { path: "/terms", lastmod: PAGE_LASTMOD.terms },
    { path: "/rv", lastmod: rvLatest },
    { path: "/powersports", lastmod: psLatest },
    ...GUIDES.map((guide) => ({ path: guide.href, lastmod: PAGE_LASTMOD.guides })),
  ];
}

export function carsSitemapEntries(): SitemapEntry[] {
  const vehicles = indexableCars();
  const fallback = PAGE_LASTMOD.guides;
  return [
    ...carMakeDirectory().map((make) => ({
      path: `/makes/${make.makeSlug}`,
      lastmod: latestIndexedCarMakeDate(make.makeSlug, fallback),
    })),
    ...vehicles.map((vehicle) => ({
      path: `/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestCarDate(vehicle, fallback),
    })),
  ];
}

export function rvSitemapEntries(): SitemapEntry[] {
  const vehicles = indexableVertical("rv");
  const fallback = PAGE_LASTMOD.guides;
  return [
    ...verticalMakeDirectory("rv").map((make) => ({
      path: `/rv/make/${make.makeSlug}`,
      lastmod: latestIndexedVerticalMakeDate("rv", make.makeSlug, fallback),
    })),
    ...vehicles.map((vehicle) => ({
      path: `/rv/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestVerticalDate("rv", vehicle, fallback),
    })),
  ];
}

export function powersportsSitemapEntries(): SitemapEntry[] {
  const vehicles = indexableVertical("powersports");
  const fallback = PAGE_LASTMOD.guides;
  return [
    ...verticalMakeDirectory("powersports").map((make) => ({
      path: `/powersports/make/${make.makeSlug}`,
      lastmod: latestIndexedVerticalMakeDate("powersports", make.makeSlug, fallback),
    })),
    ...vehicles.map((vehicle) => ({
      path: `/powersports/vehicle/${vehicle.year}/${vehicle.makeSlug}/${vehicle.modelSlug}`,
      lastmod: latestVerticalDate("powersports", vehicle, fallback),
    })),
  ];
}

export function sitemapGroupEntries(group: SitemapGroup): SitemapEntry[] {
  if (group === "hubs") return hubsSitemapEntries();
  if (group === "cars") return carsSitemapEntries();
  if (group === "rv") return rvSitemapEntries();
  return powersportsSitemapEntries();
}

export function sitemapEntries(): SitemapEntry[] {
  return [
    ...hubsSitemapEntries(),
    ...carsSitemapEntries(),
    ...rvSitemapEntries(),
    ...powersportsSitemapEntries(),
  ];
}

export function sitemapUrls(site: string): string[] {
  return sitemapEntries().map((entry) => pageUrl(site, entry.path));
}

export function sitemapIndexEntries(): { path: string; lastmod: string }[] {
  return [
    { path: "/sitemaps/hubs.xml", lastmod: maxDate(hubsSitemapEntries().map((entry) => entry.lastmod), PAGE_LASTMOD.guides) },
    { path: "/sitemaps/cars.xml", lastmod: maxDate(carsSitemapEntries().map((entry) => entry.lastmod), PAGE_LASTMOD.guides) },
    { path: "/sitemaps/rv.xml", lastmod: maxDate(rvSitemapEntries().map((entry) => entry.lastmod), PAGE_LASTMOD.guides) },
    {
      path: "/sitemaps/powersports.xml",
      lastmod: maxDate(powersportsSitemapEntries().map((entry) => entry.lastmod), PAGE_LASTMOD.guides),
    },
  ];
}
