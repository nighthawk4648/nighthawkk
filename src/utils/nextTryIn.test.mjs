import { test } from "node:test";
import assert from "node:assert/strict";
import { nextTryIn } from "./nextTryIn.js";

test("asks at once, then waits longer, then stops", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(nextTryIn), [0, 2000, 6000, null, null]);
});
