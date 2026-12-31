import test from "node:test";
import assert from "node:assert/strict";
import { BAR_SETS, barColors, daysLeft, utcDay } from "./announcementBar.js";

test("a set, own colours, and a broken value falls back to green", () => {
  assert.equal(barColors({ colors: "gold" }), BAR_SETS.gold);
  assert.equal(barColors({ colors: "nope" }), BAR_SETS.green);
  assert.deepEqual(barColors({ colors: "own", own_bg: "#000000", own_text: "red;x", own_strong: "#ffffff" }), {
    bg: "#000000",
    text: BAR_SETS.green.text,
    strong: "#ffffff",
  });
});

test("days left: the last day counts, then nothing", () => {
  assert.equal(daysLeft("2027-01-07", "2026-12-31"), "8 days left");
  assert.equal(daysLeft("2027-01-07", "2027-01-07"), "Last day");
  assert.equal(daysLeft("2027-01-07", "2027-01-08"), "");
  assert.equal(daysLeft(null, "2027-01-08"), "");
  assert.equal(utcDay(new Date("2026-12-31T23:59:59Z")), "2026-12-31");
});
