import test from "node:test";
import assert from "node:assert/strict";
import { errorText } from "./errorText.js";

test("the server's own words, with the code", () => {
  assert.equal(errorText(401, { message: "Invalid email or password." }), "Invalid email or password. (error 401)");
  assert.equal(
    errorText(500, { message: "Something went wrong on our server.", ref: "3FA9C1" }),
    "Something went wrong on our server. (error 500, ref 3FA9C1)",
  );
});

test("an answer without words, e.g. Cloudflare's page while the server restarts", () => {
  assert.equal(errorText(502, null), "Our server is not answering right now. Please try again in a minute. (error 502)");
  assert.equal(errorText(413, null), "This is too large to send. (error 413)");
  assert.equal(errorText(418, null), "The server gave an unexpected answer. (error 418)");
});

test("no answer at all", () => {
  assert.equal(errorText(0), "Could not reach the server. Please check your connection and try again.");
});
