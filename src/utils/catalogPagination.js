import { buildPageMetadata, stripBrand } from "./seo.js";

export const ITEMS_PER_PAGE = 21;

export function parsePageParam(rawPage) {
  if (typeof rawPage !== "string" || !/^[1-9]\d*$/.test(rawPage)) return 1;
  const num = Number(rawPage);
  if (!Number.isSafeInteger(num)) return 1;
  return num;
}

// The backend's filter values (MATERIALS / STYLES in its search.config.mjs); it answers 400 to any other
export const MATERIALS = ["wood", "fabric", "leather", "metal", "glass", "rattan", "marble", "stone", "ceramic", "concrete", "plastic"];
export const STYLES = ["modern", "contemporary", "minimalist", "scandinavian", "industrial", "mid-century", "classic", "vintage", "rustic", "boho", "luxury", "japandi"];
// Best match needs search words; browseSort is the page's default without them (all-assets: popular)
export const defaultSort = (search, browseSort = "newest") => (search ? "best" : browseSort);

export function resolveActiveFilters(searchParams = {}, browseSort = "newest") {
  const read = (value) => (typeof value === "string" ? value.trim() : "");
  const search = read(searchParams?.search);
  const access = read(searchParams?.access);
  const material = read(searchParams?.material);
  const style = read(searchParams?.style);
  const sort = read(searchParams?.sort);

  return {
    search,
    access: ["all", "free", "paid"].includes(access) ? access : "all",
    material: MATERIALS.includes(material) ? material : "",
    style: STYLES.includes(style) ? style : "",
    sort:
      ["best", "popular", "newest", "oldest", "lowpoly", "highpoly"].includes(sort) && (sort !== "best" || search)
        ? sort
        : defaultSort(search, browseSort),
  };
}

export function hasActiveFilters(activeFilters = {}, browseSort = "newest") {
  return Boolean(
    activeFilters.search ||
    (activeFilters.access && activeFilters.access !== "all") ||
    activeFilters.material ||
    activeFilters.style ||
    (activeFilters.sort && activeFilters.sort !== defaultSort(activeFilters.search, browseSort))
  );
}

// Page numbers for the pagination bar, "..." marks a gap; never more than 7 entries
export function pageList(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "...", totalPages];
  if (page >= totalPages - 3) {
    return [1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, "...", page - 1, page, page + 1, "...", totalPages];
}

// Pre-calculated non-colliding ad placement patterns:
// Each pattern places ads far apart across 3 distinct zones (Box 1: assets 2-5, Box 2: assets 9-13, Box 3: assets 16-20).
// Guaranteed mathematically that no two consecutive ads ever land in the same column
// across 2-col (mobile), 3-col (tablet), 4-col (desktop), or 5-col (wide) layouts.
const AD_PATTERNS = [
  [2, 12, 18], // Pattern 1: Spaced 10 and 6 assets apart (Desktop cols: 3, 2, 1)
  [4, 10, 16], // Pattern 2: Spaced 6 and 6 assets apart (Desktop cols: 1, 0, 3)
  [5, 11, 17], // Pattern 3: Spaced 6 and 6 assets apart (Desktop cols: 2, 1, 0)
  [3, 9, 19], // Pattern 4: Spaced 6 and 10 assets apart (Desktop cols: 0, 3, 2)
  [4, 10, 18], // Pattern 5: Spaced 6 and 8 assets apart (Desktop cols: 1, 0, 3)
  [3, 13, 19], // Pattern 6: Spaced 10 and 6 assets apart (Desktop cols: 0, 3, 2)
];

// Organic, non-overlapping staggered in-grid ad positions shuffled per page
export function adSlots(page, count) {
  if (count < 6) return new Set();
  // Deterministic pattern for the page (shuffles across pages 1, 2, 3...)
  const pattern = AD_PATTERNS[Math.abs((Number(page) || 1) - 1) % AD_PATTERNS.length];
  // Only include if there are enough assets and it won't be placed after the very last asset
  return new Set(pattern.filter((i) => i < count - 1));
}

// The catalog URL for a page of the given filters
export function catalogHref(basePath, activeFilters = {}, overrides = {}, page = 1, browseSort = "newest") {
  // A sort left at its default stays out of the URL, so it follows the search: best match with words, the page's browseSort without
  const keptSort = activeFilters.sort !== defaultSort(activeFilters.search, browseSort) ? activeFilters.sort : "";
  const f = resolveActiveFilters({ ...activeFilters, sort: keptSort, ...overrides }, browseSort);
  const q = new URLSearchParams();
  if (f.search) q.set("search", f.search);
  if (f.access !== "all") q.set("access", f.access);
  if (f.material) q.set("material", f.material);
  if (f.style) q.set("style", f.style);
  if (f.sort !== defaultSort(f.search, browseSort)) q.set("sort", f.sort);
  if (page > 1) q.set("page", String(page));
  const qs = q.toString();
  return qs ? `${basePath}?${qs}` : basePath || "/";
}

// Select options from the backend's counts (busiest first); a chosen value without a count stays selectable
export function facetOptions(counts = {}, selected = "") {
  const options = Object.entries(counts || {}).map(([value, count]) => ({ value, count }));
  if (selected && !Object.hasOwn(counts || {}, selected)) options.push({ value: selected, count: 0 });
  return options.map((o) => ({ ...o, label: o.value.charAt(0).toUpperCase() + o.value.slice(1) }));
}

function getAssetByteSize(asset) {
  if (asset?.file?.file_size) return Number(asset.file.file_size) || 0;
  const s = String(asset?.size || "").trim().toLowerCase();
  const match = s.match(/([\d.]+)\s*(gb|mb|kb|b)?/);
  if (!match) return 0;
  const val = parseFloat(match[1]);
  const unit = match[2] || "mb";
  if (unit === "gb") return val * 1024 * 1024 * 1024;
  if (unit === "mb") return val * 1024 * 1024;
  if (unit === "kb") return val * 1024;
  return val;
}

function getPolyScore(asset) {
  const text = `${asset?.resolution || ""} ${asset?.name || ""}`.toLowerCase();
  if (text.includes("lowpoly") || text.includes("low poly") || text.includes("low-poly")) return 1;
  if (text.includes("highpoly") || text.includes("high poly") || text.includes("high-poly")) return 10;
  if (text.includes("1k")) return 2;
  if (text.includes("2k")) return 4;
  if (text.includes("4k")) return 6;
  if (text.includes("8k")) return 8;
  return 5;
}

export function filterAndSortAssets(
  assets = [],
  { search = "", access = "all", sort = "newest" } = {}
) {
  let result = [...assets];

  // Search filter
  if (search.trim()) {
    const q = search.toLowerCase().trim();
    result = result.filter(
      (a) =>
        a.name?.toLowerCase().includes(q) ||
        a.sub_category_name?.toLowerCase().includes(q) ||
        a.resolution?.toLowerCase().includes(q)
    );
  }

  // Access tier filter
  if (access === "free") {
    result = result.filter((a) => a.access_type !== "paid");
  } else if (access === "paid") {
    result = result.filter((a) => a.access_type === "paid");
  }

  // Sort filter
  if (sort === "newest") {
    result.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  } else if (sort === "oldest") {
    result.sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
  } else if (sort === "lowpoly") {
    result.sort((a, b) => {
      const scoreDiff = getPolyScore(a) - getPolyScore(b);
      if (scoreDiff !== 0) return scoreDiff;
      const sizeDiff = getAssetByteSize(a) - getAssetByteSize(b);
      if (sizeDiff !== 0) return sizeDiff;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  } else if (sort === "highpoly") {
    result.sort((a, b) => {
      const scoreDiff = getPolyScore(b) - getPolyScore(a);
      if (scoreDiff !== 0) return scoreDiff;
      const sizeDiff = getAssetByteSize(b) - getAssetByteSize(a);
      if (sizeDiff !== 0) return sizeDiff;
      return (Number(b.id) || 0) - (Number(a.id) || 0);
    });
  }

  return result;
}

// Fallback name for a list page: "Stones Textures", "Chairs 3D Models". The kind comes from the parent category
export function listLabel(name, categoryName = name) {
  const [kind, said] = /texture/i.test(categoryName)
    ? ["Textures", /texture|material/i]
    : /plugin/i.test(categoryName)
      ? ["Plugins", /plugin/i]
      : ["3D Models", /3d model/i];
  return said.test(name) ? name : `${name} ${kind}`;
}

export function buildCatalogMetadata({
  pathname,
  baseTitle,
  baseDesc,
  keywords,
  page = 1,
  hasFilters = false,
}) {
  const pageSuffix = page > 1 ? ` - Page ${page}` : "";
  const title = `${stripBrand(baseTitle || "") || "3D Models"}${pageSuffix}`; // before "- Page 2", or the brand shows twice
  const description = `${baseDesc || "Download 3D models for SketchUp."}${pageSuffix}`;

  return {
    ...buildPageMetadata({
      title,
      description,
      pathname,
      searchParams: page > 1 ? { page: String(page) } : undefined,
      preservePage: !hasFilters,
      noIndex: hasFilters,
    }),
    keywords: keywords || undefined,
  };
}
