// Server side: the catalog and suggest answers of the backend, shaped for the pages
import getData from "./getData.js";
import { toCatalogCard, toPhotoMatch } from "./catalogCard.js";
import { ITEMS_PER_PAGE } from "./catalogPagination.js";

export { toCatalogCard, toPhotoMatch };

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
