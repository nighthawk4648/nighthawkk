"use client";

import { useMemo, useOptimistic, startTransition } from "react";
import { useRouter } from "next/navigation";
import AdUnit from "@/components/Shared/GoogleAdsense/AdUnit";
import ResponsiveBannerAd from "@/components/Shared/GoogleAdsense/ResponsiveBannerAd";
import CollapsibleHtml from "@/components/Shared/CollapsibleHtml";
import { sideAdSize, tallBannerSize } from "@/utils/adSize";
import { hasActiveFilters, catalogHref } from "@/utils/catalogPagination";
import { countCategoryAssets } from "@/utils/catalogCounts";
import AccessSwitch from "./AccessSwitch";
import CatalogBreadcrumb from "./CatalogBreadcrumb";
import CatalogGrid from "./CatalogGrid";
import CatalogPagination from "./CatalogPagination";
import CatalogSearchBar from "./CatalogSearchBar";
import CategoryChips from "./CategoryChips";
import CategoryTree from "./CategoryTree";
import SortSelect from "./SortSelect";

export default function CatalogLayout({
  activeCategoryId = null,
  activeSubCategoryId = null,
  initialCategoryData = null,
  initialSubCategoryData = null,
  navCategories = [],
  serverAssets = null,
  page = 1,
  totalPages: serverTotalPages = null,
  totalCount: serverTotalCount = null,
  activeFilters = { search: "", access: "all", sort: "newest" },
  basePath = "",
  facets = {},
  closeResults = false,
  browseSort = "newest",
}) {
  const router = useRouter();

  // Sidebar tree comes from the server (categories/nav); no client request
  const categories = useMemo(() => {
    const list = navCategories.length
      ? navCategories
      : initialCategoryData?.data
        ? [initialCategoryData.data]
        : [];
    return [...list].sort((a, b) => (Number(a.id) || 0) - (Number(b.id) || 0));
  }, [navCategories, initialCategoryData]);

  // Total count of all assets across all categories and subcategories
  const totalCatalogAssetsCount = useMemo(() => {
    return categories.reduce((total, cat) => total + countCategoryAssets(cat), 0);
  }, [categories]);

  // Display derivations: the server already filtered, sorted and sliced this page
  const displayAssets = serverAssets || [];
  const displayPage = page || 1;
  const displayTotalPages = serverTotalPages ?? 0;
  const displayTotalCount = serverTotalCount ?? displayAssets.length;

  const filtersActive = hasActiveFilters(activeFilters, browseSort);

  // Current active labels for breadcrumbs
  const currentCategory = useMemo(() => {
    return (
      categories.find((c) => Number(c.id) === Number(activeCategoryId)) ||
      initialCategoryData?.data
    );
  }, [categories, activeCategoryId, initialCategoryData]);

  // Prefer the server-loaded subcategory: nav rows have no short_description
  const currentSubCategory = useMemo(() => {
    return (
      initialSubCategoryData?.data ||
      currentCategory?.sub_categories?.find(
        (s) => Number(s.id) === Number(activeSubCategoryId),
      )
    );
  }, [currentCategory, activeSubCategoryId, initialSubCategoryData]);

  // Active admin panel description (Category or SubCategory short_description)
  const activeDescription = useMemo(() => {
    if (activeSubCategoryId && currentSubCategory?.short_description) {
      return currentSubCategory.short_description;
    }
    if (activeCategoryId && currentCategory?.short_description) {
      return currentCategory.short_description;
    }
    return null;
  }, [
    activeSubCategoryId,
    currentSubCategory,
    activeCategoryId,
    currentCategory,
  ]);

  const searchPlaceholder = currentSubCategory
    ? `Search in ${currentSubCategory.name}`
    : currentCategory
      ? `Search in ${currentCategory.name}`
      : "Search all assets";

  // Build full query string for pagination links and filter navigations
  const buildUrl = (targetPage, filterOverrides = {}) =>
    catalogHref(
      basePath || (typeof window !== "undefined" ? window.location.pathname : ""),
      activeFilters,
      filterOverrides,
      targetPage,
      browseSort,
    );

  const handleSearch = (search) => router.push(buildUrl(1, { search }));

  // The highlight moves on tap; it follows the URL again once the new page has loaded
  const [shownAccess, setShownAccess] = useOptimistic(activeFilters.access || "all");
  const handleAccessChange = (value) =>
    startTransition(() => {
      setShownAccess(value);
      router.push(buildUrl(1, { access: value }));
    });

  const handleSortChange = (sort) => {
    router.push(buildUrl(1, { sort }));
  };

  const handleResetFilters = () => {
    const base =
      basePath ||
      (typeof window !== "undefined" ? window.location.pathname : "/");
    router.push(base);
  };

  return (
    <div className="w-full min-h-screen text-fg font-sans pt-8 sm:pt-10 pb-16 relative bg-transparent">
      {/* Centered Master Container (fluid gutters matching navbar) */}
      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 md:px-[0.5in] relative z-10">
        {/* 2-Column Asymmetric Split: Sticky Sidebar (Left) + Main Catalog (Right) */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <aside className="hidden lg:block lg:w-64 xl:w-72 lg:sticky lg:top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 shrink-0">
            <div className="space-y-4">
              <CategoryTree
                categories={categories}
                activeCategoryId={activeCategoryId}
                activeSubCategoryId={activeSubCategoryId}
                totalCount={totalCatalogAssetsCount}
                onReset={handleResetFilters}
              />

              <AdUnit slot="5146613914" sizeFor={sideAdSize} minHeight="min-h-[260px]" />
            </div>
          </aside>

          <main className="flex-1 min-w-0 space-y-4 w-full">
            {/* Title, then the ad bar; beside each other once both fit. No bar on phones. */}
            <div className="flex flex-col min-[1800px]:flex-row min-[1800px]:items-center min-[1800px]:justify-between gap-3 sm:gap-4 pb-1">
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-fg font-sans">
                  {currentSubCategory
                    ? currentSubCategory.name
                    : currentCategory
                      ? currentCategory.name
                      : "All Assets"}
                </h1>
              </div>

              <div className="hidden sm:block w-full min-[1800px]:max-w-[1110px] min-[1800px]:shrink-0">
                <AdUnit
                  slot="2114378043"
                  sizeFor={tallBannerSize}
                  minHeight="min-h-[100px] lg:min-h-[260px]"
                  className="overflow-hidden"
                />
              </div>
            </div>

            {/* MOBILE DEDICATED CONTROL SUITE (< lg) */}
            <div className="lg:hidden space-y-3 w-full">
              <CatalogSearchBar
                variant="phone"
                initialValue={activeFilters.search || ""}
                placeholder={searchPlaceholder}
                onSearch={handleSearch}
              />

              <CategoryChips
                categories={categories}
                currentCategory={currentCategory}
                activeCategoryId={activeCategoryId}
                activeSubCategoryId={activeSubCategoryId}
                totalCount={totalCatalogAssetsCount}
              />

              {/* Mobile Access switch and Sort (50/50 split) */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 w-full">
                <AccessSwitch
                  name="access-phone"
                  value={shownAccess}
                  onChange={handleAccessChange}
                  className="h-11 text-xs"
                />

                <SortSelect
                  variant="phone"
                  value={activeFilters.sort || "newest"}
                  hasSearch={Boolean(activeFilters.search)}
                  onChange={handleSortChange}
                />

              </div>
            </div>

            {/* DESKTOP CONSOLIDATED FILTER TOOLBAR (>= lg) */}
            <div className="hidden lg:grid grid-cols-[minmax(max-content,1fr)_minmax(0,560px)_minmax(max-content,1fr)] items-center gap-3 rounded-tile p-1.5 border border-hairline bg-surface/60">
              <AccessSwitch
                name="access-desktop"
                value={shownAccess}
                onChange={handleAccessChange}
                className="h-11 text-xs justify-self-start"
              />

              <CatalogSearchBar
                variant="desktop"
                initialValue={activeFilters.search || ""}
                placeholder={searchPlaceholder}
                onSearch={handleSearch}
              />

              <SortSelect
                variant="desktop"
                value={activeFilters.sort || "newest"}
                hasSearch={Boolean(activeFilters.search)}
                onChange={handleSortChange}
              />
            </div>

            {closeResults && (
              <p className="text-xs font-mono text-fg-secondary px-0.5">
                No exact matches for &ldquo;{activeFilters.search}&rdquo;. Showing{" "}
                {displayTotalCount} close {displayTotalCount === 1 ? "match" : "matches"}
              </p>
            )}

            <CatalogBreadcrumb
              currentCategory={currentCategory}
              currentSubCategory={currentSubCategory}
              showClear={Boolean(activeFilters.search)}
              onClearSearch={() => handleSearch("")}
            />

            <CatalogGrid
              assets={displayAssets}
              page={displayPage}
              currentCategory={currentCategory}
              currentSubCategory={currentSubCategory}
              filtersActive={filtersActive}
              onReset={handleResetFilters}
            />

            <CatalogPagination
              page={displayPage}
              totalPages={displayTotalPages}
              totalCount={displayTotalCount}
              hrefFor={buildUrl}
            />

            <ResponsiveBannerAd fixedSize />

            {/* Admin Panel Description (Rendered directly after pagination) */}
            {activeDescription && (
              <section className="mt-8 p-5 sm:p-6 rounded-panel border border-hairline bg-surface/60 space-y-3">
                <h2 className="text-xs font-mono text-fg-secondary font-semibold">
                  Overview ·{" "}
                  {currentSubCategory?.name ||
                    currentCategory?.name ||
                    "Catalog"}
                </h2>

                <CollapsibleHtml
                  key={`${activeCategoryId}-${activeSubCategoryId}`}
                  html={activeDescription}
                />
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
