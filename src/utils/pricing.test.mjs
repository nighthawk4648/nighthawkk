import test from "node:test";
import assert from "node:assert/strict";
import { PLANS, halfPrice, nextCheckDelay, planName, yearlyPrice, yearlyFullPrice } from "./pricing.js";

test("yearly bills 10 months for 12", () => {
  assert.equal(yearlyFullPrice(3), 36);
  assert.equal(yearlyPrice(3), 30);
  assert.deepEqual(PLANS.map((p) => [p.monthly, yearlyPrice(p.monthly)]), [[3, 30], [5, 50], [30, 300]]);
});

test("the sale halves every price", () => {
  assert.deepEqual(PLANS.map((p) => [halfPrice(p.monthly), halfPrice(yearlyPrice(p.monthly))]), [["1.50", "15"], ["2.50", "25"], ["15", "150"]]);
});

test("PRO is the only most popular plan", () => {
  assert.deepEqual(PLANS.filter((p) => p.popular).map((p) => p.id), ["pro"]);
});

test("plan ids are the names the server knows", () => {
  assert.deepEqual(PLANS.map((p) => p.id), ["early_access", "pro", "sponsor"]);
  assert.equal(planName("pro"), "Sketch shaper PRO");
});

test("after paying, the page asks quickly for a minute, then slower, then stops after 5 minutes", () => {
  assert.equal(nextCheckDelay(0), 2000);
  assert.equal(nextCheckDelay(59_999), 2000);
  assert.equal(nextCheckDelay(60_000), 5000);
  assert.equal(nextCheckDelay(299_999), 5000);
  assert.equal(nextCheckDelay(300_000), null);
});
