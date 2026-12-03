import test from "node:test";
import assert from "node:assert/strict";
import { nextNavState } from "./navbarScroll.js";

const step = (state, y, menuOpen = false) => nextNavState({ ...state, y, menuOpen });

test("always shown near the top of the page", () => {
  assert.deepEqual(step({ hidden: true, lastY: 300 }, 40), { hidden: false, lastY: 40 });
});

test("hides on scroll down, shows on scroll up", () => {
  let s = { hidden: false, lastY: 100 };
  s = step(s, 200);
  assert.equal(s.hidden, true);
  s = step(s, 180);
  assert.equal(s.hidden, false);
});

test("small moves are ignored, but slow scrolling adds up", () => {
  let s = { hidden: false, lastY: 200 };
  s = step(s, 205);
  assert.deepEqual(s, { hidden: false, lastY: 200 }, "5px is jitter");
  s = step(s, 209);
  assert.equal(s.hidden, true, "9px in total counts");
});

test("never hides while a menu is open", () => {
  assert.equal(step({ hidden: false, lastY: 200 }, 600, true).hidden, false);
  assert.equal(step({ hidden: true, lastY: 600 }, 650, true).hidden, false);
});
