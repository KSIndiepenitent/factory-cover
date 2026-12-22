# Factory Cover

Public lookup for manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA.

## Refresh the data

```bash
python3 scripts/update_nhtsa.py --verify-pdfs
```

The script downloads NHTSA’s public manufacturer-communication zips (`TSBS_RECEIVED_1995-1999.zip` through `TSBS_RECEIVED_2025-2026.zip`), keeps mainstream passenger cars and trucks for model years 2000–2027, and writes the lookup files under `data/generated/`.

A record is kept when NHTSA types it `Warranty Program/Extension`, or when the summary mentions `warranty extension`, `extended warranty coverage`, `special coverage`, `warranty enhancement`, or `customer satisfaction`.

Official PDF links are resolved from `https://api.nhtsa.gov/safetyIssues/byNhtsaId?nhtsaId=…` because older bulletins are not always stored as `MC-{id}-0001.pdf`.

## Run the site

```bash
npm install
npm run dev
```

## Partner links

Vehicle pages show a "Parts and coverage options" card with up to four partner links, in this order:

1. Extended-warranty quote: `AFFILIATE_WARRANTY_QUOTE_URL` or `warrantyQuoteUrl` (full https link)
2. Advance Auto Parts: `AFFILIATE_ADVANCE_AUTO_URL` or `advanceAutoUrl` (full https link)
3. Amazon OBD2 scanner search: `AFFILIATE_AMAZON_TAG` or `amazonTag` (your Associates tracking tag)
4. AutoZone: `AFFILIATE_AUTOZONE_URL` or `autozoneUrl` (full https link)

Set the values in `config/affiliates.json` or as environment variables. An environment variable overrides the matching JSON value. `obd2SearchQuery` in the JSON file sets the Amazon search term and defaults to "OBD2 scanner".

Links must start with `https://`. Any slot left empty is hidden, and when all four are empty the card and its affiliate disclosure are left off the page.

## Disclaimer

This is an independent compilation of public NHTSA filings. It is not affiliated with NHTSA or any automaker. Confirm VIN eligibility with an authorized dealer.

## Ads

Ads stay off until `NEXT_PUBLIC_ADSENSE_CLIENT` is set to your AdSense publisher ID. With a publisher ID set, `NEXT_PUBLIC_ADSENSE_SLOT_SIDEBAR` turns on one ad below the sidebar cards on vehicle pages, and `NEXT_PUBLIC_ADSENSE_SLOT_INCONTENT` turns on one ad at the bottom of vehicle and make pages. A slot with no ID stays hidden. When the publisher ID is set, `/ads.txt` serves the matching Google publisher line. These values are read at build time, so rebuild after changing them.
