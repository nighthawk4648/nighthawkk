import test from "node:test";
import assert from "node:assert/strict";
import { badgeItems, brandStyle, iconItems, iconLook, isHttps } from "./socialView.js";

const url = "https://a.example";
const items = [
  { id: 1, type: "network", url },
  { id: 2, type: "icon", url },
  { id: 3, type: "badge", url, icon: "a.png" },
  { id: 4, type: "code", closed: true, pieces: [] },
  { id: 5, type: "code", closed: false, pieces: [{ t: "hi" }] },
  { id: 6, type: "something-new", url },
  null,
];
const ids = (list) => list.map((item) => item.id);

test("icons and badges go to their own rows", () => {
  assert.deepEqual(ids(iconItems(items)), [1, 2]);
  assert.deepEqual(ids(badgeItems(items)), [3, 4, 5]);
});

test("what cannot be drawn is left out", () => {
  assert.deepEqual(iconItems([{ type: "network", url: "" }, { type: "icon" }]), []);
  assert.deepEqual(badgeItems([{ type: "badge", url, icon: "" }, { type: "code", pieces: "<b>" }]), []);
  for (const list of [undefined, null, {}, "items"]) {
    assert.deepEqual(iconItems(list), []);
    assert.deepEqual(badgeItems(list), []);
  }
});

test("a missing or unknown look is the standard one, with today's 36px circle and 16px drawing", () => {
  const standard = { shape: "circle", size: 36, drawing: 16, picture: 20, brand: false };
  assert.deepEqual(iconLook(undefined), standard);
  assert.deepEqual(iconLook({ shape: "star", size: "huge", colors: "pink" }), standard);
  assert.deepEqual(iconLook({ shape: "circle", size: "medium", colors: "site" }), standard);
});

test("shape, size and colours change the icons", () => {
  assert.deepEqual(iconLook({ shape: "rounded", size: "small", colors: "brand" }), {
    shape: "rounded",
    size: 32,
    drawing: 14,
    picture: 18,
    brand: true,
  });
  // No background: the drawing is a little bigger
  assert.equal(iconLook({ shape: "none", size: "large" }).drawing, 24);
});

test("a network's colour fills the background, or the drawing when there is none", () => {
  assert.deepEqual(brandStyle("#ff0000", "circle"), {
    color: "#fff",
    backgroundColor: "#ff0000",
    borderColor: "color-mix(in srgb, #fff 18%, #ff0000)",
  });
  assert.equal(brandStyle("#000000", "rounded").backgroundColor, "#000000");
  assert.equal(brandStyle("#ff0000", "none").color, "#ff0000");
  assert.equal(brandStyle("#ff0000", "none").backgroundColor, "transparent");
  assert.equal(brandStyle("#000000", "none").color, "#eef3e6");
  assert.equal(brandStyle("#181717", "none").color, "#eef3e6");
});

test("a piece is only linked to an https address", () => {
  assert.equal(isHttps("https://a.example"), true);
  for (const link of ["http://a.example", "javascript:alert(1)", "//a.example", "", undefined, 5]) {
    assert.equal(isHttps(link), false, String(link));
  }
});
