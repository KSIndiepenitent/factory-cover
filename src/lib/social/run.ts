import { configuredSiteUrl } from "../site";
import { loadSocialCandidates } from "./catalog";
import {
  channelConfigured,
  enabledChannels,
  postsPerChannel,
  socialDryRun,
  socialKillSwitchOn,
} from "./config";
import { createThreadsProvider, ensureThreadsToken } from "./providers/threads";
import { createBlueskyProvider } from "./providers/bluesky";
import { createFacebookProvider } from "./providers/facebook";
import { createPinterestProvider } from "./providers/pinterest";
import type { SocialProvider } from "./providers/types";
import { selectForChannel } from "./select";
import {
  alreadyPostedIds,
  clearPending,
  createMemoryStore,
  createSocialStore,
  markPending,
  markSent,
  type SocialStore,
} from "./store";
import { renderChannelPost } from "./templates";
import { SOCIAL_CHANNELS, type ChannelPost, type SocialChannel, type SocialStateSnapshot } from "./types";

export type ChannelRunResult = {
  channel: SocialChannel;
  skipped?: string;
  posts: ChannelPost[];
  results: { campaignId: string; ok: boolean; dryRun: boolean; remoteId?: string; error?: string }[];
};

export type SocialRunResult = {
  dryRun: boolean;
  killSwitch: boolean;
  locked: boolean;
  store: "redis" | "memory" | "none";
  channels: ChannelRunResult[];
};

function siteUrl(): string {
  return configuredSiteUrl() || "https://getfactorycover.com";
}

function providersFor(getThreadsToken: () => string | null): SocialProvider[] {
  return [
    createBlueskyProvider(),
    createThreadsProvider(getThreadsToken),
    createFacebookProvider(),
    createPinterestProvider(),
  ].filter((item): item is SocialProvider => Boolean(item));
}

export function previewPosts(limit = 3): Record<SocialChannel, ChannelPost[]> {
  const site = siteUrl();
  const candidates = loadSocialCandidates();
  const out = {} as Record<SocialChannel, ChannelPost[]>;
  for (const channel of SOCIAL_CHANNELS) {
    const picked = selectForChannel({
      candidates,
      alreadyPosted: new Set(),
      lastVerticals: [],
      limit,
    });
    out[channel] = picked.map((candidate) => renderChannelPost(channel, candidate, site));
  }
  return out;
}

export async function runSocialPoster(options?: {
  store?: SocialStore | null;
  dryRun?: boolean;
  channels?: SocialChannel[];
}): Promise<SocialRunResult> {
  const dryRun = options?.dryRun ?? socialDryRun();
  const killSwitch = socialKillSwitchOn();
  if (killSwitch) {
    return { dryRun, killSwitch, locked: false, store: "none", channels: [] };
  }

  const redisStore = options?.store === undefined ? createSocialStore() : options.store;
  if (!dryRun && !redisStore) {
    throw new Error("Live social posting needs Upstash Redis. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.");
  }
  const store = redisStore || createMemoryStore();
  const storeKind = redisStore ? "redis" : "memory";
  const lockToken = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const locked = await store.acquireLock(lockToken, 120);
  if (!locked) {
    return { dryRun, killSwitch, locked: false, store: storeKind, channels: [] };
  }

  try {
    let state = await store.load();
    let threadsToken: string | null = null;
    if (!dryRun && channelConfigured("threads")) {
      const refreshed = await ensureThreadsToken(state);
      state = refreshed.state;
      threadsToken = refreshed.accessToken;
      await store.save(state);
    }

    const wanted = options?.channels || (dryRun ? [...SOCIAL_CHANNELS] : enabledChannels());
    const providers = new Map(providersFor(() => threadsToken).map((provider) => [provider.id, provider]));
    const candidates = loadSocialCandidates();
    const site = siteUrl();
    const channels: ChannelRunResult[] = [];

    for (const channel of wanted) {
      if (!dryRun && !channelConfigured(channel)) {
        channels.push({ channel, skipped: "Channel env vars are not set.", posts: [], results: [] });
        continue;
      }
      const picked = selectForChannel({
        candidates,
        alreadyPosted: alreadyPostedIds(state, channel),
        lastVerticals: state.history[channel]?.lastVerticals || [],
        limit: postsPerChannel(),
      });
      if (!picked.length) {
        channels.push({ channel, skipped: "Nothing qualified today.", posts: [], results: [] });
        continue;
      }
      const posts = picked.map((candidate) => renderChannelPost(channel, candidate, site));
      const results: ChannelRunResult["results"] = [];
      for (const post of posts) {
        if (dryRun) {
          console.log(`[social dry-run] ${channel} ${post.campaignId} ${post.url}\n${post.text}`);
          results.push({ campaignId: post.campaignId, ok: true, dryRun: true });
          continue;
        }
        const provider = providers.get(channel);
        if (!provider) {
          results.push({ campaignId: post.campaignId, ok: false, dryRun: false, error: "Provider is disabled." });
          continue;
        }
        state = markPending(state, {
          campaignId: post.campaignId,
          channel,
          startedAt: new Date().toISOString(),
          url: post.url,
        });
        await store.save(state);
        const posted = await provider.post(post);
        if (posted.ok) {
          state = markSent(state, {
            campaignId: post.campaignId,
            channel,
            vertical: post.vertical,
            postedAt: new Date().toISOString(),
            url: post.url,
            remoteId: posted.remoteId,
            dryRun: false,
          });
        } else {
          state = clearPending(state, channel, post.campaignId);
        }
        await store.save(state);
        results.push({
          campaignId: post.campaignId,
          ok: posted.ok,
          dryRun: false,
          remoteId: posted.remoteId,
          error: posted.error,
        });
      }
      channels.push({ channel, posts, results });
    }

    return { dryRun, killSwitch, locked: true, store: storeKind, channels };
  } finally {
    await store.releaseLock(lockToken);
  }
}

export function emptyPreviewState(): SocialStateSnapshot {
  return { sent: {}, pending: {}, history: {} };
}
