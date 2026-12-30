import test from "node:test";
import assert from "node:assert/strict";
import { arrivalSource, keepVisitSource, visitPage, visitSource } from "./visitSource.js";
import { googleStartUrl } from "./authApi.js";

const fakeStorage = (initial = {}) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
};
const HOME = "https://www.sketchshaper.com/";
const DAY = 24 * 60 * 60 * 1000;

const sourceFor = (referrer, address = HOME) => {
  const storage = fakeStorage();
  keepVisitSource(storage, { address, referrer, now: 0 });
  return visitSource(storage, 0);
};

test("the host of an outside referrer is the source, without www", () => {
  assert.equal(sourceFor("https://www.Google.com/search?q=x"), "google.com");
  assert.equal(sourceFor("https://m.youtube.com/"), "m.youtube.com");
  assert.equal(sourceFor("https://notpolar.sh/"), "notpolar.sh");
});

test("utm_source wins over the referrer, lowercase, only the allowed letters, at most 100", () => {
  assert.equal(sourceFor("https://google.com/", `${HOME}?utm_source=News%20Letter!_1.x-y`), "newsletter_1.x-y");
  assert.equal(sourceFor("", `${HOME}?utm_source=${"a".repeat(150)}`), "a".repeat(100));
  assert.equal(sourceFor("https://bing.com/", `${HOME}?utm_source=%21%21`), "bing.com");
});

test("own hosts, sign-in and payment returns and no referrer are direct", () => {
  for (const referrer of [
    "",
    "not an address",
    "https://sketchshaper.com/pricing",
    "https://api.sketchshaper.com/",
    "http://localhost:3000/",
    "https://accounts.google.com/",
    "https://polar.sh/checkout",
    "https://buy.polar.sh/",
  ]) {
    assert.equal(sourceFor(referrer), "direct", referrer);
  }
});

test("the first source stays for 30 days, then a new one is kept", () => {
  const storage = fakeStorage();
  keepVisitSource(storage, { address: HOME, referrer: "https://bing.com/", now: 0 });
  keepVisitSource(storage, { address: `${HOME}?utm_source=ads`, referrer: "", now: 29 * DAY });
  assert.equal(visitSource(storage, 29 * DAY), "bing.com");
  assert.equal(visitSource(storage, 30 * DAY), undefined);
  keepVisitSource(storage, { address: HOME, referrer: "https://pinterest.com/", now: 30 * DAY });
  assert.equal(visitSource(storage, 30 * DAY), "pinterest.com");
});

test("a broken value or storage that throws or is missing never throws", () => {
  assert.equal(visitSource(fakeStorage({ ss_from: "{" })), undefined);
  const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } };
  for (const storage of [broken, null]) {
    assert.equal(visitSource(storage), undefined);
    assert.doesNotThrow(() => keepVisitSource(storage, { address: HOME, referrer: "" }));
  }
});

test("the first page is kept beside the source, path only; an older note without one stays valid", () => {
  const storage = fakeStorage();
  keepVisitSource(storage, { address: `${HOME}blog/x?token=1#a`, referrer: "", now: 0 });
  assert.equal(visitPage(storage, 0), "/blog/x");
  assert.equal(visitPage(storage, 30 * DAY), undefined);

  const older = fakeStorage({ ss_from: JSON.stringify({ from: "bing.com", at: 0 }) });
  keepVisitSource(older, { address: HOME, referrer: "", now: DAY });
  assert.equal(visitSource(older, DAY), "bing.com");
  assert.equal(visitPage(older, DAY), undefined);
});

test("the arrival's own source does not depend on the kept one", () => {
  assert.equal(arrivalSource(`${HOME}?utm_source=Ads`, "https://bing.com/"), "ads");
  assert.equal(arrivalSource(HOME, "https://bing.com/"), "bing.com");
  assert.equal(arrivalSource(HOME, "https://www.sketchshaper.com/gallery"), "direct");
});

test("the Google link carries the source and first page only when known", () => {
  assert.match(googleStartUrl("/pricing", "bing.com", "/blog/x"), /&from=bing\.com&page=%2Fblog%2Fx$/);
  assert.match(googleStartUrl("/pricing", "bing.com"), /\/google\/start\?next=%2Fpricing&from=bing\.com$/);
  assert.match(googleStartUrl("/pricing"), /\/google\/start\?next=%2Fpricing$/);
});
