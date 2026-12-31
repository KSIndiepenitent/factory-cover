#!/usr/bin/env node

import { readFileSync, existsSync } from "node:fs";
import path from "node:path";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const INDEXNOW_BATCH_SIZE = 10000;
const INDEXNOW_KEY_RE = /^[A-Za-z0-9-]{8,128}$/;
const DEFAULT_SITE_URL = "https://getfactorycover.com";

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) return;
  const text = readFileSync(filePath, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const name = line.slice(0, eq).trim();
    if (!name || name in process.env) continue;
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[name] = value;
  }
}

function parseArgs(argv) {
  const options = { dryRun: false, site: "" };
  for (const arg of argv) {
    if (arg === "--dry-run") options.dryRun = true;
    else if (arg.startsWith("--site=")) options.site = arg.slice("--site=".length).trim();
    else if (arg === "--help" || arg === "-h") options.help = true;
    else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return options;
}

function configuredSiteUrl(override) {
  const raw = (override || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL)
    .trim()
    .replace(/\/+$/, "");
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Site URL must start with http:// or https://");
  }
  const pathName = url.pathname.replace(/\/+$/, "");
  return `${url.origin}${pathName}`;
}

function decodeXml(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&");
}

function urlsFromSitemap(xml) {
  const urls = [];
  const pattern = /<loc>\s*([^<]+?)\s*<\/loc>/g;
  let match = pattern.exec(xml);
  while (match) {
    urls.push(decodeXml(match[1].trim()));
    match = pattern.exec(xml);
  }
  return [...new Set(urls)];
}

function chunk(urls, size) {
  const batches = [];
  for (let i = 0; i < urls.length; i += size) {
    batches.push(urls.slice(i, i + size));
  }
  return batches;
}

async function fetchText(url) {
  const response = await fetch(url, { redirect: "manual" });
  const body = await response.text();
  return { response, body };
}

async function resolveKeyLocation(site, key) {
  const rootLocation = `${site}/${key}.txt`;
  const fallbackLocation = `${site}/indexnow-key.txt`;
  for (const location of [rootLocation, fallbackLocation]) {
    const { response, body } = await fetchText(location);
    if (response.status === 200 && body.trim() === key) {
      return location;
    }
  }
  throw new Error(
    `IndexNow key file is not live. Expected ${rootLocation} or ${fallbackLocation} to return the key.`,
  );
}

async function main() {
  const root = process.cwd();
  loadEnvFile(path.join(root, ".env.local"));
  loadEnvFile(path.join(root, ".env"));

  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(`Submit Factory Cover sitemap URLs to IndexNow.

Usage:
  npm run indexnow
  npm run indexnow -- --dry-run
  npm run indexnow -- --site=https://getfactorycover.com

Environment:
  INDEXNOW_KEY              Required. 8-128 characters: letters, numbers, dashes.
  NEXT_PUBLIC_SITE_URL      Optional. Defaults to ${DEFAULT_SITE_URL}.
`);
    return;
  }

  const key = (process.env.INDEXNOW_KEY || "").trim();
  if (!INDEXNOW_KEY_RE.test(key)) {
    throw new Error("INDEXNOW_KEY is missing or invalid. Use 8-128 letters, numbers, or dashes.");
  }

  const site = configuredSiteUrl(options.site);
  const host = new URL(site).host;
  const sitemapUrl = `${site}/sitemap.xml`;

  console.log(`Fetching ${sitemapUrl}`);
  const sitemap = await fetchText(sitemapUrl);
  if (sitemap.response.status !== 200) {
    throw new Error(`Sitemap request failed with HTTP ${sitemap.response.status}`);
  }

  const urls = urlsFromSitemap(sitemap.body).filter(
    (url) => url === site || url === `${site}/` || url.startsWith(`${site}/`),
  );
  if (!urls.length) {
    throw new Error("No sitemap URLs matched the site host.");
  }

  const batches = chunk(urls, INDEXNOW_BATCH_SIZE);
  console.log(`Found ${urls.length} URLs in ${batches.length} batch(es).`);

  if (options.dryRun) {
    console.log(`Dry run: would submit to ${INDEXNOW_ENDPOINT} for host ${host}.`);
    console.log(`Key file would be checked at ${site}/${key}.txt`);
    return;
  }

  const keyLocation = await resolveKeyLocation(site, key);
  console.log(`Key file verified at ${keyLocation}`);

  for (let i = 0; i < batches.length; i += 1) {
    const urlList = batches[i];
    console.log(`Submitting batch ${i + 1}/${batches.length} (${urlList.length} URLs)`);
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation, urlList }),
    });
    const body = (await response.text()).trim();
    const ok = response.status === 200 || response.status === 202;
    console.log(`Batch ${i + 1} HTTP ${response.status}${body ? `: ${body.slice(0, 300)}` : ""}`);
    if (!ok) {
      throw new Error(`IndexNow rejected batch ${i + 1} with HTTP ${response.status}`);
    }
  }

  console.log("IndexNow accepted the sitemap submission.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
