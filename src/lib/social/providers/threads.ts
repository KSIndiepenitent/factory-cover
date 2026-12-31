import { threadsConfig } from "../config";
import type { SocialStateSnapshot } from "../types";
import type { ChannelPost } from "../types";
import type { ProviderResult, SocialProvider } from "./types";

const THREADS_HOST = "https://graph.threads.com/v1.0";
const REFRESH_WINDOW_MS = 10 * 24 * 60 * 60 * 1000;

type TokenState = NonNullable<SocialStateSnapshot["threadsToken"]>;

async function refreshThreadsToken(accessToken: string): Promise<TokenState | null> {
  const url = new URL("https://graph.threads.com/refresh_access_token");
  url.searchParams.set("grant_type", "th_refresh_token");
  url.searchParams.set("access_token", accessToken);
  const response = await fetch(url);
  if (!response.ok) return null;
  const payload = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!payload.access_token) return null;
  const now = Date.now();
  return {
    accessToken: payload.access_token,
    refreshedAt: now,
    expiresAt: now + (payload.expires_in || 60 * 24 * 60 * 60) * 1000,
  };
}

export async function ensureThreadsToken(state: SocialStateSnapshot): Promise<{
  state: SocialStateSnapshot;
  accessToken: string | null;
}> {
  const config = threadsConfig();
  if (!config) return { state, accessToken: null };
  const current = state.threadsToken || {
    accessToken: config.accessToken,
    refreshedAt: Date.now(),
    expiresAt: Date.now() + 60 * 24 * 60 * 60 * 1000,
  };
  const ageMs = Date.now() - current.refreshedAt;
  const remaining = current.expiresAt - Date.now();
  if (ageMs >= 24 * 60 * 60 * 1000 && remaining <= REFRESH_WINDOW_MS) {
    const refreshed = await refreshThreadsToken(current.accessToken);
    if (refreshed) {
      return { state: { ...state, threadsToken: refreshed }, accessToken: refreshed.accessToken };
    }
  }
  return { state: { ...state, threadsToken: current }, accessToken: current.accessToken };
}

export function createThreadsProvider(getToken: () => string | null): SocialProvider | null {
  const config = threadsConfig();
  if (!config) return null;
  return {
    id: "threads",
    async post(item: ChannelPost): Promise<ProviderResult> {
      const accessToken = getToken();
      if (!accessToken) return { ok: false, error: "Threads access token is missing." };
      const createBody = new URLSearchParams({
        media_type: "TEXT",
        text: item.text,
        link_attachment: item.url,
        access_token: accessToken,
      });
      const created = await fetch(`${THREADS_HOST}/${config.userId}/threads`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: createBody,
      });
      const createdPayload = (await created.json()) as { id?: string; error?: { message?: string } };
      if (!created.ok || !createdPayload.id) {
        return { ok: false, error: createdPayload.error?.message || `Threads container failed with HTTP ${created.status}` };
      }

      for (let attempt = 0; attempt < 6; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, attempt === 0 ? 2000 : 5000));
        const statusResponse = await fetch(
          `${THREADS_HOST}/${createdPayload.id}?fields=status,error_message&access_token=${encodeURIComponent(accessToken)}`,
        );
        const statusPayload = (await statusResponse.json()) as { status?: string; error_message?: string };
        if (statusPayload.status === "FINISHED" || statusPayload.status === "PUBLISHED") break;
        if (statusPayload.status === "ERROR") {
          return { ok: false, error: statusPayload.error_message || "Threads container entered ERROR." };
        }
      }

      const publishBody = new URLSearchParams({
        creation_id: createdPayload.id,
        access_token: accessToken,
      });
      const published = await fetch(`${THREADS_HOST}/${config.userId}/threads_publish`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: publishBody,
      });
      const publishedPayload = (await published.json()) as { id?: string; error?: { message?: string } };
      if (!published.ok || !publishedPayload.id) {
        return { ok: false, error: publishedPayload.error?.message || `Threads publish failed with HTTP ${published.status}` };
      }
      return { ok: true, remoteId: publishedPayload.id };
    },
  };
}
