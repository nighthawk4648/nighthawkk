import test from "node:test";
import assert from "node:assert/strict";
import { galleryAlt } from "./galleryAlt.js";

test("the written alt comes first, trimmed", () => {
  assert.equal(galleryAlt({ id: 1, alt: "  Living room  ", title: "Loft", made_by: "Rina" }), "Living room");
});

test("without alt it uses the title, with the maker when set", () => {
  assert.equal(galleryAlt({ id: 1, alt: "  ", title: " Loft ", made_by: " Rina " }), "Loft by Rina");
  assert.equal(galleryAlt({ id: 1, title: "Loft", made_by: null }), "Loft");
});

test("without alt and title it uses the id", () => {
  assert.equal(galleryAlt({ id: 7, title: " ", made_by: "Rina" }), "Gallery render 7");
  assert.equal(galleryAlt({ id: 7 }), "Gallery render 7");
});
