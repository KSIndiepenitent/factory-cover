import { pageUrl, resolveSiteUrl } from "./site";

type Crumb = { name: string; path: string };

function websiteNode(site: string) {
  return {
    "@type": "WebSite",
    name: "Factory Cover",
    url: pageUrl(site, "/"),
    description:
      "Look up manufacturer warranty extensions, RV and powersports service bulletins, and safety recalls filed with NHTSA.",
    potentialAction: {
      "@type": "SearchAction",
      target: `${pageUrl(site, "/search")}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

function breadcrumbNode(site: string, crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: pageUrl(site, crumb.path),
    })),
  };
}

export async function hubStructuredData({
  path,
  name,
  description,
  crumbs,
  includeWebSite = false,
}: {
  path: string;
  name: string;
  description: string;
  crumbs: Crumb[];
  includeWebSite?: boolean;
}) {
  const site = await resolveSiteUrl();
  const url = pageUrl(site, path);
  const graph: Record<string, unknown>[] = [];

  if (includeWebSite) graph.push(websiteNode(site));

  graph.push({
    "@type": "CollectionPage",
    name,
    url,
    description,
    isPartOf: {
      "@type": "WebSite",
      name: "Factory Cover",
      url: pageUrl(site, "/"),
    },
  });
  graph.push(breadcrumbNode(site, crumbs));

  return {
    "@context": "https://schema.org",
    "@graph": graph,
  };
}
