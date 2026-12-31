import { timingSafeEqual } from "crypto";
import { sitemapUrls } from "@/lib/sitemap";
import { indexNowKeyFileBody, readIndexNowKey } from "@/lib/indexnow-key";

export { indexNowKeyFileBody };

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
export const INDEXNOW_BATCH_SIZE = 10000;

export type IndexNowBatchResult = {
  batch: number;
  urlCount: number;
  status: number;
  ok: boolean;
  body: string;
};

export type IndexNowSubmitResult = {
  host: string;
  keyLocation: string;
  urlCount: number;
  batches: IndexNowBatchResult[];
};

function clean(value: string | undefined): string {
  return (value || "").trim();
}

export function indexNowKey(): string {
  return readIndexNowKey(process.env.INDEXNOW_KEY);
}

export function indexNowSubmitSecret(): string {
  return clean(process.env.INDEXNOW_SUBMIT_SECRET);
}

export function indexNowKeyLocation(site: string, key: string): string {
  return `${site.replace(/\/+$/, "")}/${key}.txt`;
}

export function hostFromSiteUrl(site: string): string {
  return new URL(site).host;
}

export function secretsMatch(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function bearerToken(header: string | null): string {
  const value = clean(header || "");
  if (!value.toLowerCase().startsWith("bearer ")) return "";
  return value.slice(7).trim();
}

export function chunkUrls(urls: string[], size = INDEXNOW_BATCH_SIZE): string[][] {
  const batches: string[][] = [];
  for (let i = 0; i < urls.length; i += size) {
    batches.push(urls.slice(i, i + size));
  }
  return batches;
}

function urlBelongsToSite(url: string, site: string): boolean {
  return url === site || url === `${site}/` || url.startsWith(`${site}/`);
}

export async function submitIndexNowBatches(
  site: string,
  urls: string[],
  key = indexNowKey(),
): Promise<IndexNowSubmitResult> {
  if (!key) {
    throw new Error("INDEXNOW_KEY is missing or invalid.");
  }
  if (!site) {
    throw new Error("Site URL is missing.");
  }

  const host = hostFromSiteUrl(site);
  const keyLocation = indexNowKeyLocation(site, key);
  const unique = [...new Set(urls.filter((url) => urlBelongsToSite(url, site)))];
  const batches = chunkUrls(unique);
  const results: IndexNowBatchResult[] = [];

  for (let i = 0; i < batches.length; i += 1) {
    const urlList = batches[i];
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation, urlList }),
    });
    const body = (await response.text()).slice(0, 500);
    const ok = response.status === 200 || response.status === 202;
    results.push({
      batch: i + 1,
      urlCount: urlList.length,
      status: response.status,
      ok,
      body,
    });
    if (!ok) break;
  }

  return {
    host,
    keyLocation,
    urlCount: unique.length,
    batches: results,
  };
}

export async function submitSitemapToIndexNow(site: string): Promise<IndexNowSubmitResult> {
  return submitIndexNowBatches(site, sitemapUrls(site));
}
