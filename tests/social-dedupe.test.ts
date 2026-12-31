import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { selectForChannel } from "../src/lib/social/select";
import {
  alreadyPostedIds,
  createMemoryStore,
  markPending,
  markSent,
} from "../src/lib/social/store";
import type { SocialCandidate } from "../src/lib/social/types";

function brakes(id: string): SocialCandidate {
  return {
    vertical: "car",
    recall: {
      id,
      mfrCampaign: "",
      component: "SERVICE BRAKES",
      date: "2026-12-20",
      defect: "Brake fluid may leak.",
      consequence: "",
      remedy: "",
      notes: "",
      doNotDrive: false,
      parkOutside: false,
      url: "",
      vehicleCount: 1,
    },
    page: {
      vertical: "car",
      path: "/vehicle/2018/ford/f-150",
      year: 2018,
      make: "Ford",
      model: "F-150",
      makeSlug: "ford",
      modelSlug: "f-150",
      records: 12,
      popularity: 9000,
    },
  };
}

describe("social dedupe and lock", () => {
  it("treats pending and sent campaigns as already posted", async () => {
    const store = createMemoryStore();
    let state = await store.load();
    state = markPending(state, {
      campaignId: "26V700000",
      channel: "bluesky",
      startedAt: "2026-12-31T00:00:00Z",
      url: "https://getfactorycover.com/vehicle/2018/ford/f-150",
    });
    state = markSent(state, {
      campaignId: "26V800000",
      channel: "bluesky",
      vertical: "car",
      postedAt: "2026-12-30T00:00:00Z",
      url: "https://getfactorycover.com/vehicle/2018/ford/f-150",
      dryRun: false,
    });
    await store.save(state);
    const loaded = await store.load();
    const posted = alreadyPostedIds(loaded, "bluesky");
    assert.equal(posted.has("26V700000"), true);
    assert.equal(posted.has("26V800000"), true);

    const picked = selectForChannel({
      candidates: [brakes("26V700000"), brakes("26V800000"), brakes("26V900000")],
      alreadyPosted: posted,
      limit: 1,
      reserveEvery: 0,
    });
    assert.equal(picked[0]?.recall.id, "26V900000");
  });

  it("lets only one overlapping run hold the lock", async () => {
    const store = createMemoryStore();
    const first = await store.acquireLock("run-a", 30);
    const second = await store.acquireLock("run-b", 30);
    assert.equal(first, true);
    assert.equal(second, false);
    await store.releaseLock("run-a");
    const third = await store.acquireLock("run-b", 30);
    assert.equal(third, true);
  });
});
