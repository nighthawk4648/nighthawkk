import test from "node:test";
import assert from "node:assert/strict";
import { draftFrom, fileUrls, tryKind } from "./tryDraft.js";

const opener = {};
const draft = { title: [] };
const message = (extra) => ({
  source: opener,
  origin: "https://admin.sketchshaper.com",
  data: { type: "ss-try-draft", kind: "popup", draft },
  ...extra,
});
const read = (event, dev = false) => draftFrom(event, { kind: "popup", opener, dev });

test("test mode needs ?try= and a window that opened this one", () => {
  assert.equal(tryKind("?try=popup", opener), "popup");
  assert.equal(tryKind("?try=slider", opener), "slider");
  assert.equal(tryKind("?try=popup", null), null);
  assert.equal(tryKind("?try=other", opener), null);
  assert.equal(tryKind("", opener), null);
});

test("the panel's draft is taken, from the window that opened this one", () => {
  assert.equal(read(message()), draft);
});

test("any other sender or message is ignored", () => {
  assert.equal(read(message({ source: {} })), null);
  assert.equal(read(message({ origin: "https://evil.com" })), null);
  assert.equal(read(message({ origin: "https://admin.sketchshaper.com.evil.com" })), null);
  assert.equal(read(message({ data: { type: "other", kind: "popup", draft } })), null);
  assert.equal(read(message({ data: { type: "ss-try-draft", kind: "slider", draft } })), null);
  assert.equal(read(message({ data: null })), null);
  assert.equal(draftFrom(message({ source: null }), { kind: "popup", opener: null }), null);
});

test("the local panel is accepted only in development", () => {
  const local = message({ origin: "http://localhost:5173" });
  assert.equal(read(local), null);
  assert.equal(read(local, true), draft);
});

test("files in a draft become addresses, everything else stays", () => {
  const file = new Blob(["x"]);
  const value = { settings: { seconds: 6, arrows: false, text: null }, slides: [{ id: null, image: file, logo: "a.png" }] };
  assert.deepEqual(fileUrls(value, () => "blob:1"), {
    settings: { seconds: 6, arrows: false, text: null },
    slides: [{ id: null, image: "blob:1", logo: "a.png" }],
  });
});
