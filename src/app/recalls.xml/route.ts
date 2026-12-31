import { vehicleDisplayName, allLinkedRecalls } from "@/lib/recall-pages";
import { pageUrl, resolveSiteUrl } from "@/lib/site";
import { escapeXml } from "@/lib/xml";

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

function verticalLabel(vertical: string): string {
  if (vertical === "rv") return "RV";
  if (vertical === "powersports") return "Powersports";
  return "Car";
}

export async function GET() {
  const site = await resolveSiteUrl();
  const items: FeedItem[] = [];

  for (const item of allLinkedRecalls()) {
    const name = vehicleDisplayName(item.page);
    items.push({
      title: `${verticalLabel(item.vertical)} recall ${item.recall.id}: ${item.recall.component || "NHTSA safety recall"} (${name})`,
      link: pageUrl(site, item.page.path),
      date: item.recall.date,
      description: item.recall.defect || item.recall.component || item.recall.id,
      guid: `${item.vertical}-${item.recall.id}`,
    });
  }

  items.sort((a, b) => b.date.localeCompare(a.date) || a.guid.localeCompare(b.guid));
  const latest = items.slice(0, 50);
  const body = latest
    .map(
      (item) => `<item>
<title>${escapeXml(item.title)}</title>
<link>${escapeXml(item.link)}</link>
<guid isPermaLink="false">${escapeXml(item.guid)}</guid>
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
