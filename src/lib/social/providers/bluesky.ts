import { blueskyConfig } from "../config";
import type { ChannelPost } from "../types";
import type { ProviderResult, SocialProvider } from "./types";

export function createBlueskyProvider(): SocialProvider | null {
  const config = blueskyConfig();
  if (!config) return null;
  return {
    id: "bluesky",
    async post(item: ChannelPost): Promise<ProviderResult> {
      const sessionResponse = await fetch(`${config.service.replace(/\/+$/, "")}/xrpc/com.atproto.server.createSession`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: config.handle, password: config.appPassword }),
      });
      if (!sessionResponse.ok) {
        return { ok: false, error: `Bluesky session failed with HTTP ${sessionResponse.status}` };
      }
      const session = (await sessionResponse.json()) as { accessJwt?: string; did?: string };
      if (!session.accessJwt || !session.did) {
        return { ok: false, error: "Bluesky session response was missing a token." };
      }
      const record = {
        $type: "app.bsky.feed.post",
        text: item.text,
        createdAt: new Date().toISOString(),
        facets: item.blueskyFacets || [],
      };
      const postResponse = await fetch(`${config.service.replace(/\/+$/, "")}/xrpc/com.atproto.repo.createRecord`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.accessJwt}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          repo: session.did,
          collection: "app.bsky.feed.post",
          record,
        }),
      });
      if (!postResponse.ok) {
        return { ok: false, error: `Bluesky post failed with HTTP ${postResponse.status}` };
      }
      const payload = (await postResponse.json()) as { uri?: string };
      return { ok: true, remoteId: payload.uri };
    },
  };
}
