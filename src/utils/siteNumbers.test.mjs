import test from "node:test";
import assert from "node:assert/strict";
import { siteNumbers } from "./siteNumbers.js";
import { EXTENSION_DOWNLOAD_BASELINE } from "./constants.js";

const stats = { members: 1200, paidMembers: 30, modelDownloads: 5000 };

test("all stats present: four cells in order, total adds the extension downloads", () => {
  const ext = EXTENSION_DOWNLOAD_BASELINE + 10;
  assert.deepEqual(siteNumbers({ extensionCount: 10, stats }), [
    { key: "extension", value: ext, label: "SketchUp extension downloads" },
    { key: "members", value: 1200, label: "registered members" },
    { key: "paid", value: 30, label: "paid members" },
    { key: "total", value: 5000 + ext, label: "total downloaded" },
  ]);
});

test("no stats: only the extension cell remains", () => {
  const cells = siteNumbers({ extensionCount: 10, stats: null });
  assert.deepEqual(cells.map((c) => c.key), ["extension"]);
});

test("a zero or non-numeric stat is left out", () => {
  const cells = siteNumbers({ extensionCount: 0, stats: { members: 0, paidMembers: "30", modelDownloads: 5000 } });
  assert.deepEqual(cells.map((c) => c.key), ["extension", "total"]);
});

test("a non-numeric extensionCount counts as 0", () => {
  assert.equal(siteNumbers({ extensionCount: undefined, stats: null })[0].value, EXTENSION_DOWNLOAD_BASELINE);
  assert.equal(siteNumbers({ extensionCount: "abc", stats: null })[0].value, EXTENSION_DOWNLOAD_BASELINE);
});
