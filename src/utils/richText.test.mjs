import test from "node:test";
import assert from "node:assert/strict";
import { isLink, plainText, richParagraphs } from "./richText.js";

test("own pages and https addresses are links", () => {
  for (const link of ["/", "/pricing", "/all-assets?page=2#top", "https://example.com/a?b=1"]) assert.ok(isLink(link), link);
});

test("unsafe or broken links are not", () => {
  const bad = [
    "javascript:alert(1)",
    "JavaScript:alert(1)",
    "data:text/html,x",
    "http://example.com",
    "//evil.com",
    "/\\evil.com",
    "/a b",
    "/a\nb",
    "pricing",
    "https://localhost",
    "https://",
    `/${"a".repeat(500)}`,
    "",
    null,
    5,
  ];
  for (const link of bad) assert.equal(isLink(link), false, String(link));
});

test("runs become pieces; an unsafe link stays plain text", () => {
  const value = [
    [{ t: "50% off", c: "gold", b: true }, { t: " every plan", a: "javascript:alert(1)" }],
    [{ t: "see", a: "/pricing", i: true, s: true }],
  ];
  const plain = { b: false, i: false, s: false, color: undefined, href: undefined };
  assert.deepEqual(richParagraphs(value), [
    [
      { ...plain, t: "50% off", b: true, color: "#e8c96a" },
      { ...plain, t: " every plan" },
    ],
    [{ ...plain, t: "see", i: true, s: true, href: "/pricing" }],
  ]);
  assert.equal(richParagraphs(value, "#ffffff")[0][0].color, "#8a6512");
});

test("anything that is not rich text shows nothing", () => {
  for (const value of [undefined, null, "<b>x</b>", {}, [null], ["x"]]) assert.deepEqual(richParagraphs(value), []);
  assert.deepEqual(richParagraphs([[null, { t: 5 }, { c: "gold" }, { t: "" }]]), [[]]);
});

test("the words alone", () => {
  assert.equal(plainText([[{ t: "50% off" }, { t: " every plan" }], [{ t: "today" }]]), "50% off every plan today");
  assert.equal(plainText([[{ t: "  " }]]), "");
  assert.equal(plainText([]), "");
});
