import test from "node:test";
import assert from "node:assert/strict";
import { buildCatalogMetadata, listLabel, resolveActiveFilters, hasActiveFilters, catalogHref, facetOptions, pageList, adSlots } from "./catalogPagination.js";

test("resolveActiveFilters gives the defaults", () => {
  assert.deepEqual(resolveActiveFilters(), { search: "", access: "all", material: "", style: "", sort: "newest" });
});

test("sort defaults to best with search words; best without them is newest", () => {
  assert.equal(resolveActiveFilters({ search: "sofa" }).sort, "best");
  assert.equal(resolveActiveFilters({ sort: "best" }).sort, "newest");
});

test("unknown and repeated values fall back to the defaults, text is trimmed", () => {
  assert.deepEqual(
    resolveActiveFilters({ access: "gold", material: "gold", style: "gold", sort: "gold" }),
    { search: "", access: "all", material: "", style: "", sort: "newest" },
  );
  assert.deepEqual(
    resolveActiveFilters({ search: ["a", "b"], access: ["free"], material: ["wood"], style: ["modern"], sort: ["oldest"] }),
    { search: "", access: "all", material: "", style: "", sort: "newest" },
  );
  assert.deepEqual(
    resolveActiveFilters({ search: "  sofa ", access: " free ", material: " wood", style: "modern ", sort: " oldest " }),
    { search: "sofa", access: "free", material: "wood", style: "modern", sort: "oldest" },
  );
});

test("hasActiveFilters", () => {
  assert.equal(hasActiveFilters(resolveActiveFilters()), false);
  assert.equal(hasActiveFilters({ search: "", sort: "newest" }), false);
  assert.equal(hasActiveFilters({ material: "wood" }), true);
  assert.equal(hasActiveFilters({ style: "modern" }), true);
  assert.equal(hasActiveFilters({ sort: "oldest" }), true);
});

test("catalogHref keeps defaults out of the URL", () => {
  const browsing = resolveActiveFilters();
  assert.equal(catalogHref("/c-3", browsing), "/c-3");
  assert.equal(catalogHref("", browsing), "/");
});

test("catalogHref follows the search for the default sort", () => {
  const browsing = resolveActiveFilters();
  assert.equal(catalogHref("/c-3", browsing, { search: "sofa" }), "/c-3?search=sofa");
  const lowpoly = resolveActiveFilters({ sort: "lowpoly" });
  assert.equal(catalogHref("/c-3", lowpoly, { search: "sofa" }), "/c-3?search=sofa&sort=lowpoly");
  const newest = { search: "sofa", access: "all", material: "", style: "", sort: "newest" };
  assert.equal(catalogHref("/c-3", newest, { search: "" }), "/c-3");
  const best = resolveActiveFilters({ search: "sofa" });
  assert.equal(catalogHref("/c-3", best, { search: "" }), "/c-3");
  assert.equal(catalogHref("/c-3", best, { sort: "best" }), "/c-3?search=sofa");
});

test("catalogHref writes access, material, style and page", () => {
  const f = resolveActiveFilters({ access: "free", material: "wood", style: "modern" });
  assert.equal(catalogHref("/c-3", f, {}, 3), "/c-3?access=free&material=wood&style=modern&page=3");
});

test("facetOptions keeps the order and labels the values", () => {
  assert.deepEqual(facetOptions({ wood: 110, "mid-century": 4 }), [
    { value: "wood", count: 110, label: "Wood" },
    { value: "mid-century", count: 4, label: "Mid-century" },
  ]);
});

test("facetOptions appends a selected value without a count", () => {
  assert.deepEqual(facetOptions({ wood: 1 }, "glass"), [
    { value: "wood", count: 1, label: "Wood" },
    { value: "glass", count: 0, label: "Glass" },
  ]);
  assert.deepEqual(facetOptions(undefined), []);
});

test("browseSort sets the default sort of a page", () => {
  assert.equal(resolveActiveFilters({}, "popular").sort, "popular");
  assert.equal(resolveActiveFilters({ search: "sofa" }, "popular").sort, "best");
  assert.equal(resolveActiveFilters({ sort: "popular" }).sort, "popular");
  assert.equal(hasActiveFilters(resolveActiveFilters({}, "popular"), "popular"), false);
  assert.equal(hasActiveFilters(resolveActiveFilters({ sort: "newest" }, "popular"), "popular"), true);
});

test("catalogHref keeps the page's default sort out of the URL", () => {
  const f = resolveActiveFilters({}, "popular");
  assert.equal(catalogHref("/all-assets", f, {}, 1, "popular"), "/all-assets");
  assert.equal(catalogHref("/all-assets", f, { sort: "newest" }, 1, "popular"), "/all-assets?sort=newest");
  assert.equal(catalogHref("/c-3", resolveActiveFilters(), { sort: "popular" }), "/c-3?sort=popular");
});

test("pageList shows every page up to 7, then a window with gaps", () => {
  assert.deepEqual(pageList(1, 1), [1]);
  assert.deepEqual(pageList(3, 7), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(pageList(1, 20), [1, 2, 3, 4, 5, "...", 20]);
  assert.deepEqual(pageList(18, 20), [1, "...", 16, 17, 18, 19, 20]);
  assert.deepEqual(pageList(10, 20), [1, "...", 9, 10, 11, "...", 20]);
});

test("adSlots picks a pattern per page and drops slots past the last card", () => {
  assert.deepEqual(adSlots(1, 24), new Set([2, 12, 18]));
  assert.deepEqual(adSlots(2, 24), new Set([4, 10, 16]));
  assert.deepEqual(adSlots(7, 24), adSlots(1, 24));
  assert.equal(adSlots(1, 5).size, 0);
  assert.deepEqual(adSlots(1, 12), new Set([2]));
});

test("a list title that already ends in the brand does not repeat it on later pages", () => {
  const title = (baseTitle, page) => buildCatalogMetadata({ pathname: "/textures-4", baseTitle, page }).title;
  assert.equal(title("Seamless PBR | Sketch shaper", 1), "Seamless PBR");
  assert.equal(title("Seamless PBR | Sketch shaper", 20), "Seamless PBR - Page 20");
  assert.equal(title("Free bed models -Sketch shaper", 2), "Free bed models - Page 2");
  assert.equal(title("Wood | SketchShaper", 4), "Wood - Page 4");
  assert.equal(title("", 2), "3D Models - Page 2");
});

test("the fallback list name says what the category holds", () => {
  assert.equal(listLabel("Stones", "Textures"), "Stones Textures");
  assert.equal(listLabel("Vray Materials", "Textures"), "Vray Materials");
  assert.equal(listLabel("Chairs", "Sketchup 3D models"), "Chairs 3D Models");
  assert.equal(listLabel("SketchUp Free plugins", "Sketchup plugins"), "SketchUp Free plugins");
  assert.equal(listLabel("Textures"), "Textures");
  assert.equal(listLabel("Models", undefined), "Models 3D Models");
});
