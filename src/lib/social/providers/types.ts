import type { ChannelPost } from "../types";

export type ProviderResult = {
  ok: boolean;
  remoteId?: string;
  error?: string;
};

export type SocialProvider = {
  id: ChannelPost["channel"] | "x";
  post: (item: ChannelPost) => Promise<ProviderResult>;
};
