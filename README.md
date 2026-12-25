# Factory Cover

Public lookup for manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA. The same site also lists RV and powersports service bulletins and safety recalls.

## Refresh the data

```bash
python3 scripts/update_nhtsa.py --verify-pdfs
```

The script downloads NHTSA’s public manufacturer-communication zips (`TSBS_RECEIVED_1995-1999.zip` through `TSBS_RECEIVED_2025-2026.zip`) and the recalls flat file (`FLAT_RCL_POST_2010.zip`). It keeps mainstream passenger cars and trucks for model years 2000–2027, then builds the RV and powersports lookups from the same files.

A car record is kept when NHTSA types it `Warranty Program/Extension`, or when the summary mentions `warranty extension`, `extended warranty coverage`, `special coverage`, `warranty enhancement`, or `customer satisfaction`.

RV and powersports pages keep manufacturer service bulletins and campaigns for the covered makes, plus matching NHTSA safety recalls. Powersports pages can also show a CPSC off-road recall when the year, make, and model match cleanly. Records with year `9999`, or with the make repeated as the model, are dropped.

Official PDF links are resolved from `https://api.nhtsa.gov/safetyIssues/byNhtsaId?nhtsaId=…` because older bulletins are not always stored as `MC-{id}-0001.pdf`.

A GitHub Action runs the same refresh every night at 3:00 AM CT and commits only when the data itself changed. The refresh downloads the bulk NHTSA zips first, reuses PDF links already stored in the generated files, retries transient 403/429/5xx responses, and keeps the last committed recalls or CPSC data if one of those secondary feeds is temporarily unavailable.

## Run the site

```bash
npm install
npm run dev
```

Car pages stay at `/`, `/makes/[make]`, and `/vehicle/[year]/[make]/[model]`. RV pages are `/rv`, `/rv/make/[make]`, and `/rv/vehicle/[year]/[make]/[model]`. Powersports pages are `/powersports`, `/powersports/make/[make]`, and `/powersports/vehicle/[year]/[make]/[model]`.

## Partner links

Vehicle pages show a "Parts and coverage options" card with partner links. An empty slot stays hidden.

Car pages, in this order:

1. Extended-warranty quote: `AFFILIATE_WARRANTY_QUOTE_URL` or `warrantyQuoteUrl` (full https link)
2. Advance Auto Parts: `AFFILIATE_ADVANCE_AUTO_URL` or `advanceAutoUrl` (full https link)
3. Amazon OBD2 scanner search: `AFFILIATE_AMAZON_TAG` or `amazonTag` (your Associates tracking tag)
4. AutoZone: `AFFILIATE_AUTOZONE_URL` or `autozoneUrl` (full https link)

RV pages:

1. RV warranty quote: `AFFILIATE_RV_WARRANTY_URL` or `rvWarrantyUrl`
2. RV parts: `AFFILIATE_RV_PARTS_URL` or `rvPartsUrl`
3. Amazon RV parts search, when `AFFILIATE_AMAZON_TAG` is set

Powersports pages:

1. Powersports parts: `AFFILIATE_POWERSPORTS_PARTS_URL` or `powersportsPartsUrl`
2. New mini bikes and dirt bikes: `AFFILIATE_POWERSPORTS_BIKES_URL` or `powersportsBikesUrl`
3. Amazon motorcycle and ATV parts search, when `AFFILIATE_AMAZON_TAG` is set

Set the values in `config/affiliates.json` or as environment variables. An environment variable overrides the matching JSON value. `obd2SearchQuery` in the JSON file sets the Amazon search term and defaults to "OBD2 scanner".

Links must start with `https://`. Any slot left empty is hidden, and when every slot is empty the card and its affiliate disclosure are left off the page.

## Disclaimer

This is an independent compilation of public NHTSA filings. It is not affiliated with NHTSA or any manufacturer. Confirm VIN eligibility with an authorized dealer.

## Ads

Ads stay off until `NEXT_PUBLIC_ADSENSE_CLIENT` is set to your AdSense publisher ID. With a publisher ID set, `NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR` turns on one ad below the sidebar cards on vehicle pages, and `NEXT_PUBLIC_ADSENSE_SLOT_INCONTENT` turns on one ad at the bottom of vehicle and make pages. A slot with no ID stays hidden. When the publisher ID is set, `/ads.txt` serves the matching Google publisher line. These values are read at build time, so rebuild after changing them.
