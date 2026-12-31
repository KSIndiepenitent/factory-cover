# Social posting

Factory Cover can post at most one qualifying recall per day per free channel: Bluesky, Threads, Facebook Page, and Pinterest. X is not included. The provider interface is ready for an X adapter later.

The scheduled job is `GET /api/cron/social`. Vercel Cron calls it on Production. The route refuses requests unless `Authorization: Bearer $CRON_SECRET` matches. Hobby plans allow each cron once per day.

`SOCIAL_DRY_RUN` defaults to on. In that mode the job logs the posts and does not call any social API. `SOCIAL_KILL_SWITCH=1` stops the job entirely.

Each channel stays disabled until its own env vars are present.

## Durable state

The repo has no database. Live posting stores the lock, pending records, per-channel sent log, and the refreshed Threads token in **Upstash Redis over the HTTP REST API**.

That choice is free, needs no extra Node driver, and supports `SET key value NX EX` so two overlapping cron runs cannot both post. Vercel Blob is simpler to attach, but it has no atomic lock. Cloudflare D1 would also work, and it would add a second vendor for a site that already runs on Vercel.

Create a free Upstash Redis database, or add Upstash from the Vercel Marketplace. Either set of names works:

- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`
- `KV_REST_API_URL` and `KV_REST_API_TOKEN`

Preview with `npm run social:preview`. That command does not need Redis and does not post.

## Environment variables

Set these on Vercel Production. Do not commit values.

| Variable | Required for | Notes |
| --- | --- | --- |
| `CRON_SECRET` | Cron route | Random string, at least 16 characters. Vercel sends it as a Bearer token. |
| `SOCIAL_DRY_RUN` | Safety | Defaults to on. Set to `0` only after a dry run looks right. |
| `SOCIAL_KILL_SWITCH` | Safety | Set to `1` to stop posting without removing tokens. |
| `SOCIAL_POSTS_PER_CHANNEL` | Optional | Default `1`. Maximum `5`. Hobby cron still runs once per day. |
| `SOCIAL_RESERVE_RV_PS_EVERY` | Optional | Default `3`. After two car posts, the next pick prefers an RV or powersports recall when one qualifies. |
| `UPSTASH_REDIS_REST_URL` | Live posting | Or `KV_REST_API_URL`. |
| `UPSTASH_REDIS_REST_TOKEN` | Live posting | Or `KV_REST_API_TOKEN`. |
| `BLUESKY_HANDLE` | Bluesky | Example: `factorycover.bsky.social`. |
| `BLUESKY_APP_PASSWORD` | Bluesky | App password, not the account password. |
| `BLUESKY_SERVICE` | Optional | Defaults to `https://bsky.social`. |
| `THREADS_USER_ID` | Threads | Numeric Threads user id. |
| `THREADS_ACCESS_TOKEN` | Threads | Long-lived token. The job refreshes it and stores the new value in Redis. |
| `FACEBOOK_PAGE_ID` | Facebook | Page id. |
| `FACEBOOK_PAGE_ACCESS_TOKEN` | Facebook | Page access token with `pages_manage_posts`. |
| `FACEBOOK_GRAPH_VERSION` | Optional | Defaults to `v21.0`. |
| `PINTEREST_ACCESS_TOKEN` | Pinterest API | Token with `pins:write` and `boards:read`. |
| `PINTEREST_BOARD_ID` | Pinterest API | Numeric board id. |
| `NEXT_PUBLIC_SITE_URL` | Optional | Defaults to `https://getfactorycover.com`. |

## Setup checklist

### Shared

1. Merge is a separate owner decision. After Production has this code, set `CRON_SECRET`.
2. Create the Upstash Redis database and set the REST URL and token.
3. Leave `SOCIAL_DRY_RUN` unset or `1`. Trigger the cron once, or wait for the daily run, and read the function logs.
4. Run `npm run social:preview` locally to see the next posts.

### Bluesky

1. Create or use the Factory Cover Bluesky account.
2. Open Settings, Privacy and Security, App Passwords, and create a password.
3. Set `BLUESKY_HANDLE` and `BLUESKY_APP_PASSWORD`.

### Threads

1. Create a Meta app with the Threads use case.
2. Add the Factory Cover Threads account as a tester until the app is approved for `threads_content_publish`.
3. Generate a short-lived user token with `threads_basic` and `threads_content_publish`.
4. Exchange it for a long-lived token: `GET https://graph.threads.com/access_token?grant_type=th_exchange_token&client_secret=APP_SECRET&access_token=SHORT_LIVED_TOKEN`.
5. Set `THREADS_USER_ID` and `THREADS_ACCESS_TOKEN`. The daily job refreshes the token before the 60-day expiry and writes the new token to Redis. Keep the account public so the permission grant can renew.

### Facebook Page

1. Create or use the Factory Cover Facebook Page.
2. Create a Meta app, add Facebook Login, and generate a long-lived Page access token with `pages_manage_posts` and `pages_read_engagement`.
3. Set `FACEBOOK_PAGE_ID` and `FACEBOOK_PAGE_ACCESS_TOKEN`.

### Pinterest

Two free options work. Use one or both.

**API pins**

1. Create a Pinterest business account and claim `getfactorycover.com`.
2. Create a developer app and generate an access token with `pins:write` and `boards:read`.
3. Copy the numeric board id.
4. Set `PINTEREST_ACCESS_TOKEN` and `PINTEREST_BOARD_ID`. Pins use the generated vehicle preview image.

**RSS auto-publish**

1. Claim the website in Pinterest.
2. In the business account, open Create Pins in bulk, then Connect RSS feed.
3. Use `https://getfactorycover.com/pinterest.xml` and choose the board.
4. That feed lists curated recalls, links Factory Cover pages, and includes image enclosures.

## Selection rules

The job reads the site recall files and maps each NHTSA campaign to the strongest indexable vehicle page through `recallIds`. Thin noindex pages are skipped.

A recall qualifies when it is not a label or other minor filing, and it is do-not-drive, park-outside, or about fire, brakes, steering, airbags, fuel, or wheels. Popular models get a small boost from complaint counts on car pages. Each campaign posts once per channel. If nothing qualifies, that channel skips the day.

Templates use NHTSA facts only. A free repair is mentioned only when the remedy text says the work is free of charge. Posts stay in a plain voice, avoid em dashes and en dashes, use at most one hashtag, and never present the account as NHTSA.
