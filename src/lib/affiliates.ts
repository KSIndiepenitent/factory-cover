import affiliateFile from "../../config/affiliates.json";

type AffiliateFile = {
  warrantyQuoteUrl?: string;
  advanceAutoUrl?: string;
  amazonTag?: string;
  autozoneUrl?: string;
  obd2SearchQuery?: string;
  rvPartsUrl?: string;
  rvWarrantyUrl?: string;
  powersportsPartsUrl?: string;
  powersportsBikesUrl?: string;
};

export type PartnerSlot = {
  id: "endurance" | "advance" | "amazon" | "autozone" | "rv-parts" | "rv-warranty" | "powersports-parts" | "powersports-bikes" | "amazon-rv" | "amazon-powersports";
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
  const rvPartsUrl = pick(process.env.AFFILIATE_RV_PARTS_URL, file.rvPartsUrl);
  const rvWarrantyUrl = pick(process.env.AFFILIATE_RV_WARRANTY_URL, file.rvWarrantyUrl);
  const powersportsPartsUrl = pick(process.env.AFFILIATE_POWERSPORTS_PARTS_URL, file.powersportsPartsUrl);
  const powersportsBikesUrl = pick(process.env.AFFILIATE_POWERSPORTS_BIKES_URL, file.powersportsBikesUrl);
  const query = clean(file.obd2SearchQuery) || "OBD2 scanner";
  const amazonSearch = `https://www.amazon.com/s?k=${encodeURIComponent(query)}`;
  const amazonRvSearch = "https://www.amazon.com/s?k=RV+parts";
  const amazonPowersportsSearch = "https://www.amazon.com/s?k=motorcycle+parts";
  return {
    quoteUrl: httpsOnly(warrantyQuoteUrl),
    advanceUrl: httpsOnly(advanceAutoUrl),
    amazonUrl: amazonTag ? `${amazonSearch}&tag=${encodeURIComponent(amazonTag)}` : "",
    autozoneUrl: httpsOnly(autozoneUrl),
    rvPartsUrl: httpsOnly(rvPartsUrl),
    rvWarrantyUrl: httpsOnly(rvWarrantyUrl),
    powersportsPartsUrl: httpsOnly(powersportsPartsUrl),
    powersportsBikesUrl: httpsOnly(powersportsBikesUrl),
    amazonRvUrl: amazonTag ? `${amazonRvSearch}&tag=${encodeURIComponent(amazonTag)}` : "",
    amazonPowersportsUrl: amazonTag ? `${amazonPowersportsSearch}&tag=${encodeURIComponent(amazonTag)}` : "",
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

export function getVerticalPartnerSlots(vertical: "rv" | "powersports"): PartnerSlot[] {
  const aff = getAffiliates();
  const slots: PartnerSlot[] = [];
  if (vertical === "rv") {
    if (aff.rvWarrantyUrl) {
      slots.push({ id: "rv-warranty", href: aff.rvWarrantyUrl, label: "Get an RV warranty quote", className: "btn btn-copper" });
    }
    if (aff.rvPartsUrl) {
      slots.push({ id: "rv-parts", href: aff.rvPartsUrl, label: "Shop RV parts", className: "btn" });
    }
    if (aff.amazonRvUrl) {
      slots.push({ id: "amazon-rv", href: aff.amazonRvUrl, label: "Shop RV parts on Amazon", className: "btn" });
    }
  } else {
    if (aff.powersportsPartsUrl) {
      slots.push({
        id: "powersports-parts",
        href: aff.powersportsPartsUrl,
        label: "Shop powersports parts",
        className: "btn",
      });
    }
    if (aff.powersportsBikesUrl) {
      slots.push({
        id: "powersports-bikes",
        href: aff.powersportsBikesUrl,
        label: "Browse new mini bikes and dirt bikes",
        className: "btn",
      });
    }
    if (aff.amazonPowersportsUrl) {
      slots.push({
        id: "amazon-powersports",
        href: aff.amazonPowersportsUrl,
        label: "Shop motorcycle and ATV parts on Amazon",
        className: "btn",
      });
    }
  }
  return slots;
}
