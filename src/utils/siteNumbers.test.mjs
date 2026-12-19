import test from "node:test";
import assert from "node:assert/strict";
import { siteNumbers } from "./siteNumbers.js";
import { EXTENSION_DOWNLOAD_BASELINE, START_NUMBERS as START } from "./constants.js";

const values = (input) => siteNumbers(input).map((c) => c.value);
const { models, extension } = START.counted;

test("on the start day the totals are exactly the start numbers", () => {
  const stats = { newMembers: 0, newPaidMembers: 0, modelDownloads: models };
  assert.deepEqual(values({ extensionCount: extension, stats }), [EXTENSION_DOWNLOAD_BASELINE + extension, START.members, START.paidMembers, START.downloads]);
});

test("new members, payers and downloads are added on top", () => {
  const stats = { newMembers: 12, newPaidMembers: 3, modelDownloads: models + 40 };
  assert.deepEqual(values({ extensionCount: extension + 5, stats }), [EXTENSION_DOWNLOAD_BASELINE + extension + 5, START.members + 12, START.paidMembers + 3, START.downloads + 45]);
});

test("missing, odd or shrunken counts never push a total below its start", () => {
  const start = [EXTENSION_DOWNLOAD_BASELINE, START.members, START.paidMembers, START.downloads];
  assert.deepEqual(values({ extensionCount: undefined, stats: null }), start);
  assert.deepEqual(values({ extensionCount: "abc", stats: { newMembers: "x", newPaidMembers: -4, modelDownloads: models - 100 } }), start);
});
