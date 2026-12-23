import test from "node:test";
import assert from "node:assert/strict";
import { authPath, returnHere, safeReturnPath } from "./safeReturnPath.js";

test("keeps same-site paths", () => {
  assert.equal(safeReturnPath("/"), "/");
  assert.equal(safeReturnPath("/blog/a-1?x=1#top"), "/blog/a-1?x=1#top");
});

test("rejects anything that could leave the site", () => {
  for (const bad of [
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "evil.com",
    "",
    null,
    undefined,
    42,
  ]) {
    assert.equal(safeReturnPath(bad), "/", String(bad));
  }
});

test("sign-in links keep the way back and the team note", () => {
  assert.equal(authPath("login"), "/login");
  assert.equal(authPath("signup", "/"), "/signup");
  assert.equal(authPath("login", "/pricing"), "/login?next=%2Fpricing");
  assert.equal(authPath("signup", "/account#team", true), "/signup?team=1&next=%2Faccount%23team");
});

test("signing in from the menu returns to the same address, but not to a used email link", () => {
  assert.equal(returnHere("/pricing"), "/pricing");
  assert.equal(returnHere("/extension/connect", "?code=AB12CD"), "/extension/connect?code=AB12CD");
  assert.equal(returnHere("/verify-email", "?token=x"), "/");
  assert.equal(returnHere("/reset-password", "?token=x"), "/");
});
