import type { BlueskyFacet } from "./types";

export function blueskyLinkFacets(text: string): BlueskyFacet[] {
  const encoder = new TextEncoder();
  const facets: BlueskyFacet[] = [];
  const pattern = /https?:\/\/[^\s]+/g;
  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const url = raw.replace(/[.,;:!?)\]]+$/, "");
    const start = match.index ?? 0;
    const byteStart = encoder.encode(text.slice(0, start)).byteLength;
    const byteEnd = byteStart + encoder.encode(url).byteLength;
    facets.push({
      index: { byteStart, byteEnd },
      features: [{ $type: "app.bsky.richtext.facet#link", uri: url }],
    });
  }
  return facets;
}
