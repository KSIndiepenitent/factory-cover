import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { graphemeLength, hasDash, hasHype, utf8Length } from "../src/lib/social/text";
import { CHANNEL_LIMITS, renderChannelPost } from "../src/lib/social/templates";
import type { SocialCandidate } from "../src/lib/social/types";

const candidate: SocialCandidate = {
  vertical: "car",
  recall: {
    id: "26V844000",
    mfrCampaign: "SC391",
    component: "ELECTRICAL SYSTEM:SOFTWARE",
    date: "2026-12-23",
    defect:
      "Kia America, Inc. (Kia) is recalling certain 2024 Telluride and 2024-2025 Soul vehicles. The instrument panel may fail to display the speedometer, tire pressure, and other safety system warning lights.",
    consequence: "An instrument panel that fails to display critical safety information increases the risk of a crash.",
    remedy: "Dealers will update the instrument panel software, free of charge.",
    notes: "",
    doNotDrive: false,
    parkOutside: false,
    url: "https://www.nhtsa.gov/recalls?nhtsaId=26V844000",
    vehicleCount: 12,
  },
  page: {
    vertical: "car",
    path: "/vehicle/2024/kia/telluride",
    year: 2024,
    make: "Kia",
    model: "Telluride",
    makeSlug: "kia",
    modelSlug: "telluride",
    records: 9,
    popularity: 4000,
  },
};

describe("social templates", () => {
  it("keeps Bluesky posts within 300 graphemes and adds a link facet", () => {
    const post = renderChannelPost("bluesky", candidate, "https://getfactorycover.com");
    assert.ok(graphemeLength(post.text) <= CHANNEL_LIMITS.bluesky);
    assert.equal(hasDash(post.text), false);
    assert.equal(hasHype(post.text), false);
    assert.match(post.text, /https:\/\/getfactorycover.com\/vehicle\/2024\/kia\/telluride/);
    assert.ok(post.blueskyFacets && post.blueskyFacets.length === 1);
    assert.equal(post.blueskyFacets?.[0]?.features[0]?.uri, post.url);
    assert.match(post.text, /instrument panel may fail/);
    assert.match(post.text, /free of charge/);
  });

  it("keeps Threads posts within 500 UTF-8 bytes", () => {
    const post = renderChannelPost("threads", candidate, "https://getfactorycover.com");
    assert.ok(utf8Length(post.text) <= CHANNEL_LIMITS.threads);
    assert.equal(hasDash(post.text), false);
  });

  it("keeps Pinterest title and description within API limits", () => {
    const post = renderChannelPost("pinterest", candidate, "https://getfactorycover.com");
    assert.ok((post.title || "").length <= CHANNEL_LIMITS.pinterestTitle);
    assert.ok((post.description || "").length <= CHANNEL_LIMITS.pinterestDescription);
    assert.equal(hasDash(post.title || ""), false);
    assert.equal(hasDash(post.description || ""), false);
  });

  it("does not claim a free repair when the remedy is still under development", () => {
    const pending: SocialCandidate = {
      ...candidate,
      recall: {
        ...candidate.recall,
        remedy: "The remedy is currently under development. Owner letters will follow.",
      },
    };
    const post = renderChannelPost("facebook", pending, "https://getfactorycover.com");
    assert.doesNotMatch(post.text, /free of charge/i);
    assert.match(post.text, /under development/);
  });

  it("strips em dashes and en dashes from filled templates", () => {
    const dashed: SocialCandidate = {
      ...candidate,
      recall: {
        ...candidate.recall,
        defect: "The latch may open — and the door can unlatch – while driving.",
        remedy: "Dealers will inspect the latch.",
      },
    };
    const post = renderChannelPost("facebook", dashed, "https://getfactorycover.com");
    assert.equal(hasDash(post.text), false);
  });
});
