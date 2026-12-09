import test from "node:test";
import assert from "node:assert/strict";
import { catalogApiPath, toCatalogCard, toPhotoMatch, loadCatalogPage, subCategoryOwnItems } from "./catalogSearch.js";
import { toCatalogItem } from "./polyhaven.js";

process.env.API_URL_INTERNAL = "http://backend.test";

const filters = { search: "", access: "all", material: "", style: "", sort: "newest" };
const sub = { id: 7, name: "Chairs", slug: "chairs", category: { id: 3, name: "Furniture", slug: "furniture" } };
const own = { id: 7, source: "own", name: "Oak Dining Chair", slug: "oak-dining-chair", cover: "c.jpg", cover_alt: "alt", access_type: "free", size: "1 MB", resolution: "4k", file_bytes: 1048576, sub_category: sub };
const poly = { id: "ph-oak_veneer_01", source: "polyhaven", name: "Oak Veneer 01", texture_slug: "oak-veneer-01", thumbnail: "https://cdn.polyhaven.com/t.png", access_type: "free", size: "60 × 60 cm", sub_category: { id: 9, name: "Wood Floors", slug: "wood-floors", category: { id: 4, name: "Textures", slug: "textures" } } };

test("catalogApiPath maps filters, scope and page", () => {
  const f = { ...filters, search: "oak chair", access: "free", material: "wood", sort: "best" };
  assert.equal(catalogApiPath(f, { category: 3, page: 2 }), "catalog?q=oak+chair&category=3&access=free&material=wood&sort=best&page=2&limit=21");
  assert.equal(catalogApiPath(filters, { subcategory: 5 }), "catalog?subcategory=5&sort=newest&page=1&limit=21");
});

test("catalogApiPath caps the page and the search length", () => {
  assert.match(catalogApiPath(filters, { page: 123456 }), /page=99999&/);
  const path = catalogApiPath({ ...filters, search: "a".repeat(300) }, {});
  assert.equal(new URLSearchParams(path.split("?")[1]).get("q").length, 100);
});

test("toCatalogCard shapes an own item without a source key", () => {
  const card = toCatalogCard(own);
  assert.equal("source" in card, false);
  assert.equal("file_bytes" in card, false);
  assert.equal(card.href, "/furniture/chairs/oak-dining-chair-7");
  assert.deepEqual(card.file, { file_size: 1048576 });
  assert.equal(card.sub_category_name, "Chairs");
  assert.equal(card.cover, "c.jpg");
});

test("toCatalogCard shapes a Poly Haven item like toCatalogItem", () => {
  const card = toCatalogCard(poly);
  assert.equal(card.href, "/textures/wood-floors/oak-veneer-01-texture");
  assert.deepEqual(card, {
    id: "ph-oak_veneer_01",
    name: "Oak Veneer 01",
    href: "/textures/wood-floors/oak-veneer-01-texture",
    thumbnail: "https://cdn.polyhaven.com/t.png",
    access_type: "free",
    size: "60 × 60 cm",
    sub_category_name: "Wood Floors",
    source: "Poly Haven",
  });
  const viaCatalogItem = toCatalogItem(
    poly.sub_category.category,
    poly.sub_category,
    { id: "oak_veneer_01", name: "Oak Veneer 01", slug: "oak-veneer-01" },
  );
  assert.deepEqual(Object.keys(card), Object.keys(viaCatalogItem));
});

test("toPhotoMatch shapes own items and textures, with null for what is missing", () => {
  assert.deepEqual(toPhotoMatch({ ...own, match: "close" }), {
    id: 7,
    name: "Oak Dining Chair",
    href: "/furniture/chairs/oak-dining-chair-7",
    cover: "c.jpg",
    thumbnail: null,
    subCategoryName: "Chairs",
    source: null,
    match: "close",
  });
  assert.deepEqual(toPhotoMatch({ ...poly, match: "related" }), {
    id: "ph-oak_veneer_01",
    name: "Oak Veneer 01",
    href: "/textures/wood-floors/oak-veneer-01-texture",
    cover: null,
    thumbnail: "https://cdn.polyhaven.com/t.png",
    subCategoryName: "Wood Floors",
    source: "Poly Haven",
    match: "related",
  });
});

// Fake backend: answers the queued bodies in order and records every call
async function withFetch(bodies, run) {
  const realFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url, options });
    return new Response(JSON.stringify(bodies.shift()), { status: 200 });
  };
  try {
    return { result: await run(), calls };
  } finally {
    globalThis.fetch = realFetch;
  }
}

const body = (result, extra = {}) => ({
  data: { result, pagination: { total: 2, totalPage: 1, currentPage: 1, limit: 21 }, facets: { material: { wood: 2 } }, ...extra },
});

test("loadCatalogPage skips the data cache for a search, not for browsing", async () => {
  const searching = await withFetch([body([own])], () => loadCatalogPage({ ...filters, search: "oak", sort: "best" }, { category: 3 }));
  assert.equal(searching.calls[0].options.cache, "no-store");
  assert.equal(searching.calls[0].options.next, undefined);

  const browsing = await withFetch([body([own])], () => loadCatalogPage(filters, { category: 3 }));
  assert.ok(browsing.calls[0].options.next.tags.includes("catalog"));
});

test("loadCatalogPage returns the cards and totals", async () => {
  const { result } = await withFetch([body([own, poly], { close_results: true })], () => loadCatalogPage(filters, { category: 3 }));
  assert.equal(result.result.length, 2);
  assert.equal(result.result[0].href, "/furniture/chairs/oak-dining-chair-7");
  assert.equal(result.result[1].source, "Poly Haven");
  assert.equal(result.total, 2);
  assert.equal(result.totalPages, 1);
  assert.deepEqual(result.facets, { material: { wood: 2 } });
  assert.equal(result.closeResults, true);
});

test("subCategoryOwnItems walks pages until the first Poly Haven item", async () => {
  const page = (result, totalPage) => ({ data: { result, pagination: { totalPage } } });
  const { result, calls } = await withFetch(
    [page([own, { ...own, id: 8 }], 3), page([{ ...own, id: 9 }, poly], 3)],
    () => subCategoryOwnItems(7),
  );
  assert.deepEqual(result.map((i) => i.id), [7, 8, 9]);
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /catalog\?subcategory=7&sort=oldest&limit=48&page=1$/);
  assert.match(calls[1].url, /page=2$/);
});

test("subCategoryOwnItems stops at the last page", async () => {
  const { result, calls } = await withFetch([{ data: { result: [own], pagination: { totalPage: 1 } } }], () => subCategoryOwnItems(7));
  assert.equal(result.length, 1);
  assert.equal(calls.length, 1);
});
