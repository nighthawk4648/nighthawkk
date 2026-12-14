"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiGrid } from "react-icons/fi";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { categoryPath, subCategoryPath, ALL_ASSETS_PATH } from "@/utils/paths";
import { countAssets, countCategoryAssets } from "@/utils/catalogCounts";

export default function CategoryChips({ categories, currentCategory, activeCategoryId, activeSubCategoryId, totalCount }) {
  const catRowRef = useRef(null);
  const subRowRef = useRef(null);

  // Centre the active chip inside each phone row; scrollLeft keeps the page still.
  useEffect(() => {
    [catRowRef.current, subRowRef.current].forEach((row) => {
      const chip = row?.querySelector('[aria-current="page"]');
      if (chip) row.scrollLeft = chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2;
    });
  }, [activeCategoryId, activeSubCategoryId]);

  return (
    <>
      <div
        ref={catRowRef}
        className="no-scrollbar relative flex flex-nowrap gap-2 pt-0.5 overflow-x-auto -mx-4 px-4 scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 md:-mx-[0.5in] md:px-[0.5in] md:scroll-px-[0.5in]"
      >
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
            ({totalCount})
          </span>
        </Link>

        {categories.map((cat) => {
          const isCatActive =
            Number(cat.id) === Number(activeCategoryId);
          const count = countCategoryAssets(cat);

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
    </>
  );
}
