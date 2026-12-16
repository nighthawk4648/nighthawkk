import test from "node:test";
import assert from "node:assert/strict";
import { isAcceptedPhoto, fitSize, selectionBox, toImageRect, groupMatches, needsSignIn } from "./photoSearch.js";

test("isAcceptedPhoto checks the type, then the size", () => {
  assert.deepEqual(isAcceptedPhoto({ type: "image/heic", size: 1 }), { ok: true });
  assert.deepEqual(isAcceptedPhoto({ type: "application/pdf", size: 1 }), { ok: false, reason: "type" });
  assert.deepEqual(isAcceptedPhoto({ type: "image/png", size: 25 * 1024 * 1024 }), { ok: true });
  assert.deepEqual(isAcceptedPhoto({ type: "image/png", size: 25 * 1024 * 1024 + 1 }), { ok: false, reason: "size" });
});

test("fitSize shrinks the longer side, never enlarges, never goes under 1", () => {
  assert.deepEqual(fitSize(3000, 1500), { width: 768, height: 384 });
  assert.deepEqual(fitSize(1000, 4000), { width: 192, height: 768 });
  assert.deepEqual(fitSize(500, 300), { width: 500, height: 300 });
  assert.deepEqual(fitSize(10000, 2), { width: 768, height: 1 });
});

test("selectionBox normalises any drag direction and clamps to the photo", () => {
  const bounds = { width: 200, height: 100 };
  assert.deepEqual(selectionBox({ x: 150, y: 80 }, { x: 50, y: 20 }, bounds), { x: 50, y: 20, w: 100, h: 60 });
  assert.deepEqual(selectionBox({ x: 10, y: 60 }, { x: 500, y: -50 }, bounds), { x: 10, y: 0, w: 190, h: 60 });
});

test("selectionBox returns null for a click or a thin drag", () => {
  const bounds = { width: 200, height: 100 };
  assert.equal(selectionBox({ x: 5, y: 5 }, { x: 5, y: 5 }, bounds), null);
  assert.equal(selectionBox({ x: 5, y: 5 }, { x: 28, y: 90 }, bounds), null);
  assert.deepEqual(selectionBox({ x: 5, y: 5 }, { x: 29, y: 29 }, bounds), { x: 5, y: 5, w: 24, h: 24 });
});

test("toImageRect scales to natural pixels, rounded and clamped", () => {
  const displayed = { width: 200, height: 100 };
  const natural = { width: 1000, height: 500 };
  assert.deepEqual(toImageRect({ x: 50, y: 20, w: 100, h: 60 }, displayed, natural), { x: 250, y: 100, w: 500, h: 300 });
  assert.deepEqual(toImageRect({ x: 190, y: 90, w: 30, h: 30 }, displayed, natural), { x: 950, y: 450, w: 50, h: 50 });
  assert.deepEqual(toImageRect({ x: 200, y: 100, w: 24, h: 24 }, displayed, natural), { x: 999, y: 499, w: 1, h: 1 });
});

test("groupMatches splits close and related and keeps the order", () => {
  const items = [{ id: 1, match: "close" }, { id: 2, match: "related" }, { id: 3, match: "close" }, { id: 4, match: "related" }];
  assert.deepEqual(groupMatches(items), {
    close: [items[0], items[2]],
    related: [items[1], items[3]],
  });
  assert.deepEqual(groupMatches([]), { close: [], related: [] });
});

test("needsSignIn is true only for a 401", () => {
  assert.equal(needsSignIn(401), true);
  for (const status of [429, 0, 503]) assert.equal(needsSignIn(status), false);
});
