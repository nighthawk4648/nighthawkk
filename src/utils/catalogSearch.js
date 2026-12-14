// Server side: the catalog and suggest answers of the backend, shaped for the pages
import getData from "./getData.js";
import { buildAssetPath } from "./buildAssetPath.js";
import { texturePath } from "./polyhaven.js";
import { ITEMS_PER_PAGE } from "./catalogPagination.js";

export function catalogApiPath(filters, { category, subcategory, page = 1 }) {
  const q = new URLSearchParams();
  // The backend reads 100 characters; the slice keeps a huge URL param from becoming an error page
  if (filters.search) q.set("q", filters.search.slice(0, 100));
  if (category) q.set("category", category);
  if (subcategory) q.set("subcategory", subcategory);
  if (filters.access !== "all") q.set("access", filters.access);
  if (filters.material) q.set("material", filters.material);
  if (filters.style) q.set("style", filters.style);
  q.set("sort", filters.sort);
  // The backend takes at most 5 digits, and a bigger page is past the end anyway
  q.set("page", Math.min(page, 99999));
  q.set("limit", ITEMS_PER_PAGE);
  return `catalog?${q}`;
}

// The card shape the catalog's AssetCard draws. A truthy `source` means Poly Haven there
export function toCatalogCard(item) {
  const sub = item.sub_category;
  if (item.source === "polyhaven") {
    return {
      id: item.id,
      name: item.name,
      href: texturePath(sub.category, sub, { slug: item.texture_slug }),
      thumbnail: item.thumbnail,
      access_type: "free",
      size: item.size,
      sub_category_name: sub.name,
      source: "Poly Haven",
    };
  }
  const { source, file_bytes, ...rest } = item;
  return {
    ...rest,
    file: { file_size: file_bytes },
    href: buildAssetPath(item),
    sub_category_name: sub.name,
  };
}

// A photo-search match as the popup draws it
export function toPhotoMatch(item) {
  const card = toCatalogCard(item);
  return {
    id: card.id,
    name: card.name,
    href: card.href,
    cover: card.cover || null,
    thumbnail: card.thumbnail || null,
    subCategoryName: card.sub_category_name,
    source: card.source || null,
    match: item.match,
  };
}

export async function loadCatalogPage(filters, scope) {
  // Searches skip the data cache: visitors type endless different words and each would stay on disk as a cache entry.
  // Browsing keeps getData's default cache (tag "catalog", which the backend purges when its index changes)
  const body = await getData(
    catalogApiPath(filters, scope),
    filters.search ? { cache: "no-store" } : {},
  );
  const data = body?.data;
  return {
    result: (data?.result ?? []).map(toCatalogCard),
    total: data?.pagination?.total ?? 0,
    totalPages: data?.pagination?.totalPage ?? 0,
    facets: data?.facets ?? {},
    closeResults: Boolean(data?.close_results),
  };
}

// Every own item of a sub-category, oldest first, as the backend sends them
export async function subCategoryOwnItems(subCategoryId) {
  const items = [];
  for (let page = 1; ; page++) {
    const body = await getData(`catalog?subcategory=${subCategoryId}&sort=oldest&limit=48&page=${page}`);
    const list = body?.data?.result ?? [];
    const own = list.filter((item) => item.source === "own");
    items.push(...own);
    // Own items sort first, so a non-own item means the rest are textures
    if (own.length < list.length || page >= (body?.data?.pagination?.totalPage ?? 0)) break;
  }
  return items;
}
