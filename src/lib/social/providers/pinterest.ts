import { pinterestConfig } from "../config";
import type { ChannelPost } from "../types";
import type { ProviderResult, SocialProvider } from "./types";

export function createPinterestProvider(): SocialProvider | null {
  const config = pinterestConfig();
  if (!config) return null;
  return {
    id: "pinterest",
    async post(item: ChannelPost): Promise<ProviderResult> {
      const response = await fetch("https://api.pinterest.com/v5/pins", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          board_id: config.boardId,
          title: item.title || item.text.slice(0, 100),
          description: item.description || item.text,
          link: item.url,
          media_source: {
            source_type: "image_url",
            url: item.imageUrl,
          },
        }),
      });
      const payload = (await response.json()) as { id?: string; message?: string };
      if (!response.ok || !payload.id) {
        return { ok: false, error: payload.message || `Pinterest pin failed with HTTP ${response.status}` };
      }
      return { ok: true, remoteId: payload.id };
    },
  };
}
