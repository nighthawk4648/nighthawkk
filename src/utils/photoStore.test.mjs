import test from "node:test";
import assert from "node:assert/strict";
import { setPhoto, getPhoto } from "./photoStore.js";

test("setPhoto keeps an accepted photo, or why one was refused, with a new number each time", () => {
  assert.equal(getPhoto(), null);

  const file = { type: "image/png", size: 1 };
  setPhoto(file);
  assert.deepEqual(getPhoto(), { n: 1, file, area: null, answers: new Map(), asked: new Map() });

  setPhoto({ type: "application/pdf", size: 1 });
  assert.deepEqual(getPhoto(), { n: 2, refused: "type" });

  setPhoto(file);
  assert.equal(getPhoto().n, 3);
});
