import { headers } from "next/headers";

const HOST_RE = /^[A-Za-z0-9.-]+(?::\d+)?$/;
const DEFAULT_SITE_URL = "https://factory-cover.vercel.app";

export function configuredSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, "");
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    const path = url.pathname.replace(/\/+$/, "");
    return `${url.origin}${path}`;
  } catch {
    return "";
  }
}

export async function resolveSiteUrl(): Promise<string> {
  const configured = configuredSiteUrl();
  if (configured) return configured;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  if (!HOST_RE.test(host)) return "";
  const forwarded = (headerList.get("x-forwarded-proto") || "").split(",")[0].trim();
  const proto = forwarded === "http" || forwarded === "https" ? forwarded : "http";
  return `${proto}://${host}`;
}

export function pageUrl(site: string, path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return site ? `${site}${normalized}` : normalized;
}
