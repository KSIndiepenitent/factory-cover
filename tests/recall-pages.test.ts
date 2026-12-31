import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getVehicle } from "../src/lib/data";
import { carIndexable, verticalIndexable } from "../src/lib/quality";
import { allLinkedRecalls, indexablePageForRecall } from "../src/lib/recall-pages";
import { getVerticalVehicle } from "../src/lib/vertical";

describe("recall to Factory Cover pages", () => {
  it("maps linked recalls only to indexable vehicle pages", () => {
    const linked = allLinkedRecalls();
    assert.ok(linked.length > 100);
    for (const item of linked.slice(0, 200)) {
      if (item.vertical === "car") {
        assert.match(item.page.path, /^\/vehicle\/\d{4}\/[^/]+\/[^/]+$/);
        const vehicle = getVehicle(String(item.page.year), item.page.makeSlug, item.page.modelSlug);
        assert.ok(vehicle);
        assert.equal(carIndexable(vehicle!), true);
        assert.ok((vehicle!.recallIds || []).includes(item.recall.id));
      } else {
        const prefix = item.vertical === "rv" ? "/rv/vehicle/" : "/powersports/vehicle/";
        assert.ok(item.page.path.startsWith(prefix));
        const vehicle = getVerticalVehicle(item.vertical, String(item.page.year), item.page.makeSlug, item.page.modelSlug);
        assert.ok(vehicle);
        assert.equal(verticalIndexable(vehicle!), true);
        assert.ok(vehicle!.recallIds.includes(item.recall.id));
      }
    }
  });

  it("does not invent a page for an unknown campaign", () => {
    assert.equal(indexablePageForRecall("car", "00V000000"), undefined);
  });
});
