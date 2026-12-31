import { getCarRecalls } from "@/lib/data";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import { escapeXml } from "@/lib/xml";
import { getVerticalRecalls } from "@/lib/vertical";

export const dynamic = "force-dynamic";

type FeedItem = {
  title: string;
  link: string;
  date: string;
  description: string;
  guid: string;
};

function rfc822(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return new Date().toUTCString();
  return date.toUTCString();
}

export async function GET() {
  const site = await resolveSiteUrl();
  const items: FeedItem[] = [];

  for (const recall of getCarRecalls()) {
    items.push({
      title: `Car recall ${recall.id}: ${recall.component || "NHTSA safety recall"}`,
      link: recall.url,
      date: recall.date,
      description: recall.defect || recall.component || recall.id,
      guid: `car-${recall.id}`,
    });
  }
  for (const recall of getVerticalRecalls("rv")) {
    items.push({
      title: `RV recall ${recall.id}: ${recall.component || "NHTSA safety recall"}`,
      link: recall.url,
      date: recall.date,
      description: recall.defect || recall.component || recall.id,
      guid: `rv-${recall.id}`,
    });
  }
  for (const recall of getVerticalRecalls("powersports")) {
    items.push({
      title: `Powersports recall ${recall.id}: ${recall.component || "NHTSA safety recall"}`,
      link: recall.url,
      date: recall.date,
      description: recall.defect || recall.component || recall.id,
      guid: `powersports-${recall.id}`,
    });
  }

  items.sort((a, b) => b.date.localeCompare(a.date) || a.guid.localeCompare(b.guid));
  const latest = items.slice(0, 50);
  const body = latest
    .map(
      (item) => `<item>
<title>${escapeXml(item.title)}</title>
<link>${escapeXml(item.link)}</link>
<guid>${escapeXml(item.guid)}</guid>
<pubDate>${rfc822(item.date)}</pubDate>
<description>${escapeXml(item.description)}</description>
</item>`,
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
<title>Factory Cover new recalls</title>
<link>${escapeXml(pageUrl(site, "/"))}</link>
<description>Newest NHTSA safety recalls matched to Factory Cover car, RV, and powersports pages.</description>
${body}
</channel></rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
