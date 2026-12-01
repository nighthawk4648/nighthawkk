import test from "node:test";
import assert from "node:assert/strict";
import { formatLabel } from "./formatAssetSize.js";

test("formatLabel follows the category", () => {
  assert.equal(formatLabel("Textures"), ".ZIP / Universal");
  assert.equal(formatLabel("Sketchup plugins"), ".RBZ");
  assert.equal(formatLabel("Sketchup 3D models"), ".SKP Native / Universal");
  assert.equal(formatLabel(undefined), ".SKP Native / Universal");
});
