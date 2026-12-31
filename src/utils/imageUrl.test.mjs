import test from "node:test";
import assert from "node:assert/strict";
import { getOriginalImageUrl, optimizedImageUrl, pictureSrc } from "./imageUrl.js";

test("optimizedImageUrl builds the built-in optimizer URL", () => {
  assert.equal(
    optimizedImageUrl("https://api.sketchshaper.com/api/uploads/a b.png", 1200),
    "/_next/image?url=https%3A%2F%2Fapi.sketchshaper.com%2Fapi%2Fuploads%2Fa%20b.png&w=1200&q=75",
  );
  assert.equal(optimizedImageUrl("", 640), "");
});

test("pictureSrc leaves website files and test blobs alone, and finds uploads", () => {
  assert.equal(pictureSrc("/assets/promo/new-year.webp"), "/assets/promo/new-year.webp");
  assert.equal(pictureSrc("blob:http://localhost:3000/abc"), "blob:http://localhost:3000/abc");
  assert.equal(pictureSrc("123.webp"), getOriginalImageUrl("123.webp"));
});
