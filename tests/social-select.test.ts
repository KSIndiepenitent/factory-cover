import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isMinorRecall, qualifies, selectForChannel } from "../src/lib/social/select";
import type { SocialCandidate } from "../src/lib/social/types";

function candidate(partial: Partial<SocialCandidate> & { id: string; component: string }): SocialCandidate {
  return {
    vertical: partial.vertical || "car",
    recall: {
      id: partial.id,
      mfrCampaign: "",
      component: partial.component,
      date: partial.recall?.date || "2026-12-20",
      defect: partial.recall?.defect || `${partial.component} defect on this vehicle.`,
      consequence: partial.recall?.consequence || "",
      remedy: partial.recall?.remedy || "",
      notes: "",
      doNotDrive: partial.recall?.doNotDrive || false,
      parkOutside: partial.recall?.parkOutside || false,
      url: "https://www.nhtsa.gov/recalls",
      vehicleCount: 1,
    },
    page: partial.page || {
      vertical: partial.vertical || "car",
      path: "/vehicle/2020/honda/civic",
      year: 2020,
      make: "Honda",
      model: "Civic",
      makeSlug: "honda",
      modelSlug: "civic",
      records: 8,
      popularity: 1200,
    },
  };
}

describe("social selection", () => {
  it("skips label and minor recalls", () => {
    const label = candidate({ id: "26V001000", component: "EQUIPMENT:OTHER:LABELS" });
    assert.equal(isMinorRecall(label), true);
    assert.equal(qualifies(label), false);
  });

  it("prioritizes do-not-drive over ordinary component recalls", () => {
    const brakes = candidate({ id: "26V100000", component: "SERVICE BRAKES" });
    const urgent = candidate({
      id: "26V200000",
      component: "ELECTRICAL SYSTEM",
      recall: {
        id: "26V200000",
        mfrCampaign: "",
        component: "ELECTRICAL SYSTEM",
        date: "2026-12-01",
        defect: "A wiring fault can stall the vehicle.",
        consequence: "",
        remedy: "",
        notes: "",
        doNotDrive: true,
        parkOutside: false,
        url: "",
        vehicleCount: 1,
      },
    });
    const picked = selectForChannel({
      candidates: [brakes, urgent],
      alreadyPosted: new Set(),
      limit: 1,
      reserveEvery: 0,
    });
    assert.equal(picked[0]?.recall.id, "26V200000");
  });

  it("reserves a slot for RV or powersports after consecutive car posts", () => {
    const car = candidate({ id: "26V300000", component: "SERVICE BRAKES, HYDRAULIC" });
    const rv = candidate({
      id: "26V400000",
      component: "SERVICE BRAKES",
      vertical: "rv",
      page: {
        vertical: "rv",
        path: "/rv/vehicle/2022/winnebago/view",
        year: 2022,
        make: "Winnebago",
        model: "View",
        makeSlug: "winnebago",
        modelSlug: "view",
        records: 7,
        popularity: 7,
      },
    });
    const picked = selectForChannel({
      candidates: [car, rv],
      alreadyPosted: new Set(),
      lastVerticals: ["car", "car"],
      limit: 1,
      reserveEvery: 3,
    });
    assert.equal(picked[0]?.vertical, "rv");
  });

  it("does not select a campaign that was already posted", () => {
    const first = candidate({ id: "26V500000", component: "STEERING" });
    const second = candidate({ id: "26V600000", component: "AIR BAGS" });
    const picked = selectForChannel({
      candidates: [first, second],
      alreadyPosted: new Set(["26V500000"]),
      limit: 1,
      reserveEvery: 0,
    });
    assert.equal(picked[0]?.recall.id, "26V600000");
  });
});
