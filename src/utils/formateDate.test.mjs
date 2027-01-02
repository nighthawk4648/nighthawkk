import test from "node:test";
import assert from "node:assert/strict";

process.env.TZ = "America/Los_Angeles";
const { formatDate } = await import("./formateDate.js");

test("a date reads the same in every time zone", () => {
  assert.equal(formatDate("2026-12-24T01:00:00.000Z"), "December 24, 2026");
  assert.equal(formatDate("nonsense"), "N/A");
});
