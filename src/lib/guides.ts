export type GuideLink = {
  href: string;
  title: string;
  blurb: string;
};

export const GUIDES: GuideLink[] = [
  {
    href: "/guides/check-whether-a-recall-was-done",
    title: "How to check whether a recall was already done on your VIN",
    blurb: "Use the NHTSA VIN lookup, the dealer repair order, and the limits of each source.",
  },
  {
    href: "/guides/what-is-a-technical-service-bulletin",
    title: "What a technical service bulletin is, and how it relates to warranty coverage",
    blurb: "A TSB is not a recall. Here is what it can and cannot do for a repair bill.",
  },
  {
    href: "/guides/dealer-refuses-recall-repair",
    title: "What to do if a dealer refuses a recall repair",
    blurb: "Recall remedies are supposed to be free. These are the next calls to make.",
  },
  {
    href: "/guides/rv-recall-tips",
    title: "RV recall tips for trailers and motorhomes",
    blurb: "Which VIN to use, who built the chassis, and how RV campaigns differ from car recalls.",
  },
  {
    href: "/guides/powersports-recall-tips",
    title: "Motorcycle, ATV, and UTV recall tips",
    blurb: "When to use NHTSA, when to use CPSC, and how to confirm a powersports VIN.",
  },
];

export function guidesForVertical(vertical: "car" | "rv" | "powersports"): GuideLink[] {
  if (vertical === "rv") {
    return GUIDES.filter((guide) =>
      [
        "/guides/check-whether-a-recall-was-done",
        "/guides/dealer-refuses-recall-repair",
        "/guides/rv-recall-tips",
      ].includes(guide.href),
    );
  }
  if (vertical === "powersports") {
    return GUIDES.filter((guide) =>
      [
        "/guides/check-whether-a-recall-was-done",
        "/guides/dealer-refuses-recall-repair",
        "/guides/powersports-recall-tips",
      ].includes(guide.href),
    );
  }
  return GUIDES.filter((guide) =>
    [
      "/guides/check-whether-a-recall-was-done",
      "/guides/what-is-a-technical-service-bulletin",
      "/guides/dealer-refuses-recall-repair",
    ].includes(guide.href),
  );
}
