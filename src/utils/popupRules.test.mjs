import test from "node:test";
import assert from "node:assert/strict";
import { audienceFits, mayOpen, openNow, pageFits, readSeen, remember, STORE_KEY } from "./popupRules.js";

const HOUR = 60 * 60 * 1000;
const NOW = new Date(2027, 0, 10, 12).getTime();
const popup = (often, extra) => ({ round: 2, often, days: 3, ...extra });
const seen = (extra) => ({ round: 2, at: NOW - HOUR, clicked: false, ...extra });
const may = (often, stored, sessionSeen = false) => mayOpen({ popup: popup(often), stored, now: NOW, sessionSeen });

const store = (values = {}) => ({
  values,
  getItem: (key) => values[key] ?? null,
  setItem: (key, value) => {
    values[key] = String(value);
  },
});
const browser = (local = {}, session = {}) => {
  const storage = { local: store(local), session: store(session) };
  return Object.assign(() => storage, storage);
};

test("never shown, or shown in another round: every frequency opens", () => {
  for (const often of ["once", "days", "day", "visit"]) {
    assert.ok(may(often, null), often);
    assert.ok(may(often, seen({ round: 1, clicked: true })), often);
  }
});

test("clicked: never again in this round, whatever the frequency", () => {
  for (const often of ["once", "days", "day", "visit"]) {
    assert.equal(may(often, seen({ at: 0, clicked: true })), false, often);
  }
});

test("once: never again", () => {
  assert.equal(may("once", seen({ at: 0 })), false);
});

test("days: again after that many times 24 hours", () => {
  assert.equal(may("days", seen({ at: NOW - 72 * HOUR + 1 })), false);
  assert.equal(may("days", seen({ at: NOW - 72 * HOUR })), true);
});

test("day: again on another calendar day", () => {
  assert.equal(may("day", seen({ at: new Date(2027, 0, 10, 0, 5).getTime() })), false);
  assert.equal(may("day", seen({ at: new Date(2027, 0, 9, 23, 55).getTime() })), true);
});

test("visit: again in a new browser session", () => {
  assert.equal(may("visit", seen(), true), false);
  assert.equal(may("visit", seen(), false), true);
});

test("opening writes it down, and the same visit does not open it again", () => {
  const storage = browser();
  assert.equal(openNow(popup("visit"), NOW, storage), true);
  assert.deepEqual(JSON.parse(storage.local.values[STORE_KEY]), { round: 2, at: NOW, clicked: false });
  assert.equal(storage.session.values[STORE_KEY], "2");
  assert.equal(openNow(popup("visit"), NOW, storage), false);
  assert.equal(openNow(popup("visit"), NOW, browser(storage.local.values)), true, "a new session");
  assert.equal(openNow(popup("visit", { round: 3 }), NOW, storage), true, "another round starts afresh");
});

test("a click is remembered", () => {
  const storage = browser();
  remember({ round: 2, at: NOW, clicked: true }, storage);
  assert.equal(openNow(popup("visit"), NOW, browser(storage.local.values)), false);
});

test("the old pop-up's key counts as shown in round 1", () => {
  const old = { ss_promo_new_year_2027: "1" };
  assert.equal(openNow({ round: 1, often: "once" }, NOW, browser({ ...old })), false);
  assert.equal(openNow({ round: 2, often: "once" }, NOW, browser({ ...old })), true);
  assert.deepEqual(readSeen(1, browser({ ...old })).stored, { round: 1, at: 0, clicked: false });
});

test("a broken stored value counts as never shown", () => {
  for (const raw of ["not json", "5", "null", '"x"', "{}"]) {
    assert.equal(readSeen(2, browser({ [STORE_KEY]: raw })).stored, null, raw);
  }
  assert.equal(openNow(popup("once"), NOW, browser({ [STORE_KEY]: "{" })), true);
});

test("blocked storage: it stays closed", () => {
  const blocked = () => {
    throw new Error("SecurityError");
  };
  assert.equal(readSeen(2, blocked), null);
  assert.equal(openNow(popup("once"), NOW, blocked), false);
  const full = browser();
  full.local.setItem = blocked; // reading works, writing does not
  assert.equal(openNow(popup("once"), NOW, full), false);
});

test("page rules", () => {
  assert.ok(pageFits("all", "/"));
  assert.ok(pageFits("all", "/blog/some-post"));
  assert.ok(pageFits("home", "/"));
  assert.equal(pageFits("home", "/blog"), false);
  assert.ok(pageFits("models", "/sketchup-3d-models-3/chairs/a-chair"));
  assert.equal(pageFits("models", "/sketchup-3d-models-3/chairs"), false);
  assert.equal(pageFits("models", "/"), false);
});

test("never where someone signs in, pays or looks after the account", () => {
  for (const path of ["/login", "/signup", "/forgot-password", "/reset-password", "/verify-email", "/extension/connect", "/pricing", "/account"]) {
    assert.equal(pageFits("all", path), false, path);
  }
  assert.equal(pageFits("all", "/account/anything"), false);
});

test("audience: free leaves out members and payment problems", () => {
  assert.ok(audienceFits("free", null));
  assert.ok(audienceFits("free", { isPro: false }));
  assert.equal(audienceFits("free", { isPro: true }), false);
  assert.equal(audienceFits("free", { adFree: true }), false);
  assert.equal(audienceFits("free", { polar: { status: "past_due" } }), false);
  assert.ok(audienceFits("all", { isPro: true }));
});
