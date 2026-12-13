import { buildPageMetadata } from "./seo.js";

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

export function buildCatalogMetadata({
  pathname,
  baseTitle,
  baseDesc,
  keywords,
  page = 1,
  hasFilters = false,
}) {
  const pageSuffix = page > 1 ? ` - Page ${page}` : "";
  const title = `${baseTitle || "3D Models"}${pageSuffix}`;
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
