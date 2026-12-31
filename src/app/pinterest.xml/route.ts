import { vehicleDisplayName, vehicleOgPath } from "@/lib/recall-pages";
import { loadSocialCandidates } from "@/lib/social/catalog";
import { qualifies, selectForChannel } from "@/lib/social/select";
import { renderChannelPost } from "@/lib/social/templates";
import { configuredSiteUrl, pageUrl, resolveSiteUrl } from "@/lib/site";
import { escapeXml } from "@/lib/xml";

export const dynamic = "force-dynamic";

function rfc822(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return new Date().toUTCString();
  return date.toUTCString();
}

export async function GET(request: Request) {
  const site = (await resolveSiteUrl()) || configuredSiteUrl() || "https://getfactorycover.com";
  const localOrigin = new URL(request.url).origin;
  const candidates = loadSocialCandidates().filter((item) => qualifies(item));
  const picked = selectForChannel({
    candidates,
    alreadyPosted: new Set(),
    lastVerticals: [],
    limit: 25,
    reserveEvery: 3,
  });

  const rendered = await Promise.all(
    picked.map(async (candidate) => {
      const post = renderChannelPost("pinterest", candidate, site);
      const imagePath = vehicleOgPath(candidate.page);
      const image = pageUrl(site, imagePath);
      let length = 0;
      try {
        const head = await fetch(`${localOrigin}${imagePath}`, { method: "HEAD" });
        length = Number.parseInt(head.headers.get("content-length") || "0", 10) || 0;
        if (!length) {
          const full = await fetch(`${localOrigin}${imagePath}`);
          length = (await full.arrayBuffer()).byteLength;
        }
      } catch {
        length = 0;
      }
      return `<item>
<title>${escapeXml(post.title || vehicleDisplayName(candidate.page))}</title>
<link>${escapeXml(post.url)}</link>
<guid isPermaLink="false">${escapeXml(`pin-${candidate.vertical}-${candidate.recall.id}`)}</guid>
<pubDate>${rfc822(candidate.recall.date)}</pubDate>
<description>${escapeXml(post.description || post.text)}</description>
<enclosure url="${escapeXml(image)}" type="image/png" length="${length}"/>
<media:content url="${escapeXml(image)}" type="image/png" medium="image"/>
</item>`;
    }),
  );
  const body = rendered.join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel>
<title>Factory Cover Pinterest recalls</title>
<link>${escapeXml(pageUrl(site, "/"))}</link>
<description>Curated NHTSA safety recalls that link to indexable Factory Cover vehicle pages.</description>
${body}
</channel></rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
