import type { RecallPageMatch, RecallVertical } from "../recall-pages";

export type { RecallVertical };
import type { CarRecall, VerticalRecall } from "../types";

export const SOCIAL_CHANNELS = ["bluesky", "threads", "facebook", "pinterest"] as const;
export type SocialChannel = (typeof SOCIAL_CHANNELS)[number];

/** Reserved so an X provider can plug into the same runner later. */
export type FutureChannel = SocialChannel | "x";

export type RecallFacts = CarRecall | VerticalRecall;

export type SocialCandidate = {
  vertical: RecallVertical;
  recall: RecallFacts;
  page: RecallPageMatch;
};

export type ChannelPost = {
  channel: SocialChannel;
  campaignId: string;
  vertical: RecallVertical;
  url: string;
  imageUrl: string;
  text: string;
  title?: string;
  description?: string;
  blueskyFacets?: BlueskyFacet[];
};

export type BlueskyFacet = {
  index: { byteStart: number; byteEnd: number };
  features: { $type: "app.bsky.richtext.facet#link"; uri: string }[];
};

export type SentRecord = {
  campaignId: string;
  channel: SocialChannel;
  vertical: RecallVertical;
  postedAt: string;
  url: string;
  remoteId?: string;
  dryRun: boolean;
};

export type PendingRecord = {
  campaignId: string;
  channel: SocialChannel;
  startedAt: string;
  url: string;
};

export type ChannelHistory = {
  lastVerticals: RecallVertical[];
};

export type SocialStateSnapshot = {
  sent: Record<string, SentRecord>;
  pending: Record<string, PendingRecord>;
  history: Partial<Record<SocialChannel, ChannelHistory>>;
  threadsToken?: { accessToken: string; expiresAt: number; refreshedAt: number };
};
