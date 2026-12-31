import { SOCIAL_CHANNELS, type SocialChannel } from "./types";

function clean(value: string | undefined): string {
  return (value || "").trim();
}

function truthy(value: string | undefined, fallback: boolean): boolean {
  const raw = clean(value).toLowerCase();
  if (!raw) return fallback;
  if (["0", "false", "off", "no"].includes(raw)) return false;
  if (["1", "true", "on", "yes"].includes(raw)) return true;
  return fallback;
}

function intEnv(name: string, fallback: number, min: number, max: number): number {
  const raw = Number.parseInt(clean(process.env[name]), 10);
  if (!Number.isFinite(raw)) return fallback;
  return Math.min(max, Math.max(min, raw));
}

export function socialKillSwitchOn(): boolean {
  return truthy(process.env.SOCIAL_KILL_SWITCH, false);
}

/** Default on: log intended posts and skip every social API call. */
export function socialDryRun(): boolean {
  return truthy(process.env.SOCIAL_DRY_RUN, true);
}

export function postsPerChannel(): number {
  return intEnv("SOCIAL_POSTS_PER_CHANNEL", 1, 1, 5);
}

export function reserveRvPsEvery(): number {
  return intEnv("SOCIAL_RESERVE_RV_PS_EVERY", 3, 0, 14);
}

export function redisRestConfig(): { url: string; token: string } | null {
  const url = clean(process.env.UPSTASH_REDIS_REST_URL) || clean(process.env.KV_REST_API_URL);
  const token = clean(process.env.UPSTASH_REDIS_REST_TOKEN) || clean(process.env.KV_REST_API_TOKEN);
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function blueskyConfig(): { handle: string; appPassword: string; service: string } | null {
  const handle = clean(process.env.BLUESKY_HANDLE);
  const appPassword = clean(process.env.BLUESKY_APP_PASSWORD);
  if (!handle || !appPassword) return null;
  return {
    handle,
    appPassword,
    service: clean(process.env.BLUESKY_SERVICE) || "https://bsky.social",
  };
}

export function threadsConfig(): { userId: string; accessToken: string } | null {
  const userId = clean(process.env.THREADS_USER_ID);
  const accessToken = clean(process.env.THREADS_ACCESS_TOKEN);
  if (!userId || !accessToken) return null;
  return { userId, accessToken };
}

export function facebookConfig(): { pageId: string; pageAccessToken: string } | null {
  const pageId = clean(process.env.FACEBOOK_PAGE_ID);
  const pageAccessToken = clean(process.env.FACEBOOK_PAGE_ACCESS_TOKEN);
  if (!pageId || !pageAccessToken) return null;
  return { pageId, pageAccessToken };
}

export function pinterestConfig(): { accessToken: string; boardId: string } | null {
  const accessToken = clean(process.env.PINTEREST_ACCESS_TOKEN);
  const boardId = clean(process.env.PINTEREST_BOARD_ID);
  if (!accessToken || !boardId) return null;
  return { accessToken, boardId };
}

export function channelConfigured(channel: SocialChannel): boolean {
  if (channel === "bluesky") return Boolean(blueskyConfig());
  if (channel === "threads") return Boolean(threadsConfig());
  if (channel === "facebook") return Boolean(facebookConfig());
  return Boolean(pinterestConfig());
}

export function enabledChannels(): SocialChannel[] {
  return SOCIAL_CHANNELS.filter((channel) => channelConfigured(channel));
}

export function cronSecret(): string {
  return clean(process.env.CRON_SECRET);
}
