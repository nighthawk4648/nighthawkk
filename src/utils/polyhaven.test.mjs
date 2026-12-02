import test from "node:test";
import assert from "node:assert/strict";
import {
  INDEXED,
  INDEXED_SLUGS,
  catalogTextures,
  describeTexture,
  findTexture,
  findTexturesSub,
  getTextures,
  isTextureCategory,
  listTextures,
  loadTextures,
  similarTextures,
  textureMaps,
  textureSizeText,
  tiledSizeText,
  textureSlug,
  textureThumbnail,
  texturePath,
  texturesForSub,
  toCatalogItem,
  withTextureCounts,
} from "./polyhaven.js";

const HOST = "https://dl.polyhaven.org/file/ph-assets/Textures/jpg";
const file = (map, res = "2k", size = 10) => ({
  [res]: { jpg: { url: `${HOST}/${res}/oak_veneer_01/oak_veneer_01_${map}_${res}.jpg`, size } },
});
const files = {
  Diffuse: file("diff"),
  nor_gl: file("nor_gl"),
  Rough: file("rough"),
  AO: file("ao"),
  Displacement: file("disp"),
};
const names = (maps) => maps.map((m) => m.name);

test("slug lowercases and trims separators", () => {
  assert.equal(textureSlug("oak_veneer_01"), "oak-veneer-01");
  assert.equal(textureSlug("__Rock  Wall!!"), "rock-wall");
});

const raw = (name, category, download_count = 0, extra = {}) => ({ name, category, download_count, ...extra });
const catalog = {
  plywood: raw("Plywood", "Wood/Plywood/Birch", 50, { type: 1 }),
  oak_veneer_01: raw("Oak Veneer 01", "Wood/Veneer/Oak Veneer", 90),
  oak_veneer_02: raw("Oak Veneer 02", "Wood/Veneer/Oak Veneer", 20),
  rock_wall: raw("Rock Wall", "Stone/Rock/Rough", 20),
  pine_bark: raw("Pine Bark", "Wood/Bark/Pine", 999),
  forest_floor_01: raw("Forest Floor", "Ground & Terrain/Forest Floor/Leaves", 999),
  book_pattern: raw("Book Pattern", "Paper & Card/Book/Cover", 999),
  new_stuff: raw("New Stuff", "Mystery/Thing/Odd", 1),
  broken: { category: "Wood/Veneer" },
  no_category: { name: "No category" },
  empty: null,
};
const list = listTextures(catalog);
const ids = (items) => items.map((t) => t.id);

test("listTextures drops excluded groups and ids, and malformed entries", () => {
  assert.deepEqual(ids(list), ["oak_veneer_01", "plywood", "oak_veneer_02", "rock_wall", "new_stuff"]);
  assert.deepEqual(listTextures(null), []);
});

test("listTextures sorts by downloads, ties by id, and adds slug and sub", () => {
  assert.deepEqual(ids(list).slice(2, 4), ["oak_veneer_02", "rock_wall"]); // both 20 downloads
  assert.deepEqual(ids(listTextures(Object.fromEntries(Object.entries(catalog).reverse()))), ids(list));
  const [first] = list;
  assert.equal(first.slug, "oak-veneer-01");
  assert.equal(first.sub, "wood");
});

test("listTextures sorts indexed textures first, then by downloads", () => {
  const sorted = listTextures({
    popular: raw("Popular", "Stone/Rock/Rough", 500),
    plywood: raw("Plywood", "Wood/Plywood/Birch", 1),
    oak_veneer_01: raw("Oak Veneer 01", "Wood/Veneer/Oak Veneer", 2),
  });
  assert.deepEqual(ids(sorted), ["oak_veneer_01", "plywood", "popular"]);
});

test("INDEXED has 50 unique slugs that are already slugs", () => {
  assert.equal(Object.values(INDEXED).flat().length, 50);
  assert.equal(INDEXED_SLUGS.size, 50);
  for (const slug of INDEXED_SLUGS) assert.equal(textureSlug(slug), slug);
});

test("every category rule maps to its sub-category, first match wins", () => {
  const cases = {
    "Stone/Slabs & Tiles/Marble": "marble",
    "Stone/Slabs & Tiles/Granite": "tiles",
    "Stone/Slabs & Tiles/Marble Tiles": "tiles", // third level must be exactly Marble
    "Stone/Rock/Rough": "stones",
    "Brick & Block/Brick/Red": "brick",
    "Concrete/Floor/Worn": "concrete",
    "Paper & Card/Paper/Plain": "concrete",
    "Wood/Veneer/Oak": "wood",
    "Textiles & Leather/Leather/Brown": "fabric-leather",
    "Ceramic/Tiles/White": "tiles",
    "Metal/Plate/Dark": "metal",
    "Ground & Terrain/Grass/Leafy": "ground",
    "Asphalt & Bitumen/Road/Clean": "asphalt",
    "Plastic & Rubber/Rubber/Athletic Track Surfaces": "asphalt",
    "Plastic & Rubber/Rubber/Mat": "tiles",
    "Plastic & Rubber/Vinyl & Linoleum/Floor": "tiles",
    "Organic/Cork/Board": "tiles",
    "Plastic & Rubber/Plastic/Smooth": "new-textures",
    "Mystery/Thing/Odd": "new-textures",
  };
  const result = listTextures(Object.fromEntries(Object.entries(cases).map(([c], i) => [`t${i}`, raw(`T${i}`, c)])));
  for (const [category, sub] of Object.entries(cases)) {
    assert.equal(result.find((t) => t.category === category).sub, sub, category);
  }
});

test("findTexture finds by slug and never matches prototype names", () => {
  assert.equal(findTexture(list, "oak-veneer-01").id, "oak_veneer_01");
  assert.equal(findTexture(list, "pine-bark"), null); // excluded
  assert.equal(findTexture(list, "nope"), null);
  for (const slug of ["__proto__", "constructor", "toString"]) {
    assert.equal(findTexture(list, slug), null);
  }
});

test("similarTextures lists the same group first, then the same sub-category, never itself", () => {
  const more = listTextures({
    ...catalog,
    pallet: raw("Pallet", "Wood/Pallet/Old", 100),
    oak_veneer_03: raw("Oak Veneer 03", "Wood/Veneer/Oak Veneer", 1),
  });
  const oak = more.find((t) => t.id === "oak_veneer_01");
  assert.deepEqual(ids(similarTextures(more, oak)), ["oak_veneer_02", "oak_veneer_03", "plywood", "pallet"]); // plywood is indexed, so it sorts before pallet
  assert.deepEqual(ids(similarTextures(more, oak, 2)), ["oak_veneer_02", "oak_veneer_03"]);
  assert.deepEqual(ids(similarTextures(list, list.find((t) => t.id === "new_stuff"))), []);
});

test("textureMaps returns the JPGs in a fixed order", () => {
  assert.deepEqual(names(textureMaps(files, "2k")), [
    "oak_veneer_01_diff_2k.jpg",
    "oak_veneer_01_nor_gl_2k.jpg",
    "oak_veneer_01_rough_2k.jpg",
    "oak_veneer_01_ao_2k.jpg",
    "oak_veneer_01_disp_2k.jpg",
  ]);
  const [first] = textureMaps(files, "2k");
  assert.equal(first.size, 10);
  assert.equal(first.url, `${HOST}/2k/oak_veneer_01/oak_veneer_01_diff_2k.jpg`);
});

test("textureMaps returns nothing without a Diffuse map", () => {
  const { Diffuse, ...rest } = files;
  assert.deepEqual(textureMaps(rest, "2k"), []);
  assert.deepEqual(textureMaps(null, "2k"), []);
});

test("textureMaps skips missing optional maps and includes Metal", () => {
  const { AO, Displacement, ...rest } = files;
  assert.equal(textureMaps(rest, "2k").length, 3);
  const withMetal = textureMaps({ ...files, Metal: file("metal") }, "2k");
  assert.equal(withMetal.at(-1).name, "oak_veneer_01_metal_2k.jpg");
});

test("textureMaps drops files from other hosts, and a bad Diffuse host empties it", () => {
  const evil = { "2k": { jpg: { url: "https://evil.example/oak_rough_2k.jpg", size: 10 } } };
  const maps = textureMaps({ ...files, Rough: evil }, "2k");
  assert.equal(maps.length, 4);
  assert.equal(maps.some((m) => m.url.includes("evil")), false);
  assert.deepEqual(textureMaps({ ...files, Diffuse: evil }, "2k"), []);
});

test("textureMaps with a missing resolution returns nothing", () => {
  assert.deepEqual(textureMaps(files, "4k"), []);
});

test("textureThumbnail sets the size and keeps the other params", () => {
  const texture = { thumbnail_url: "https://cdn.polyhaven.com/asset_img/thumbs/a.png?width=256&height=256&format=webp&v=abc" };
  const url = new URL(textureThumbnail(texture, 1024));
  assert.equal(url.searchParams.get("width"), "1024");
  assert.equal(url.searchParams.get("height"), "1024");
  assert.equal(url.searchParams.get("format"), "webp");
  assert.equal(url.searchParams.get("v"), "abc");
});

test("textureThumbnail rejects other hosts and missing urls", () => {
  assert.equal(textureThumbnail({ thumbnail_url: "https://evil.example/a.png" }, 1024), "");
  assert.equal(textureThumbnail({}, 1024), "");
});

test("textureSizeText uses cm below 10 m and metres from 10 m up", () => {
  assert.equal(textureSizeText([1830.0000429153442, 1830.0000429153442]), "183 × 183 cm");
  assert.equal(textureSizeText([1234, 500]), "123.4 × 50 cm");
  assert.equal(textureSizeText([30000, 30000]), "30 × 30 m");
  assert.equal(textureSizeText([9999, 9999]), "999.9 × 999.9 cm");
  assert.equal(textureSizeText(undefined), "");
});

test("tiledSizeText is the size of an n by n grid", () => {
  assert.equal(tiledSizeText([2000, 2000], 3), "600 × 600 cm");
  assert.equal(tiledSizeText([2000, 2000], 4), "800 × 800 cm");
  assert.equal(tiledSizeText([600, 300], 2), "120 × 60 cm");
  assert.equal(tiledSizeText([5000, 5000], 3), "15 × 15 m");
  assert.equal(tiledSizeText(undefined, 2), "");
});

test("describeTexture is our own text and never uses the Poly Haven description", () => {
  const texture = {
    name: "Oak Veneer 01",
    category: "Wood/Veneer/Oak Veneer",
    dimensions: [1830.0000429153442, 1830.0000429153442],
    attributes: { surface_use: "object", condition: ["clean"] },
    description: "Free 16K oak veneer texture with fine vertical grain",
    tags: ["road"],
  };
  const text = describeTexture(texture);
  assert.match(text, /Oak Veneer 01 is a free PBR wood texture for SketchUp, 183 × 183 cm in real size\./);
  assert.match(text, /Made for objects, with a clean look\./);
  assert.match(describeTexture({ name: "A", attributes: { surface_use: "wall" } }), /Made for wall surfaces\.$/);
  assert.equal(text.includes(texture.description), false);
  assert.equal(text.includes("road"), false);
  assert.equal(describeTexture({ name: "Plain" }), "Plain is a free PBR texture for SketchUp.");
});

const textures = { name: "Textures", slug: "textures", id: 4 };
const sub = (name, extra = {}) => ({ id: 1, name, slug: null, ...extra });
const wood = sub("Wood", { _count: { assets: 3 } });
const oak = list.find((t) => t.id === "oak_veneer_01");

test("isTextureCategory goes by the slugified name", () => {
  assert.equal(isTextureCategory({ name: "Textures" }), true);
  assert.equal(isTextureCategory({ name: " textures " }), true);
  assert.equal(isTextureCategory({ name: "Chairs" }), false);
  assert.equal(isTextureCategory(null), false);
});

test("texturesForSub matches the sub-category name, and a null list gives nothing", () => {
  assert.deepEqual(ids(texturesForSub(list, sub("Wood"))), ["oak_veneer_01", "plywood", "oak_veneer_02"]);
  assert.deepEqual(ids(texturesForSub(list, sub("Fabric Leather"))), []);
  assert.deepEqual(ids(texturesForSub(list, sub("Fabric & Leather"))), []); // slug is fabric-leather
  assert.deepEqual(texturesForSub(null, sub("Wood")), []);
});

test("texturePath uses the slugs, else slugified names, and ends in -texture", () => {
  assert.equal(texturePath(textures, sub("Wood", { slug: "wood-floors" }), oak), "/textures/wood-floors/oak-veneer-01-texture");
  assert.equal(texturePath({ name: "Textures", slug: null }, sub("Fabric & Leather"), oak), "/textures/fabric-leather/oak-veneer-01-texture");
});

test("toCatalogItem is the plain card object", () => {
  const texture = {
    ...oak,
    thumbnail_url: "https://cdn.polyhaven.com/a.png?width=256",
    dimensions: [1830, 1830],
  };
  const item = toCatalogItem(textures, wood, texture);
  assert.deepEqual(item, {
    id: "ph-oak_veneer_01",
    name: "Oak Veneer 01",
    href: "/textures/wood/oak-veneer-01-texture",
    thumbnail: textureThumbnail(texture, 384),
    access_type: "free",
    size: "183 × 183 cm",
    sub_category_name: "Wood",
    source: "Poly Haven",
  });
  assert.match(item.thumbnail, /width=384&height=384/);
});

test("catalogTextures gathers the textures of the given sub-categories", () => {
  const items = catalogTextures(textures, [wood, sub("Stones")], list);
  assert.deepEqual(items.map((i) => i.id), ["ph-oak_veneer_01", "ph-plywood", "ph-oak_veneer_02", "ph-rock_wall"]);
  assert.deepEqual(catalogTextures(textures, [wood], null), []);
});

test("findTexturesSub finds the Textures category and its sub-category by key", () => {
  const nav = [{ name: "Chairs", sub_categories: [wood] }, { ...textures, sub_categories: [wood, sub("Fabric Leather", { id: 2 })] }];
  assert.equal(findTexturesSub(nav, "fabric-leather").sub.id, 2);
  assert.equal(findTexturesSub(nav, "fabric-leather").category, nav[1]);
  assert.equal(findTexturesSub(nav, "marble"), null);
  assert.equal(findTexturesSub([{ name: "Chairs", sub_categories: [wood] }], "wood"), null);
  assert.equal(findTexturesSub(null, "wood"), null);
});

test("withTextureCounts adds to the Textures sub-categories without touching the input", () => {
  const nav = [
    { name: "Chairs", sub_categories: [wood] },
    { ...textures, sub_categories: [wood, sub("Metal"), sub("Stones", { _count: { assets: 0, other: 1 } })] },
  ];
  const before = JSON.stringify(nav);
  const result = withTextureCounts(nav, list);
  assert.equal(JSON.stringify(nav), before);
  assert.notEqual(result, nav);
  assert.equal(result[0], nav[0]); // other categories are untouched
  assert.deepEqual(result[1].sub_categories.map((s) => s._count.assets), [6, 0, 1]); // wood 3 + 3, metal none, stones 1
  assert.equal(result[1].sub_categories[2]._count.other, 1);
  assert.equal(withTextureCounts(nav, null), nav);
});

// loadTextures keeps module state, so these run in order. fetch is stubbed; times are passed in
const HOUR = 60 * 60 * 1000;
const MIN5 = 5 * 60 * 1000;
let calls = 0;
let respond = () => new Response(JSON.stringify(catalog));
const realFetch = globalThis.fetch;
const realError = console.error;
const T0 = 1_000_000;
test.before(() => {
  globalThis.fetch = async (url, options) => {
    calls++;
    assert.equal(url, "https://api.polyhaven.com/assets?t=textures");
    assert.equal(options.headers["User-Agent"], "SketchShaper/1.0");
    return respond();
  };
  console.error = () => {};
});
test.after(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
});

test("getTextures throws on a bad status", async () => {
  respond = () => new Response("no", { status: 503 });
  await assert.rejects(getTextures(), /status: 503/);
  calls = 0;
});

test("loadTextures returns null on failure when there was never a good list, and waits 5 minutes", async () => {
  assert.equal(await loadTextures(T0), null);
  assert.equal(calls, 1);
  assert.equal(await loadTextures(T0 + MIN5 - 1), null);
  assert.equal(calls, 1); // cooldown: no new request
});

test("loadTextures shares one in-flight request and then the memo", async () => {
  respond = () => new Response(JSON.stringify(catalog));
  const [a, b] = await Promise.all([loadTextures(T0 + MIN5), loadTextures(T0 + MIN5)]);
  assert.equal(calls, 2);
  assert.equal(a, b);
  assert.deepEqual(ids(a), ids(list));
  assert.equal(await loadTextures(T0 + MIN5 + HOUR - 1), a);
  assert.equal(calls, 2); // memo, no request
});

test("loadTextures refreshes after an hour and keeps the last good list on failure", async () => {
  const good = await loadTextures(T0 + MIN5 + HOUR - 1);
  respond = () => new Response("no", { status: 500 });
  const stale = T0 + MIN5 + HOUR;
  assert.equal(await loadTextures(stale), good);
  assert.equal(calls, 3);
  assert.equal(await loadTextures(stale + MIN5 - 1), good);
  assert.equal(calls, 3); // cooldown
  respond = () => new Response(JSON.stringify({ only: raw("Only", "Wood/Veneer/Oak") }));
  const fresh = await loadTextures(stale + MIN5);
  assert.equal(calls, 4);
  assert.deepEqual(ids(fresh), ["only"]);
});

test("loadTextures treats an empty list as a failure and keeps the last good list", async () => {
  respond = () => new Response("{}");
  const later = T0 + 2 * MIN5 + 2 * HOUR;
  assert.deepEqual(ids(await loadTextures(later)), ["only"]);
});
