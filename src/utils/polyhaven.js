// Poly Haven public API helpers. No Next imports, so node --test can load this file.
import slugify from "./slugify.js";

const API = "https://api.polyhaven.com";
const DOWNLOAD_ORIGIN = "https://dl.polyhaven.org";
const THUMBNAIL_ORIGIN = "https://cdn.polyhaven.com";

// Not tileable or not useful for SketchUp materials
const EXCLUDED_GROUPS = new Set([
  "Ground & Terrain/Forest Floor",
  "Ground & Terrain/Regolith",
  "Ground & Terrain/Snow",
  "Wood/Bark",
  "Organic/Food",
  "Plastic & Rubber/Foam",
]);
// These have no standard color (Diffuse) map, so the download would be empty
const EXCLUDED_IDS = new Set([
  "book_pattern",
  "church_bricks_02",
  "fabric_pattern_05",
  "fabric_pattern_07",
  "leather_red_02",
  "leather_red_03",
]);

// First match wins. Keys are slugify(name) of the site's own Textures sub-categories (IDs and slugs differ per environment)
const SUB_RULES = [
  ["Stone/Slabs & Tiles/Marble", "marble"],
  ["Stone/Slabs & Tiles", "tiles"],
  ["Stone", "stones"],
  ["Brick & Block", "brick"],
  ["Concrete", "concrete"],
  ["Paper & Card", "concrete"],
  ["Wood", "wood"],
  ["Textiles & Leather", "fabric-leather"],
  ["Ceramic", "tiles"],
  ["Metal", "metal"],
  ["Ground & Terrain", "ground"],
  ["Asphalt & Bitumen", "asphalt"],
  ["Plastic & Rubber/Rubber/Athletic Track Surfaces", "asphalt"],
  ["Organic", "tiles"],
  ["Plastic & Rubber/Rubber", "tiles"],
  ["Plastic & Rubber/Vinyl & Linoleum", "tiles"],
];
const subFor = (category) =>
  SUB_RULES.find(([prefix]) => category === prefix || category.startsWith(`${prefix}/`))?.[1] ?? "new-textures";

// Only these may be indexed and are in the sitemap; add about 50 at a time. Keyed by sub-category
export const INDEXED = {
  wood: ["plywood", "laminate-floor-02", "wood-table-001", "oak-veneer-01", "wood-floor", "dark-wood", "kitchen-wood", "synthetic-wood", "wood-floor-deck", "laminate-floor-03", "rosewood-veneer1"],
  brick: ["red-brick", "red-brick-03", "brick-4", "brick-wall-001", "castle-brick-02-red", "large-floor-tiles-02", "stone-brick-wall-001", "pavement-02"],
  concrete: ["concrete-floor-worn-001", "beige-wall-001", "painted-plaster-wall", "white-plaster-02", "concrete-floor-02", "grey-plaster", "gravel-embedded-concrete", "concrete-wall-007"],
  marble: ["marble-01", "floor-tiles-06"],
  tiles: ["granite-tile", "stone-tiles-02", "large-grey-tiles", "tiled-floor-001", "floor-tiles-08", "long-white-tiles", "marble-mosaic-tiles", "clay-roof-tiles-02"],
  stones: ["rustic-stone-wall-02"],
  "fabric-leather": ["brown-leather", "leather-white", "velour-velvet", "rough-linen", "crepe-satin", "ribbed-corduroy", "curly-teddy-natural"],
  metal: ["metal-plate", "corrugated-iron"],
  asphalt: ["clean-asphalt"],
  ground: ["leafy-grass", "gravelly-sand"],
};
export const INDEXED_SLUGS = new Set(Object.values(INDEXED).flat());
export const RESOLUTIONS = ["1k", "2k", "4k"];

// Zip order: color first (a texture without it is useless), then the optional maps
const MAPS = ["Diffuse", "nor_gl", "Rough", "AO", "Displacement", "Metal"];

export const textureSlug = (id) =>
  String(id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

// Server only. Throws on any failure so an outage is never cached as page content.
// 5 s: every page's menu counts wait for this, so a slow Poly Haven must not slow the whole site
export async function getTextures() {
  const response = await fetch(`${API}/assets?t=textures`, {
    headers: { "User-Agent": "SketchShaper/1.0" }, // their terms ask for a name
    signal: AbortSignal.timeout(5000),
    next: { revalidate: 86400 },
  });
  if (!response.ok) throw new Error(`Poly Haven error! status: ${response.status}`);
  return response.json();
}

const LIST_TTL = 60 * 60 * 1000;
const RETRY_AFTER = 5 * 60 * 1000;
let cached = null; // { list, at } of the last good load
let inflight = null;
let failedAt = 0;

// The listed textures, shared by every page. Never throws: on failure it returns the last good list,
// or null if there never was one, and does not try again for 5 minutes
export function loadTextures(now = Date.now()) {
  if (cached && now - cached.at < LIST_TTL) return Promise.resolve(cached.list);
  if (inflight) return inflight;
  if (failedAt && now - failedAt < RETRY_AFTER) return Promise.resolve(cached?.list ?? null);

  inflight = (async () => {
    try {
      const list = listTextures(await getTextures());
      if (!list.length) throw new Error("empty list"); // or every texture page would turn into a 404
      cached = { list, at: now };
      failedAt = 0;
      return list;
    } catch (error) {
      console.error("Poly Haven textures failed to load:", error.message);
      failedAt = now;
      return cached?.list ?? null;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

const twoLevelGroup = (category) => category.split("/").slice(0, 2).join("/");

// textures = the /assets?t=textures object. Indexed first (so the list page links to the indexed pages),
// then most downloaded, ties by id for a stable order
export function listTextures(textures) {
  const list = [];
  for (const [id, texture] of Object.entries(textures ?? {})) {
    if (typeof texture?.name !== "string" || typeof texture.category !== "string") continue;
    if (EXCLUDED_IDS.has(id) || EXCLUDED_GROUPS.has(twoLevelGroup(texture.category))) continue;
    list.push({ ...texture, id, slug: textureSlug(id), sub: subFor(texture.category) });
  }
  return list.sort(
    (a, b) =>
      INDEXED_SLUGS.has(b.slug) - INDEXED_SLUGS.has(a.slug) ||
      (b.download_count ?? 0) - (a.download_count ?? 0) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

export const findTexture = (list, slug) => list.find((texture) => texture.slug === slug) ?? null;

// Same two-level group first, then same sub-category
export function similarTextures(list, texture, count = 5) {
  const group = twoLevelGroup(texture.category);
  const others = list.filter((t) => t.id !== texture.id && t.sub === texture.sub);
  const same = others.filter((t) => twoLevelGroup(t.category) === group);
  const rest = others.filter((t) => twoLevelGroup(t.category) !== group);
  return [...same, ...rest].slice(0, count);
}

export const isTextureCategory = (cat) => slugify(cat?.name) === "textures";

export function texturesForSub(list, sub) {
  const key = slugify(sub.name);
  return (list ?? []).filter((t) => t.sub === key);
}

// The suffix keeps it from looking like an own asset, whose address always ends in -<id>
export const texturePath = (cat, sub, texture) =>
  `/${cat.slug || slugify(cat.name)}/${sub.slug || slugify(sub.name)}/${texture.slug}-texture`;

// The plain object the catalog cards need (it is sent to the browser, so no raw Poly Haven data)
export const toCatalogItem = (cat, sub, texture) => ({
  id: `ph-${texture.id}`,
  name: texture.name,
  href: texturePath(cat, sub, texture),
  thumbnail: textureThumbnail(texture, 384),
  access_type: "free",
  size: textureSizeText(texture.dimensions),
  sub_category_name: sub.name,
  source: "Poly Haven",
});

// Catalog items for the given sub-categories of the Textures category. Own assets are never touched
export function catalogTextures(cat, subs, list) {
  return subs.flatMap((sub) => texturesForSub(list, sub).map((texture) => toCatalogItem(cat, sub, texture)));
}

// The Textures category and its sub-category for a sub key, from the nav tree. null if the site has none
export function findTexturesSub(navCategories, key) {
  const category = (navCategories ?? []).find(isTextureCategory);
  const sub = category?.sub_categories?.find((s) => slugify(s.name) === key);
  return category && sub ? { category, sub } : null;
}

// New nav array with the textures added to each sub-category count. The input is cached data: never mutated
export function withTextureCounts(navCategories, list) {
  if (!list) return navCategories;
  return navCategories.map((cat) =>
    isTextureCategory(cat)
      ? {
          ...cat,
          sub_categories: (cat.sub_categories ?? []).map((sub) => ({
            ...sub,
            _count: { ...sub._count, assets: (sub._count?.assets ?? 0) + texturesForSub(list, sub).length },
          })),
        }
      : cat,
  );
}

// files = JSON of /files/{id}. Returns [] when there is no usable color map
export function textureMaps(files, resolution) {
  const pick = (map) => {
    const file = files?.[map]?.[resolution]?.jpg;
    try {
      const url = new URL(file?.url);
      // Trust boundary: files only come from Poly Haven's download host
      if (url.origin !== DOWNLOAD_ORIGIN) return null;
      return { name: url.pathname.split("/").pop(), url: url.href, size: file.size };
    } catch {
      return null;
    }
  };
  const diffuse = pick(MAPS[0]);
  if (!diffuse) return [];
  return [diffuse, ...MAPS.slice(1).map(pick).filter(Boolean)];
}

export function textureThumbnail(texture, size) {
  try {
    const url = new URL(texture?.thumbnail_url);
    if (url.origin !== THUMBNAIL_ORIGIN) return "";
    url.searchParams.set("width", size);
    url.searchParams.set("height", size);
    return url.toString();
  } catch {
    return "";
  }
}

// dimensions are millimetres [w, h], often floats like 1830.0000429
export function textureSizeText(dimensions) {
  const [w, h] = dimensions ?? [];
  if (!(w > 0) || !(h > 0)) return "";
  const metres = Math.max(w, h) >= 10000;
  const fmt = (mm) => Math.round((mm / (metres ? 1000 : 10)) * 10) / 10;
  return `${fmt(w)} × ${fmt(h)} ${metres ? "m" : "cm"}`;
}

// Size of an n by n grid of the texture, in the same format
export const tiledSizeText = (dimensions, n) => {
  const [w, h] = dimensions ?? [];
  return textureSizeText([w * n, h * n]);
};

// Our own words from facts only: texture.description is copyrighted, tags are unreliable
export function describeTexture(texture) {
  const clean = (value) => [].concat(value ?? []).join(", ").replace(/_/g, " ").toLowerCase();
  const group = clean(texture?.category?.split("/")[0]);
  const size = textureSizeText(texture?.dimensions);
  const use = clean(texture?.attributes?.surface_use);
  const condition = clean(texture?.attributes?.condition);

  let text = `${texture?.name} is a free PBR ${group ? `${group} ` : ""}texture for SketchUp`;
  text += size ? `, ${size} in real size.` : ".";
  if (use) text += ` Made for ${use === "object" ? "objects" : `${use} surfaces`}${condition ? `, with a ${condition} look` : ""}.`;
  return text;
}
