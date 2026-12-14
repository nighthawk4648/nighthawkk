"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { FiChevronDown, FiChevronRight, FiGrid } from "react-icons/fi";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { categoryPath, subCategoryPath, ALL_ASSETS_PATH } from "@/utils/paths";
import { countAssets, countCategoryAssets } from "@/utils/catalogCounts";

export default function CategoryTree({ categories, activeCategoryId, activeSubCategoryId, totalCount, onReset }) {
  // Only the categories the visitor toggled; the active one is open until they close it
  const [expanded, setExpanded] = useState({});

  return (
    <div className="rounded-tile p-1.5 border border-hairline bg-surface/60">
      <div className="flex items-center justify-between px-2.5 pt-1.5 pb-2 mb-1.5 border-b border-hairline">
        <span className="text-xs font-mono text-fg-secondary font-semibold">
          Categories
        </span>
        <button
          type="button"
          onClick={onReset}
          className="text-[11px] font-mono text-action hover:underline cursor-pointer"
        >
          Reset
        </button>
      </div>

      <div className="space-y-1">
        <Link
          href={ALL_ASSETS_PATH}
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
            {totalCount}
          </span>
        </Link>

        {categories.map((cat) => {
          const isCatActive = Number(cat.id) === Number(activeCategoryId);
          const isExpanded = expanded[cat.id] ?? isCatActive;
          const subCount = cat.sub_categories?.length || 0;
          const assetCount = countCategoryAssets(cat);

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
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setExpanded((prev) => ({ ...prev, [cat.id]: !isExpanded }));
                      }}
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
    </div>
  );
}
