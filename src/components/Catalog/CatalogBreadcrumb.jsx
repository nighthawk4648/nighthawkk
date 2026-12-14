"use client";

import Link from "next/link";
import { categoryPath, ALL_ASSETS_PATH } from "@/utils/paths";

export default function CatalogBreadcrumb({ currentCategory, currentSubCategory, showClear, onClearSearch }) {
  return (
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
      {showClear && (
        <button
          type="button"
          onClick={onClearSearch}
          className="text-action hover:underline cursor-pointer text-[11px]"
        >
          Clear search
        </button>
      )}
    </div>
  );
}
