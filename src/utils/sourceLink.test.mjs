import test from "node:test";
import assert from "node:assert/strict";
import { sourceLink } from "./sourceLink.js";

test("shows only the site's name of a web address", () => {
  assert.deepEqual(sourceLink("https://www.archdaily.com/a?b=1"), {
    href: "https://www.archdaily.com/a?b=1",
    host: "archdaily.com",
  });
});

test("nothing for an empty or unsafe address", () => {
  for (const url of [null, undefined, "", "archdaily.com", "javascript:alert(1)", "mailto:a@b.co"]) {
    assert.equal(sourceLink(url), null);
  }
});
