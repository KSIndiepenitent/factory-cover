# Factory Cover

Public lookup for manufacturer warranty extensions, special-coverage programs, and customer-satisfaction campaigns filed with NHTSA. The same site also lists RV and powersports service bulletins and safety recalls.

## Refresh the data

```bash
python3 scripts/update_nhtsa.py --verify-pdfs
```

The script downloads NHTSA’s public manufacturer-communication zips (`TSBS_RECEIVED_1995-1999.zip` through `TSBS_RECEIVED_2025-2026.zip`) and the recalls flat file (`FLAT_RCL_POST_2010.zip`). It keeps mainstream passenger cars and trucks for model years 2000 to 2027, attaches matching NHTSA safety recalls to those car pages, then builds the RV and powersports lookups from the same files.

A car record is kept when NHTSA types it `Warranty Program/Extension`, or when the summary mentions `warranty extension`, `extended warranty coverage`, `special coverage`, `warranty enhancement`, or `customer satisfaction`.

RV and powersports pages keep manufacturer service bulletins and campaigns for the covered makes, plus matching NHTSA safety recalls. Powersports pages can also show a CPSC off-road recall when the year, make, and model match cleanly. Records with year `9999`, or with the make repeated as the model, are dropped.

Official PDF links are resolved from `https://api.nhtsa.gov/safetyIssues/byNhtsaId?nhtsaId=…` because older bulletins are not always stored as `MC-{id}-0001.pdf`.

A GitHub Action runs the same refresh every night at 3:00 AM CT and commits only when the data itself changed. The refresh downloads the bulk NHTSA zips first, reuses PDF links already stored in the generated files, retries transient 403/429/5xx responses, and keeps the last committed recalls or CPSC data if one of those secondary feeds is temporarily unavailable.

## Run the site

```bash
npm install
npm run dev
```

Car pages stay at `/`, `/makes/[make]`, and `/vehicle/[year]/[make]/[model]`. RV pages are `/rv`, `/rv/make/[make]`, and `/rv/vehicle/[year]/[make]/[model]`. Powersports pages are `/powersports`, `/powersports/make/[make]`, and `/powersports/vehicle/[year]/[make]/[model]`. Owner guides are under `/guides`, and the data notes are at `/methodology`.

The sitemap index is `/sitemap-index.xml`, with child sitemaps for hubs and guides, cars, RVs, and powersports. `/sitemap.xml` still lists every indexable URL so existing sitemap readers keep working. New recalls are listed at `/recalls.xml`. Each item links to an indexable Factory Cover vehicle page. A curated Pinterest feed is at `/pinterest.xml`. Vehicle preview images are generated under `/og/vehicle/...`, `/og/rv/...`, and `/og/powersports/...`.

## Social posting

Hands-off posting for Bluesky, Threads, Facebook, and Pinterest is documented in [`docs/social-posting.md`](docs/social-posting.md). Preview the next posts with:

```bash
npm run social:preview
```

Live posting stays off until Redis, `CRON_SECRET`, and the channel tokens are set, and until `SOCIAL_DRY_RUN` is turned off.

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

## Search engine submission

Google already has a Search Console HTML file at the site root. Bing, Yandex, Seznam, Naver, and Yep share IndexNow, so one submission can notify all of those engines.

### Environment variables

Set these in the Vercel project, then redeploy Production:

- `INDEXNOW_KEY`: 8 to 128 characters using only letters, numbers, and dashes. Generate one with `openssl rand -hex 16`. The key is public by design because search engines read it from the site.
- `INDEXNOW_SUBMIT_SECRET`: a long random string that protects `POST /api/indexnow`. Leave it unset to keep that route disabled.
- `BING_SITE_VERIFICATION`: optional. The `content` value from the Bing Webmaster Tools `msvalidate.01` meta tag.
- `YANDEX_VERIFICATION`: optional. The `content` value from the Yandex Webmaster `yandex-verification` meta tag.
- `NEXT_PUBLIC_SITE_URL`: optional. Defaults to `https://getfactorycover.com`. IndexNow submissions use this host.

Bing and Yandex tags render only when their values are set. They are read at build time, so rebuild after changing them.

### Key file

With `INDEXNOW_KEY` set, the site serves the key at `https://getfactorycover.com/{INDEXNOW_KEY}.txt`. The same value is also available at `https://getfactorycover.com/indexnow-key.txt`. Confirm the root file returns only the key before submitting URLs.

### First full submission

IndexNow is meant for new or changed URLs. A first full sitemap submission is appropriate for this new domain. Later runs should cover URLs that actually changed. The nightly NHTSA data refresh already redeploys Production, so this project does not ping IndexNow on every deploy.

After the Production deploy that includes the key file:

1. Set `INDEXNOW_KEY` on Vercel Production and redeploy.
2. Open `https://getfactorycover.com/{INDEXNOW_KEY}.txt` and confirm it shows the key.
3. From a checkout of this repo, run:

```bash
INDEXNOW_KEY=your-key npm run indexnow
```

The script reads `.env.local` or `.env` when those files exist, downloads `/sitemap.xml`, and POSTs the URLs to `https://api.indexnow.org/indexnow` in batches of 10,000. Use `npm run indexnow -- --dry-run` to count URLs without submitting.

You can also trigger the same full submission through the protected API after `INDEXNOW_SUBMIT_SECRET` is set:

```bash
curl -X POST https://getfactorycover.com/api/indexnow \
  -H "Authorization: Bearer $INDEXNOW_SUBMIT_SECRET"
```

A `200` or `202` response from IndexNow means the batch was received. Search engines still decide whether to crawl each URL. Keep `/sitemap.xml` in place for ongoing discovery.
