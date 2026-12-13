"use client";

import React, { useState, useEffect, useRef, useMemo, useOptimistic, startTransition, ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buildAssetPath } from "@/utils/buildAssetPath";
import {
  FiSearch,
  FiCamera,
  FiChevronDown,
  FiChevronUp,
  FiChevronRight,
  FiChevronLeft,
  FiPackage,
  FiFilter,
  FiX,
  FiBox,
  FiGrid,
} from "react-icons/fi";
import { sanitizeHtml } from "@/utils/sanitizeHtml";
import InFeedAd from "@/components/Shared/GoogleAdsense/InFeedAd";
import ResponsiveBannerAd from "@/components/Shared/GoogleAdsense/ResponsiveBannerAd";
import CatalogGridAd from "@/components/Shared/GoogleAdsense/CatalogGridAd";
import { formatAssetSize } from "@/utils/formatAssetSize";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { keepCardImage } from "@/utils/cardImage";
import { categoryPath, subCategoryPath } from "@/utils/paths";
import { ITEMS_PER_PAGE, hasActiveFilters, catalogHref } from "@/utils/catalogPagination";

// Nav tree rows carry a count; full rows carry the asset list. Accept both.
const countAssets = (sub) => sub?._count?.assets ?? sub?.assets?.length ?? 0;

const ALL_ASSETS_PATH = "/all-assets";

// The access switch's options; the highlight takes each card badge's colours
const ACCESS_OPTIONS = [
  { value: "all", label: "All", highlight: "bg-tint-3 border-hairline-strong", text: "text-fg" },
  { value: "free", label: "Free", highlight: "bg-free border-free", text: "text-white" },
  { value: "paid", label: "PRO", highlight: "bg-pro border-pro", text: "text-canvas" },
];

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
  const searchInputRef = useRef(null);
  const catalogTopRef = useRef(null);

  // States
  const [searchInputValue, setSearchInputValue] = useState(
    activeFilters.search || "",
  );
  const [expandedCategories, setExpandedCategories] = useState(() =>
    activeCategoryId ? { [Number(activeCategoryId)]: true } : {},
  );
  const [mounted, setMounted] = useState(false);
  const [isOverviewExpanded, setIsOverviewExpanded] = useState(false);
  const [isLongDescription, setIsLongDescription] = useState(false);
  const descriptionRef = useRef(null);
  const catRowRef = useRef(null);
  const subRowRef = useRef(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsOverviewExpanded(false);
  }, [activeCategoryId, activeSubCategoryId]);

  // Centre the active chip inside each phone row; scrollLeft keeps the page still.
  useEffect(() => {
    [catRowRef.current, subRowRef.current].forEach((row) => {
      const chip = row?.querySelector('[aria-current="page"]');
      if (chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    });
  }, [activeCategoryId, activeSubCategoryId]);

  useEffect(() => {
    setSearchInputValue(activeFilters.search || "");
  }, [activeFilters.search]);

  // Keyboard shortcut: Press / to focus catalog search input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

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
    return categories.reduce(
      (total, cat) =>
        total +
        (cat.sub_categories?.reduce(
          (sum, s) => sum + countAssets(s),
          0,
        ) || 0),
      0,
    );
  }, [categories]);

  // Automatically expand active category
  useEffect(() => {
    if (activeCategoryId) {
      setExpandedCategories((prev) => ({
        ...prev,
        [Number(activeCategoryId)]: true,
      }));
    }
  }, [activeCategoryId]);

  const toggleCategoryExpand = (catId, e) => {
    e.preventDefault();
    e.stopPropagation();
    setExpandedCategories((prev) => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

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

  // Measure description element height to conditionally enable mobile see more toggle
  useEffect(() => {
    if (descriptionRef.current) {
      setIsLongDescription(descriptionRef.current.scrollHeight > 160);
    }
  }, [activeDescription]);

  // Build full query string for pagination links and filter navigations
  const buildUrl = (targetPage, filterOverrides = {}) =>
    catalogHref(
      basePath || (typeof window !== "undefined" ? window.location.pathname : ""),
      activeFilters,
      filterOverrides,
      targetPage,
      browseSort,
    );

  const handleSearchSubmit = (e) => {
    e?.preventDefault?.();
    const trimmed = searchInputValue.trim();
    router.push(buildUrl(1, { search: trimmed }));
  };

  const handleClearSearch = () => {
    setSearchInputValue("");
    router.push(buildUrl(1, { search: "" }));
  };

  // The highlight moves on tap; it follows the URL again once the new page has loaded
  const [shownAccess, setShownAccess] = useOptimistic(activeFilters.access || "all");
  const handleAccessChange = (value) =>
    startTransition(() => {
      setShownAccess(value);
      router.push(buildUrl(1, { access: value }));
    });

  // Native radios give the keyboard and screen reader behaviour; name keeps the phone and desktop groups apart
  const renderAccessSwitch = (name, className) => {
    const index = Math.max(0, ACCESS_OPTIONS.findIndex((o) => o.value === shownAccess));
    return (
      <div
        role="radiogroup"
        aria-label="Access"
        className={`relative grid grid-cols-3 p-0.5 rounded-control bg-surface/50 border border-hairline ${className}`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-y-0.5 left-0.5 w-[calc((100%-0.25rem)/3)] rounded-tag border transition-[transform,background-color,border-color] duration-300 ease-out ${ACCESS_OPTIONS[index].highlight}`}
          style={{ transform: `translateX(${index * 100}%)` }}
        />
        {ACCESS_OPTIONS.map((o) => (
          <label
            key={o.value}
            className={`relative flex items-center justify-center px-3 rounded-tag font-mono font-semibold cursor-pointer transition-colors has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-action/60 ${
              shownAccess === o.value ? o.text : "text-fg-secondary hover:text-fg"
            }`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={shownAccess === o.value}
              onChange={() => handleAccessChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    );
  };

  const renderSearchBar = (variant) => (
    <form
      onSubmit={handleSearchSubmit}
      role="search"
      className={`flex items-center w-full h-11 rounded-control bg-tint-2 border border-hairline hover:border-hairline-strong focus-within:border-hairline-strong focus-within:ring-2 focus-within:ring-action/30 transition-colors`}
    >
      <button
        type="submit"
        aria-label="Search"
        className="h-full pl-3 pr-2 flex items-center text-fg-muted hover:text-fg transition-colors cursor-pointer"
      >
        <FiSearch className="w-4 h-4" />
      </button>
      <input
        ref={variant === "desktop" ? searchInputRef : undefined}
        type="search"
        enterKeyHint="search"
        placeholder={
          currentSubCategory
            ? `Search in ${currentSubCategory.name}`
            : currentCategory
              ? `Search in ${currentCategory.name}`
              : "Search all assets"
        }
        value={searchInputValue}
        onChange={(e) => setSearchInputValue(e.target.value)}
        className={`flex-1 min-w-0 h-full bg-transparent text-fg placeholder:text-fg-muted font-sans focus:outline-none [&::-webkit-search-cancel-button]:hidden ${variant === "phone" ? "text-base" : "text-sm"}`}
      />
      {searchInputValue ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={handleClearSearch}
          className="w-7 h-7 shrink-0 rounded-tag flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
        >
          <FiX className="w-3.5 h-3.5" />
        </button>
      ) : (
        variant === "desktop" && (
          <div className="flex items-center shrink-0 pointer-events-none">
            <kbd className="px-1.5 py-0.5 rounded-tag text-[11px] font-mono text-fg-muted bg-tint-2 border border-hairline">
              /
            </kbd>
          </div>
        )
      )}
      <span aria-hidden="true" className="w-px h-5 bg-hairline-strong mx-2 shrink-0" />
      {/* Opens the navbar's search popup, which handles photos (picker, drop, paste) */}
      <button
        type="button"
        aria-label="Search by photo"
        title="Search by photo"
        onClick={() => window.dispatchEvent(new CustomEvent("open-search-modal"))}
        className="w-9 h-9 mr-1 shrink-0 rounded-tag flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
      >
        <FiCamera className="w-4 h-4" />
      </button>
    </form>
  );

  const handleSortChange = (e) => {
    router.push(buildUrl(1, { sort: e.target.value }));
  };

  const handleResetFilters = () => {
    const base =
      basePath ||
      (typeof window !== "undefined" ? window.location.pathname : "/");
    router.push(base);
  };

  // Pre-calculated non-colliding ad placement patterns:
  // Each pattern places ads far apart across 3 distinct zones (Box 1: assets 2-5, Box 2: assets 9-13, Box 3: assets 16-20).
  // Guaranteed mathematically that no two consecutive ads ever land in the same column
  // across 2-col (mobile), 3-col (tablet), 4-col (desktop), or 5-col (wide) layouts.
  const AD_PLACEMENT_PATTERNS = useMemo(
    () => [
      [2, 12, 18], // Pattern 1: Spaced 10 and 6 assets apart (Desktop cols: 3, 2, 1)
      [4, 10, 16], // Pattern 2: Spaced 6 and 6 assets apart (Desktop cols: 1, 0, 3)
      [5, 11, 17], // Pattern 3: Spaced 6 and 6 assets apart (Desktop cols: 2, 1, 0)
      [3, 9, 19], // Pattern 4: Spaced 6 and 10 assets apart (Desktop cols: 0, 3, 2)
      [4, 10, 18], // Pattern 5: Spaced 6 and 8 assets apart (Desktop cols: 1, 0, 3)
      [3, 13, 19], // Pattern 6: Spaced 10 and 6 assets apart (Desktop cols: 0, 3, 2)
    ],
    [],
  );

  // Organic, non-overlapping staggered in-grid ad positions shuffled per page
  const adIndices = useMemo(() => {
    const count = displayAssets.length;
    if (count < 6) return new Set();

    // Select deterministic pattern for current page (shuffles across pages 1, 2, 3...)
    const pageNum = Number(displayPage) || 1;
    const patternIndex = Math.abs(pageNum - 1) % AD_PLACEMENT_PATTERNS.length;
    const pattern = AD_PLACEMENT_PATTERNS[patternIndex];

    const indices = [];
    for (let i = 0; i < pattern.length; i++) {
      const targetIndex = pattern[i];
      // Only include if there are enough assets and it won't be placed after the very last asset
      if (targetIndex < count - 1) {
        indices.push(targetIndex);
      }
    }

    return new Set(indices);
  }, [displayPage, displayAssets.length, AD_PLACEMENT_PATTERNS]);

  const renderPaginationPills = () => {
    if (displayTotalPages <= 1) return null;

    const pills = [];
    const maxVisible = 7;

    if (displayTotalPages <= maxVisible) {
      for (let i = 1; i <= displayTotalPages; i++) {
        pills.push(i);
      }
    } else {
      if (displayPage <= 4) {
        pills.push(1, 2, 3, 4, 5, "...", displayTotalPages);
      } else if (displayPage >= displayTotalPages - 3) {
        pills.push(
          1,
          "...",
          displayTotalPages - 4,
          displayTotalPages - 3,
          displayTotalPages - 2,
          displayTotalPages - 1,
          displayTotalPages,
        );
      } else {
        pills.push(
          1,
          "...",
          displayPage - 1,
          displayPage,
          displayPage + 1,
          "...",
          displayTotalPages,
        );
      }
    }

    return pills.map((pill, idx) => {
      if (pill === "...") {
        return (
          <span
            key={`ellipsis-${idx}`}
            className="px-2 py-1 text-xs font-mono text-fg-muted select-none"
          >
            ...
          </span>
        );
      }

      const isCurrent = pill === displayPage;
      return (
        <a
          key={pill}
          href={buildUrl(pill)}
          className={`min-w-8 h-8 px-2 rounded-control text-xs font-mono font-medium transition-colors inline-flex items-center justify-center cursor-pointer ${
            isCurrent
              ? "bg-action text-black font-semibold border border-action"
              : "bg-canvas/60 text-fg-secondary hover:text-fg hover:bg-tint-3 border border-hairline"
          }`}
          aria-label={`Page ${pill}`}
          aria-current={isCurrent ? "page" : undefined}
        >
          {pill}
        </a>
      );
    });
  };

  // Category Tree Accordion (Shared by desktop sidebar and mobile bottom sheet)
  const renderCategoryTree = (onItemClick = null) => (
    <div className="space-y-1">
      {/* All Assets Row */}
      <Link
        href={ALL_ASSETS_PATH}
        onClick={() => onItemClick?.()}
        className={`flex items-center justify-between min-h-12 px-2.5 py-2 rounded-control text-sm transition-colors ${
          !activeCategoryId && !activeSubCategoryId
            ? "bg-tint-3 text-fg font-semibold"
            : "text-fg-secondary hover:text-fg hover:bg-tint-2"
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-control bg-canvas/60 border border-hairline flex items-center justify-center shrink-0">
            <FiGrid className="w-4 h-4 text-fg-secondary" />
          </div>
          <span className="truncate font-sans font-medium">All Assets</span>
        </div>
        <span className="text-xs font-mono text-fg-secondary shrink-0 ml-1">
          {totalCatalogAssetsCount}
        </span>
      </Link>

      {/* Dynamic Categories */}
      {categories.map((cat) => {
        const isCatActive = Number(cat.id) === Number(activeCategoryId);
        const isExpanded = !!expandedCategories[cat.id];
        const subCount = cat.sub_categories?.length || 0;
        const assetCount =
          cat.sub_categories?.reduce(
            (sum, s) => sum + countAssets(s),
            0,
          ) || 0;

        return (
          <div key={cat.id} className="space-y-0.5">
            <div
              className={`flex items-center justify-between px-2.5 py-2 rounded-control text-sm transition-colors group ${
                isCatActive && !activeSubCategoryId
                  ? "bg-tint-3 text-fg font-semibold"
                  : "text-fg-secondary hover:text-fg hover:bg-tint-2"
              }`}
            >
              <Link
                href={categoryPath(cat)}
                onClick={() => onItemClick?.()}
                className="flex items-center gap-2.5 min-w-0 flex-1"
              >
                <div className="w-7 h-7 rounded-control overflow-hidden bg-canvas/60 border border-hairline shrink-0 relative flex items-center justify-center">
                  {cat.image ? (
                    <Image
                      src={getOriginalImageUrl(cat.image)}
                      alt={cat.name}
                      width={28}
                      height={28}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs font-mono text-fg-muted">
                      3D
                    </span>
                  )}
                </div>
                <span className="truncate font-sans font-medium">
                  {cat.name}
                </span>
              </Link>

              <div className="flex items-center gap-1.5 shrink-0 ml-1">
                <span className="text-xs font-mono text-fg-secondary">
                  {assetCount}
                </span>
                {subCount > 0 && (
                  <button
                    type="button"
                    onClick={(e) => toggleCategoryExpand(cat.id, e)}
                    className="w-8 h-8 rounded-control flex items-center justify-center hover:bg-tint-3 transition-colors cursor-pointer text-fg-secondary"
                    aria-label="Toggle subcategories"
                  >
                    {isExpanded ? (
                      <FiChevronDown className="w-4 h-4" />
                    ) : (
                      <FiChevronRight className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {/* Subcategories Accordion Indent */}
            {isExpanded && subCount > 0 && (
              <div className="ml-8 pl-3 border-l border-hairline space-y-1 pt-1 pb-1.5">
                {cat.sub_categories.map((sub) => {
                  const isSubActive =
                    Number(sub.id) === Number(activeSubCategoryId);
                  const subAssetCount = countAssets(sub);

                  return (
                    <Link
                      key={sub.id}
                      href={subCategoryPath(cat, sub)}
                      onClick={() => onItemClick?.()}
                      className={`flex items-center justify-between py-1.5 px-2.5 rounded-control text-xs transition-colors ${
                        isSubActive
                          ? "bg-action-tintBg text-action font-semibold"
                          : "text-fg-secondary hover:text-fg hover:bg-tint-2"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-5 h-5 rounded-tag overflow-hidden bg-canvas/60 border border-hairline shrink-0 relative flex items-center justify-center">
                          {sub.image ? (
                            <Image
                              src={getOriginalImageUrl(sub.image)}
                              alt={sub.name}
                              width={20}
                              height={20}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-xs font-mono text-fg-muted">
                              3D
                            </span>
                          )}
                        </div>
                        <span className="truncate font-sans">{sub.name}</span>
                      </div>
                      <span className="text-xs font-mono ml-1 text-fg-secondary shrink-0">
                        {subAssetCount}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  // Desktop Sidebar Content
  const sidebarContent = (
    <div className="space-y-4">
      {/* Category Tree Box */}
      <div className="rounded-tile p-1.5 border border-hairline bg-surface/60">
        {/* Header */}
        <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2 mb-1.5 border-b border-hairline">
          <span className="text-xs font-mono text-fg-secondary font-semibold">
            Categories
          </span>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-[11px] font-mono text-action hover:underline cursor-pointer"
          >
            Reset
          </button>
        </div>

        {renderCategoryTree()}
      </div>

      {/* Sidebar In-Feed AdSense */}
      <InFeedAd className="mt-4" />
    </div>
  );

  return (
    <div className="w-full min-h-screen text-fg font-sans pt-8 sm:pt-10 pb-16 relative bg-transparent">
      {/* Centered Master Container (fluid gutters matching navbar) */}
      <div className="w-full max-w-[1920px] mx-auto px-4 sm:px-6 md:px-[0.5in] relative z-10">
        {/* 2-Column Asymmetric Split: Sticky Sidebar (Left) + Main Catalog (Right) */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* LEFT COLUMN: Sticky Desktop Sidebar */}
          <aside className="hidden lg:block lg:w-64 xl:w-72 lg:sticky lg:top-24 self-start max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 shrink-0">
            {sidebarContent}
          </aside>

          {/* RIGHT COLUMN: Main Catalog Area */}
          <main ref={catalogTopRef} className="flex-1 min-w-0 space-y-4 w-full">
            {/* Header Row: Title + Responsive Leaderboard Banner (Option A) */}
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 sm:gap-4 pb-1">
              <div className="shrink-0">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-fg font-sans">
                  {currentSubCategory
                    ? currentSubCategory.name
                    : currentCategory
                      ? currentCategory.name
                      : "All Assets"}
                </h1>
              </div>

              {/* Header Horizontal Banner Ad */}
              <div className="w-full xl:max-w-[760px] 2xl:max-w-[980px]">
                <ResponsiveBannerAd fixedOnPhone />
              </div>
            </div>

            {/* MOBILE DEDICATED CONTROL SUITE (< lg) */}
            <div className="lg:hidden space-y-3 w-full">
              {renderSearchBar("phone")}

              {/* 2. Stacked Category Bricks (Masonry flow, all visible at a glance) */}
              <div
                ref={catRowRef}
                className="no-scrollbar relative flex flex-nowrap gap-2 pt-0.5 overflow-x-auto -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 md:-mx-[0.5in] md:px-[0.5in] md:scroll-px-[0.5in]"
              >
                {/* "All Models" Brick */}
                <Link
                  href={ALL_ASSETS_PATH}
                  aria-current={!activeCategoryId && !activeSubCategoryId ? "page" : undefined}
                  className={`min-h-9 shrink-0 whitespace-nowrap py-2 px-3 rounded-full text-xs font-mono flex items-center gap-2 transition-colors cursor-pointer ${
                    !activeCategoryId && !activeSubCategoryId
                      ? "bg-tint-3 text-fg font-semibold border border-hairline-strong"
                      : "bg-surface/50 border border-hairline text-fg-secondary hover:text-fg hover:bg-surface-raised"
                  }`}
                >
                  <FiGrid className="w-4 h-4 shrink-0" />
                  <span className="font-sans font-medium">All Models</span>
                  <span className="text-xs opacity-75">
                    ({totalCatalogAssetsCount})
                  </span>
                </Link>

                {/* Dynamic Category Bricks */}
                {categories.map((cat) => {
                  const isCatActive =
                    Number(cat.id) === Number(activeCategoryId);
                  const count =
                    cat.sub_categories?.reduce(
                      (sum, s) => sum + countAssets(s),
                      0,
                    ) || 0;

                  return (
                    <Link
                      key={cat.id}
                      href={categoryPath(cat)}
                      aria-current={isCatActive ? "page" : undefined}
                      className={`min-h-9 shrink-0 whitespace-nowrap py-2 px-3 rounded-full text-xs font-mono flex items-center gap-2 transition-colors cursor-pointer ${
                        isCatActive
                          ? "bg-tint-3 text-fg font-semibold border border-hairline-strong"
                          : "bg-surface/50 border border-hairline text-fg-secondary hover:text-fg hover:bg-surface-raised"
                      }`}
                    >
                      {cat.image ? (
                        <div className="w-4 h-4 rounded-full overflow-hidden relative shrink-0 border border-hairline">
                          <Image
                            src={getOriginalImageUrl(cat.image)}
                            alt={cat.name}
                            width={16}
                            height={16}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-tint-3 text-[11px] flex items-center justify-center font-mono">
                          3D
                        </span>
                      )}
                      <span className="font-sans font-medium">{cat.name}</span>
                      <span className="text-xs opacity-75">({count})</span>
                    </Link>
                  );
                })}
              </div>

              {/* 3. Stacked Subcategory Bricks (when active category has subcategories) */}
              {currentCategory?.sub_categories?.length > 0 && (
                <div className="p-3 rounded-tile bg-surface/30 border border-hairline space-y-2 mt-1">
                  <div className="text-[11px] font-mono text-fg-secondary">
                    <span className="font-semibold text-fg">
                      {currentCategory.name} subcategories
                    </span>
                  </div>

                  <div
                    ref={subRowRef}
                    className="no-scrollbar relative flex flex-nowrap gap-1.5 overflow-x-auto -mx-3 px-3 scroll-px-3"
                  >
                    {/* "All" in current category */}
                    <Link
                      href={categoryPath(currentCategory)}
                      aria-current={!activeSubCategoryId ? "page" : undefined}
                      className={`min-h-9 shrink-0 whitespace-nowrap py-1.5 px-3 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                        !activeSubCategoryId
                          ? "bg-action-tintBg text-action font-semibold border border-action-tintLine"
                          : "bg-surface/50 border border-hairline text-fg-secondary hover:text-fg"
                      }`}
                    >
                      <span>All {currentCategory.name}</span>
                    </Link>

                    {currentCategory.sub_categories.map((sub) => {
                      const isSubActive =
                        Number(sub.id) === Number(activeSubCategoryId);
                      const subCount = countAssets(sub);

                      return (
                        <Link
                          key={sub.id}
                          href={subCategoryPath(currentCategory, sub)}
                          aria-current={isSubActive ? "page" : undefined}
                          className={`min-h-9 shrink-0 whitespace-nowrap py-1.5 px-2.5 rounded-full text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                            isSubActive
                              ? "bg-action-tintBg text-action font-semibold border border-action-tintLine"
                              : "bg-surface/50 border border-hairline text-fg-secondary hover:text-fg"
                          }`}
                        >
                          <span className="font-sans">{sub.name}</span>
                          <span className="text-xs opacity-75">
                            ({subCount})
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. Mobile In-Feed AdSense Card (Full mobile width >= 250px) */}
              <div className="pt-1">
                <InFeedAd />
              </div>

              {/* 5. Mobile Access switch and Sort (50/50 split) */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 w-full">
                {renderAccessSwitch("access-phone", "h-11 text-xs")}

                {/* Sort Dropdown Pill */}
                <div className="relative flex items-center justify-between h-11 px-3 rounded-control bg-surface/60 border border-hairline hover:border-hairline-strong focus-within:border-action/60 transition-colors group">
                  <span className="text-xs font-mono text-fg-secondary font-semibold shrink-0">
                    Sort
                  </span>
                  <select
                    value={activeFilters.sort || "newest"}
                    onChange={handleSortChange}
                    className="bg-transparent text-fg text-xs font-mono focus:outline-none cursor-pointer pl-1 truncate text-right flex-1 appearance-none pr-3"
                  >
                    {activeFilters.search && (
                      <option value="best" className="bg-surface text-fg">
                        Best match
                      </option>
                    )}
                    <option value="popular" className="bg-surface text-fg">
                      Popular
                    </option>
                    <option value="newest" className="bg-surface text-fg">
                      Newest
                    </option>
                    <option value="oldest" className="bg-surface text-fg">
                      Oldest
                    </option>
                    <option value="lowpoly" className="bg-surface text-fg">
                      Low Poly
                    </option>
                    <option value="highpoly" className="bg-surface text-fg">
                      High Poly
                    </option>
                  </select>
                  <FiChevronDown className="w-3.5 h-3.5 text-fg-muted group-hover:text-fg pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 shrink-0" />
                </div>

              </div>
            </div>

            {/* DESKTOP CONSOLIDATED FILTER TOOLBAR (>= lg) */}
            <div className="hidden lg:grid grid-cols-[minmax(max-content,1fr)_minmax(0,560px)_minmax(max-content,1fr)] items-center gap-3 rounded-tile p-1.5 border border-hairline bg-surface/60">
              {renderAccessSwitch("access-desktop", "h-11 text-xs justify-self-start")}

              {renderSearchBar("desktop")}

              {/* 2. Sort filter pill */}
              <div className="h-11 justify-self-end flex items-center gap-2 bg-surface/50 border border-hairline hover:border-hairline-strong focus-within:border-action/60 rounded-control px-3 text-xs font-mono transition-colors">
                <span className="text-xs text-fg-secondary font-semibold">
                  Sort
                </span>
                <select
                  value={activeFilters.sort || "newest"}
                  onChange={handleSortChange}
                  className="bg-transparent text-fg text-xs font-mono focus:outline-none cursor-pointer pr-1"
                >
                  {activeFilters.search && (
                    <option value="best" className="bg-surface text-fg">
                      Best match
                    </option>
                  )}
                  <option value="popular" className="bg-surface text-fg">
                    Popular
                  </option>
                  <option value="newest" className="bg-surface text-fg">
                    Newest
                  </option>
                  <option value="oldest" className="bg-surface text-fg">
                    Oldest
                  </option>
                  <option value="lowpoly" className="bg-surface text-fg">
                    Low Poly
                  </option>
                  <option value="highpoly" className="bg-surface text-fg">
                    High Poly
                  </option>
                </select>
              </div>
            </div>

            {closeResults && (
              <p className="text-xs font-mono text-fg-secondary px-0.5">
                No exact matches for &ldquo;{activeFilters.search}&rdquo;. Showing{" "}
                {displayTotalCount} close {displayTotalCount === 1 ? "match" : "matches"}
              </p>
            )}

            {/* Breadcrumb Path */}
            <div className="flex items-center justify-between gap-3 text-xs font-mono text-fg-secondary px-0.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <Link href={ALL_ASSETS_PATH} className="hover:text-action transition-colors">
                  models
                </Link>
                <span className="text-white/20">/</span>
                {currentSubCategory && currentCategory ? (
                  <Link
                    href={categoryPath(currentCategory)}
                    className="truncate hover:text-action transition-colors"
                  >
                    {currentCategory?.name || "All Assets"}
                  </Link>
                ) : (
                  <span className="truncate">{currentCategory?.name || "All Assets"}</span>
                )}
                {currentSubCategory && (
                  <>
                    <span className="text-white/20">/</span>
                    <span className="text-action font-medium truncate">
                      {currentSubCategory.name}
                    </span>
                  </>
                )}
              </div>
              {activeFilters.search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="text-action hover:underline cursor-pointer text-[11px]"
                >
                  Clear search
                </button>
              )}
            </div>

            {/* 3D Models Grid (responsive 2, 3, or 4 columns - 24 total cards fills 100% of rows) */}
            {displayAssets.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
                {displayAssets.map((asset, index) => {
                  // Poly Haven textures carry their own size text, address and CDN thumbnail
                  const formattedSize = asset.source ? asset.size : formatAssetSize(asset);

                  const href =
                    asset.href ||
                    buildAssetPath(asset, {
                      categorySlug: currentCategory?.slug,
                      categoryName: currentCategory?.name,
                      subCategorySlug: currentSubCategory?.slug,
                      subCategoryName: currentSubCategory?.name,
                    });

                  return (
                    <React.Fragment key={asset.id}>
                      {/* The canvas/40 layer over the card colour is the dark look the picture area used to have, now on the whole card */}
                      <article
                        onClickCapture={(e) => keepCardImage(asset.id, e.currentTarget.querySelector("img")?.currentSrc)}
                        className="bg-surface/30 hover:bg-surface/50 bg-[linear-gradient(rgb(7_11_20/0.4),rgb(7_11_20/0.4))] border border-hairline hover:border-hairline-strong rounded-tile overflow-hidden flex flex-col group transition-[background-color,border-color,box-shadow,transform] duration-300 hover:shadow-raise hover:-translate-y-0.5 relative"
                      >
                        {/* Top 4:3 Image Stage */}
                        <Link
                          href={href}
                          prefetch={asset.source ? false : undefined}
                          className="aspect-[4/3] flex-1 w-full overflow-hidden relative flex items-center justify-center"
                        >
                          {asset.thumbnail ? (
                            <ViewTransition name={`asset-img-${asset.id}`} share="morph" default="none">
                              {/* Plain img: loads straight from the Poly Haven CDN and keeps our image optimizer out of it */}
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={asset.thumbnail}
                                width={384}
                                height={384}
                                alt={asset.name}
                                loading={index === 0 ? "eager" : "lazy"}
                                className="absolute inset-0 w-full h-full object-contain p-3 group-hover:scale-[1.18] transition-transform duration-500 ease-out drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                              />
                            </ViewTransition>
                          ) : asset.cover ? (
                            <ViewTransition name={`asset-img-${asset.id}`} share="morph" default="none">
                              <div className="absolute inset-0">
                                <Image
                                  src={getOriginalImageUrl(asset.cover)}
                                  alt={asset.cover_alt?.trim() || asset.name}
                                  fill
                                  priority={index === 0}
                                  loading={index === 0 ? "eager" : "lazy"}
                                  fetchPriority={index === 0 ? "high" : "auto"}
                                  sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                                  className="object-contain p-3 group-hover:scale-[1.18] transition-transform duration-500 ease-out drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
                                />
                              </div>
                            </ViewTransition>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-fg-muted font-mono text-xs">
                              .SKP
                            </div>
                          )}

                          {/* Top-Right Pricing Badge */}
                          <div className="absolute top-2 right-2 z-10 pointer-events-none">
                            {asset.access_type === "paid" ? (
                              <span className="px-1.5 py-0.5 rounded-tag text-[11px] font-mono font-semibold bg-pro text-canvas border border-pro">
                                PRO
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-tag text-[11px] font-mono font-semibold bg-free text-white border border-free">
                                FREE
                              </span>
                            )}
                          </div>
                        </Link>

                        {/* Name (two lines kept, so every card is the same height), then subcategory and size */}
                        <Link
                          href={href}
                          prefetch={asset.source ? false : undefined}
                          className="block px-3 pb-3"
                        >
                          <h3
                            className="text-xs leading-4 min-h-8 font-medium text-fg line-clamp-2 font-sans"
                            title={asset.name}
                          >
                            {asset.name}
                          </h3>
                          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-fg-secondary">
                            <span className="truncate">{asset.sub_category_name || "SketchUp Model"}</span>
                            <span className="font-mono tabular-nums shrink-0">{formattedSize}</span>
                          </div>
                        </Link>
                      </article>

                      {/* Organic Staggered In-Grid Ad (Option 1) */}
                      {adIndices.has(index) && (
                        <CatalogGridAd
                          key={`catalog-grid-ad-${displayPage}-${index}`}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            ) : (
              /* Empty State */
              <div className="border-2 border-dashed border-hairline rounded-panel py-20 px-4 text-center space-y-3 bg-surface/20">
                <div className="w-12 h-12 rounded-full bg-tint-2 border border-hairline flex items-center justify-center mx-auto text-fg-secondary">
                  <FiPackage className="w-6 h-6 text-action" />
                </div>
                <h3 className="text-sm font-semibold text-fg font-sans">
                  {filtersActive
                    ? "No 3D models match your criteria"
                    : "No models uploaded to this category yet"}
                </h3>
                <p className="text-xs text-fg-secondary max-w-sm mx-auto font-mono">
                  {filtersActive
                    ? "Try clearing your search terms, toggling the access tier, or switching categories."
                    : "Check back soon or explore our other 3D asset categories from the sidebar."}
                </p>
                {filtersActive && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-control bg-tint-3 hover:bg-tint-4 text-action text-xs font-mono transition-colors border border-hairline cursor-pointer"
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            )}

            {/* Pagination Controls */}
            {displayTotalPages > 1 && (
              <nav
                aria-label="Catalog pagination"
                className="pt-6 pb-2 mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-hairline"
              >
                {/* Summary status */}
                <span className="text-xs font-mono text-fg-secondary">
                  Showing {(displayPage - 1) * ITEMS_PER_PAGE + 1}–
                  {Math.min(displayPage * ITEMS_PER_PAGE, displayTotalCount)} of{" "}
                  {displayTotalCount} models
                </span>

                {/* Controls: Prev, Number Pills, Next */}
                <div className="flex items-center gap-1.5 flex-wrap justify-center">
                  {displayPage > 1 && (
                    <a
                      href={buildUrl(displayPage - 1)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-control border border-hairline bg-canvas/60 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
                      aria-label="Previous page"
                    >
                      <FiChevronLeft className="w-3.5 h-3.5" />
                      <span>Prev</span>
                    </a>
                  )}

                  {renderPaginationPills()}

                  {displayPage < displayTotalPages && (
                    <a
                      href={buildUrl(displayPage + 1)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-control border border-hairline bg-canvas/60 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
                      aria-label="Next page"
                    >
                      <span>Next</span>
                      <FiChevronRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </nav>
            )}

            {/* Horizontal Banner Ad: Right below pagination and above Overview */}
            <ResponsiveBannerAd className="mt-6" />

            {/* Admin Panel Description (Rendered directly after pagination) */}
            {activeDescription && (
              <section className="mt-8 p-5 sm:p-6 rounded-panel border border-hairline bg-surface/60 space-y-3">
                <h2 className="text-xs font-mono text-fg-secondary font-semibold">
                  Overview ·{" "}
                  {currentSubCategory?.name ||
                    currentCategory?.name ||
                    "Catalog"}
                </h2>

                <div className="relative">
                  <div
                    ref={descriptionRef}
                    className={`text-sm text-fg-secondary leading-relaxed font-sans prose prose-invert max-w-none [&_p]:mb-2.5 [&_a]:text-action hover:[&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 ${
                      !isOverviewExpanded && isLongDescription
                        ? "max-h-[140px] overflow-hidden sm:max-h-none sm:overflow-visible"
                        : "max-h-none"
                    }`}
                    dangerouslySetInnerHTML={{
                      __html: sanitizeHtml(activeDescription),
                    }}
                  />

                  {/* Gradient Fade Overlay on Mobile when Collapsed */}
                  {!isOverviewExpanded && isLongDescription && (
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface/95 via-surface/60 to-transparent pointer-events-none sm:hidden" />
                  )}
                </div>

                {/* See More / See Less Toggle Button (Phone Only) */}
                {isLongDescription && (
                  <div className="pt-1 sm:hidden">
                    <button
                      type="button"
                      onClick={() => setIsOverviewExpanded((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-tint-2 hover:bg-tint-3 border border-hairline text-xs font-mono font-medium text-action transition-[color,background-color,border-color,transform] cursor-pointer active:scale-95"
                      aria-expanded={isOverviewExpanded}
                    >
                      <span>
                        {isOverviewExpanded ? "See less" : "See more"}
                      </span>
                      {isOverviewExpanded ? (
                        <FiChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <FiChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
