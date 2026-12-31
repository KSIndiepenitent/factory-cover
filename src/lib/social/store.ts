import { redisRestConfig } from "./config";
import type { ChannelHistory, PendingRecord, SentRecord, SocialChannel, SocialStateSnapshot } from "./types";

const PREFIX = "factory-cover:social:";
const LOCK_KEY = `${PREFIX}lock`;
const STATE_KEY = `${PREFIX}state`;

export type SocialStore = {
  acquireLock: (token: string, ttlSeconds: number) => Promise<boolean>;
  releaseLock: (token: string) => Promise<void>;
  load: () => Promise<SocialStateSnapshot>;
  save: (state: SocialStateSnapshot) => Promise<void>;
};

function emptyState(): SocialStateSnapshot {
  return { sent: {}, pending: {}, history: {} };
}

export function sentKey(channel: SocialChannel, campaignId: string): string {
  return `${channel}:${campaignId}`;
}

export function createMemoryStore(initial?: SocialStateSnapshot): SocialStore {
  let state = initial ? structuredClone(initial) : emptyState();
  let lock: { token: string; expires: number } | null = null;
  return {
    async acquireLock(token, ttlSeconds) {
      const now = Date.now();
      if (lock && lock.expires > now) return false;
      lock = { token, expires: now + ttlSeconds * 1000 };
      return true;
    },
    async releaseLock(token) {
      if (lock?.token === token) lock = null;
    },
    async load() {
      return structuredClone(state);
    },
    async save(next) {
      state = structuredClone(next);
    },
  };
}

async function redisCommand(url: string, token: string, command: (string | number)[]): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) {
    throw new Error(`Upstash Redis request failed with HTTP ${response.status}`);
  }
  const payload = (await response.json()) as { result?: unknown; error?: string };
  if (payload.error) throw new Error(payload.error);
  return payload.result;
}

export function createRedisStore(url: string, token: string): SocialStore {
  return {
    async acquireLock(lockToken, ttlSeconds) {
      const result = await redisCommand(url, token, ["SET", LOCK_KEY, lockToken, "NX", "EX", ttlSeconds]);
      return result === "OK";
    },
    async releaseLock(lockToken) {
      const current = await redisCommand(url, token, ["GET", LOCK_KEY]);
      if (current === lockToken) {
        await redisCommand(url, token, ["DEL", LOCK_KEY]);
      }
    },
    async load() {
      const raw = await redisCommand(url, token, ["GET", STATE_KEY]);
      if (!raw || typeof raw !== "string") return emptyState();
      try {
        const parsed = JSON.parse(raw) as SocialStateSnapshot;
        return {
          sent: parsed.sent || {},
          pending: parsed.pending || {},
          history: parsed.history || {},
          threadsToken: parsed.threadsToken,
        };
      } catch {
        return emptyState();
      }
    },
    async save(state) {
      await redisCommand(url, token, ["SET", STATE_KEY, JSON.stringify(state)]);
    },
  };
}

export function createSocialStore(): SocialStore | null {
  const redis = redisRestConfig();
  if (!redis) return null;
  return createRedisStore(redis.url, redis.token);
}

export function alreadyPostedIds(state: SocialStateSnapshot, channel: SocialChannel): Set<string> {
  const ids = new Set<string>();
  for (const record of Object.values(state.sent)) {
    if (record.channel === channel) ids.add(record.campaignId);
  }
  for (const record of Object.values(state.pending)) {
    if (record.channel === channel) ids.add(record.campaignId);
  }
  return ids;
}

export function markPending(state: SocialStateSnapshot, record: PendingRecord): SocialStateSnapshot {
  return {
    ...state,
    pending: { ...state.pending, [sentKey(record.channel, record.campaignId)]: record },
  };
}

export function markSent(state: SocialStateSnapshot, record: SentRecord): SocialStateSnapshot {
  const key = sentKey(record.channel, record.campaignId);
  const pending = { ...state.pending };
  delete pending[key];
  const history: ChannelHistory = state.history[record.channel] || { lastVerticals: [] };
  return {
    ...state,
    pending,
    sent: { ...state.sent, [key]: record },
    history: {
      ...state.history,
      [record.channel]: {
        lastVerticals: [...history.lastVerticals, record.vertical].slice(-14),
      },
    },
  };
}

export function clearPending(state: SocialStateSnapshot, channel: SocialChannel, campaignId: string): SocialStateSnapshot {
  const pending = { ...state.pending };
  delete pending[sentKey(channel, campaignId)];
  return { ...state, pending };
}
