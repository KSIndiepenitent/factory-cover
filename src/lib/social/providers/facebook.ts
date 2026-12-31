import { facebookConfig } from "../config";
import type { ChannelPost } from "../types";
import type { ProviderResult, SocialProvider } from "./types";

export function createFacebookProvider(): SocialProvider | null {
  const config = facebookConfig();
  if (!config) return null;
  const version = (process.env.FACEBOOK_GRAPH_VERSION || "v21.0").trim();
  return {
    id: "facebook",
    async post(item: ChannelPost): Promise<ProviderResult> {
      const body = new URLSearchParams({
        message: item.text,
        link: item.url,
        access_token: config.pageAccessToken,
      });
      const response = await fetch(`https://graph.facebook.com/${version}/${config.pageId}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      const payload = (await response.json()) as { id?: string; error?: { message?: string } };
      if (!response.ok || !payload.id) {
        return { ok: false, error: payload.error?.message || `Facebook post failed with HTTP ${response.status}` };
      }
      return { ok: true, remoteId: payload.id };
    },
  };
}
