import test from "node:test";
import assert from "node:assert/strict";
import { searchReporter, sendEvent } from "./siteEvents.js";

test("an event is posted so that it survives leaving the page", (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => calls.push({ url, options }));
  sendEvent({ type: "prices" });
  assert.match(calls[0].url, /\/site-events$/);
  assert.equal(calls[0].options.method, "POST");
  assert.equal(calls[0].options.keepalive, true);
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.headers, undefined, "plain text, so the browser sends it without asking first");
  assert.equal(calls[0].options.body, '{"type":"prices"}');
});

test("an automated browser sends nothing", (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {});
  t.mock.getter(globalThis, "navigator", () => ({ webdriver: true }));
  sendEvent({ type: "prices" });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("the panel's test window sends nothing", (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => {});
  t.after(() => {
    delete globalThis.location;
    delete globalThis.opener;
  });
  globalThis.location = { search: "?try=popup" };
  sendEvent({ type: "prices" });
  assert.equal(fetchMock.mock.callCount(), 1, "a visitor who types ?try= still counts");
  globalThis.opener = {};
  sendEvent({ type: "prices" });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("a failed send never throws", (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", () => Promise.reject(new Error("offline")));
  assert.doesNotThrow(() => sendEvent({ type: "prices" }));
  fetchMock.mock.mockImplementation(() => {
    throw new Error("blocked");
  });
  assert.doesNotThrow(() => sendEvent({ type: "prices" }));
});

test("searched words: two characters or more, the same words once per opening", () => {
  const sent = [];
  const report = searchReporter((body) => sent.push(body));
  for (const value of ["a", "  ", "Oak  Table ", "oak table", "tv"]) report(value);
  assert.deepEqual(sent, [
    { type: "search", text: "oak table" },
    { type: "search", text: "tv" },
  ]);
  searchReporter((body) => sent.push(body))("tv");
  assert.equal(sent.length, 3);
});
