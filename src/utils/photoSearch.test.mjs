import test from "node:test";
import assert from "node:assert/strict";
import { isAcceptedPhoto, fitSize, dragBox, finishBox, areaRect, groupMatches, needsSignIn } from "./photoSearch.js";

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

// Fractions such as 0.1 + 0.2 are not exact, so compare rounded
const round = (box) => box && Object.fromEntries(Object.entries(box).map(([k, v]) => [k, Math.round(v * 1000) / 1000]));
const box = { x: 0.2, y: 0.2, w: 0.4, h: 0.4 };
const min = { w: 0.1, h: 0.1 };
const drag = (mode, from, to, start = box) => round(dragBox(mode, start, from, to, min));

test("dragBox move keeps the size and stays inside the photo", () => {
  assert.deepEqual(drag("move", { x: 0.3, y: 0.3 }, { x: 0.4, y: 0.5 }), { x: 0.3, y: 0.4, w: 0.4, h: 0.4 });
  assert.deepEqual(drag("move", { x: 0.3, y: 0.3 }, { x: 5, y: -5 }), { x: 0.6, y: 0, w: 0.4, h: 0.4 });
});

test("dragBox resizes sides and corners, never under the minimum or outside", () => {
  assert.deepEqual(drag("e", { x: 0.6, y: 0.4 }, { x: 0.7, y: 0.9 }), { x: 0.2, y: 0.2, w: 0.5, h: 0.4 });
  assert.deepEqual(drag("nw", { x: 0.2, y: 0.2 }, { x: 0.1, y: 0.3 }), { x: 0.1, y: 0.3, w: 0.5, h: 0.3 });
  assert.deepEqual(drag("se", { x: 0.6, y: 0.6 }, { x: 0, y: 0 }), { x: 0.2, y: 0.2, w: 0.1, h: 0.1 });
  assert.deepEqual(drag("se", { x: 0.6, y: 0.6 }, { x: 2, y: 2 }), { x: 0.2, y: 0.2, w: 0.8, h: 0.8 });
  assert.deepEqual(drag("w", { x: 0.2, y: 0.5 }, { x: 0.9, y: 0.5 }), { x: 0.5, y: 0.2, w: 0.1, h: 0.4 });
  assert.deepEqual(drag("n", { x: 0.5, y: 0.2 }, { x: 0.5, y: -1 }), { x: 0.2, y: 0, w: 0.4, h: 0.6 });
  // A box already under the minimum is not pushed outside the photo
  assert.deepEqual(drag("w", { x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0, w: 0.05, h: 0.5 }), { x: 0, y: 0, w: 0.05, h: 0.5 });
  assert.deepEqual(drag("e", { x: 1, y: 0 }, { x: 1, y: 0 }, { x: 0.95, y: 0, w: 0.05, h: 0.5 }), { x: 0.95, y: 0, w: 0.05, h: 0.5 });
});

test("dragBox draws a new box in any direction, clamped to the photo", () => {
  assert.deepEqual(drag("new", { x: 0.8, y: 0.7 }, { x: 0.3, y: 0.9 }), { x: 0.3, y: 0.7, w: 0.5, h: 0.2 });
  assert.deepEqual(drag("new", { x: -0.2, y: 0.5 }, { x: 0.5, y: 2 }), { x: 0, y: 0.5, w: 0.5, h: 0.5 });
});

test("finishBox grows a small box around its centre, inside the photo", () => {
  const least = { w: 0.2, h: 0.2 };
  assert.deepEqual(round(finishBox({ x: 0.5, y: 0.5, w: 0.1, h: 0.3 }, least)), { x: 0.45, y: 0.5, w: 0.2, h: 0.3 });
  assert.deepEqual(round(finishBox({ x: 0, y: 0.99, w: 0.01, h: 0.01 }, least)), { x: 0, y: 0.8, w: 0.2, h: 0.2 });
});

test("finishBox returns null when both sides cover nearly the whole photo", () => {
  assert.equal(finishBox({ x: 0.01, y: 0.01, w: 0.98, h: 0.98 }, min), null);
  assert.equal(finishBox({ x: 0, y: 0, w: 0.1, h: 0.1 }, { w: 1.5, h: 1.5 }), null);
  assert.deepEqual(finishBox({ x: 0, y: 0, w: 0.97, h: 1 }, min), { x: 0, y: 0, w: 0.97, h: 1 });
});

test("areaRect scales to natural pixels, rounded and clamped; null is the whole photo", () => {
  assert.deepEqual(areaRect({ x: 0.25, y: 0.2, w: 0.5, h: 0.6 }, 1000, 500), { x: 250, y: 100, w: 500, h: 300 });
  assert.deepEqual(areaRect({ x: 0.95, y: 0.9, w: 0.2, h: 0.3 }, 1000, 500), { x: 950, y: 450, w: 50, h: 50 });
  assert.deepEqual(areaRect({ x: 1, y: 1, w: 0, h: 0 }, 1000, 500), { x: 999, y: 499, w: 1, h: 1 });
  assert.deepEqual(areaRect(null, 333, 77), { x: 0, y: 0, w: 333, h: 77 });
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
