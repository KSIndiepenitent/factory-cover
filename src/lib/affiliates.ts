import affiliateFile from "../../config/affiliates.json";

type AffiliateFile = {
  warrantyQuoteUrl?: string;
  advanceAutoUrl?: string;
  amazonTag?: string;
  autozoneUrl?: string;
  obd2SearchQuery?: string;
};

export type PartnerSlot = {
  id: "endurance" | "advance" | "amazon" | "autozone";
  href: string;
  label: string;
  className: string;
};

function clean(value: string | undefined): string {
  return (value || "").trim();
}

function pick(envValue: string | undefined, fileValue: string | undefined): string {
  return clean(envValue) || clean(fileValue);
}

function httpsOnly(value: string): string {
  return /^https:\/\//i.test(value) ? value : "";
}

export function getAffiliates() {
  const file: AffiliateFile = affiliateFile;
  const warrantyQuoteUrl = pick(process.env.AFFILIATE_WARRANTY_QUOTE_URL, file.warrantyQuoteUrl);
  const advanceAutoUrl = pick(process.env.AFFILIATE_ADVANCE_AUTO_URL, file.advanceAutoUrl);
  const amazonTag = pick(process.env.AFFILIATE_AMAZON_TAG, file.amazonTag);
  const autozoneUrl = pick(process.env.AFFILIATE_AUTOZONE_URL, file.autozoneUrl);
  const query = clean(file.obd2SearchQuery) || "OBD2 scanner";
  const amazonSearch = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
  return {
    quoteUrl: httpsOnly(warrantyQuoteUrl),
    advanceUrl: httpsOnly(advanceAutoUrl),
    amazonUrl: amazonTag ? `${amazonSearch}&tag=${encodeURIComponent(amazonTag)}` : "",
    autozoneUrl: httpsOnly(autozoneUrl),
    obd2Query: query,
  };
}

export function getPartnerSlots(): PartnerSlot[] {
  const aff = getAffiliates();
  const slots: PartnerSlot[] = [];
  if (aff.quoteUrl) {
    slots.push({ id: "endurance", href: aff.quoteUrl, label: "Get an extended-warranty quote", className: "btn btn-copper" });
  }
  if (aff.advanceUrl) {
    slots.push({ id: "advance", href: aff.advanceUrl, label: "Shop Advance Auto Parts", className: "btn" });
  }
  if (aff.amazonUrl) {
    slots.push({ id: "amazon", href: aff.amazonUrl, label: "Shop OBD2 scanners on Amazon", className: "btn" });
  }
  if (aff.autozoneUrl) {
    slots.push({ id: "autozone", href: aff.autozoneUrl, label: "Shop AutoZone parts", className: "btn" });
  }
  return slots;
}
