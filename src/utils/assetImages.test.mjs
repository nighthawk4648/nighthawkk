import test from "node:test";
import assert from "node:assert/strict";
import { viewerImages } from "./assetImages.js";

test("no asset gives no images", () => {
  assert.deepEqual(viewerImages(null), []);
});

test("a cover missing from the gallery comes first, then the gallery", () => {
  const gallery = [{ id: 1, image: "b.jpg", alt: "B" }];
  assert.deepEqual(viewerImages({ name: "Sofa", cover: "a.jpg", cover_alt: "  Front  ", images: gallery }), [
    { id: "primary-cover", image: "a.jpg", alt: "Front" },
    ...gallery,
  ]);
  assert.equal(viewerImages({ name: "Sofa", cover: "a.jpg", images: [] })[0].alt, "Sofa");
  assert.equal(viewerImages({ cover: "a.jpg", images: [] })[0].alt, "Model preview render");
});

test("a cover already in the gallery is not repeated", () => {
  const gallery = [{ id: 1, image: "a.jpg", alt: "A" }, { id: 2, image: "b.jpg", alt: "B" }];
  assert.deepEqual(viewerImages({ name: "Sofa", cover: "a.jpg", images: gallery }), gallery);
});

test("no cover and no gallery gives one fallback slide", () => {
  assert.deepEqual(viewerImages({ name: "Sofa" }), [{ id: "fallback-cover", image: "", alt: "Sofa" }]);
  assert.deepEqual(viewerImages({}), [{ id: "fallback-cover", image: "", alt: "3D Model" }]);
});
