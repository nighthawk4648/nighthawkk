import test from "node:test";
import assert from "node:assert/strict";
import { cardOf, movingRow } from "./supportedLook.js";

test("a logo has the card of all, unless it has its own", () => {
  assert.equal(cardOf({ back: "same" }, { card: "dark" }), "dark");
  assert.equal(cardOf({ back: "light" }, { card: "dark" }), "light");
  assert.equal(cardOf({ back: "none" }, { card: "light" }), "none");
});

test("few logos are repeated until one set is wider than the row", () => {
  const look = { cols: 5, phone: 3, speed: "normal" };
  assert.deepEqual(movingRow(1, look), { copies: 6, seconds: 36 });
  assert.deepEqual(movingRow(5, look), { copies: 2, seconds: 60 });
  assert.deepEqual(movingRow(6, look), { copies: 1, seconds: 36 });
  assert.deepEqual(movingRow(30, look), { copies: 1, seconds: 180 });
  assert.deepEqual(movingRow(0, look), { copies: 0, seconds: 0 });
});

test("the speed sets how long one logo takes, normal when unknown", () => {
  const look = { cols: 3, phone: 4 };
  assert.deepEqual(movingRow(10, { ...look, speed: "slow" }), { copies: 1, seconds: 90 });
  assert.deepEqual(movingRow(10, { ...look, speed: "fast" }), { copies: 1, seconds: 35 });
  assert.deepEqual(movingRow(4, { ...look, speed: "warp" }), { copies: 2, seconds: 48 });
});
