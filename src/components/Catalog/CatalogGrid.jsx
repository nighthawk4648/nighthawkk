"use client";

import React from "react";
import { FiPackage } from "react-icons/fi";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { adSlots } from "@/utils/catalogPagination";
import CatalogGridAd from "@/components/Shared/GoogleAdsense/CatalogGridAd";
import AssetCard from "./AssetCard";

export default function CatalogGrid({ assets, page, currentCategory, currentSubCategory, filtersActive, onReset }) {
  if (assets.length === 0) {
    return (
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
            onClick={onReset}
            className="px-4 py-2 rounded-control bg-tint-3 hover:bg-tint-4 text-action text-xs font-mono transition-colors border border-hairline cursor-pointer"
          >
            Reset all filters
          </button>
        )}
      </div>
    );
  }

  const ads = adSlots(page, assets.length);

  return (
    // 21 cards and 3 ads make 24 tiles, which fill every row at 2, 3 or 4 columns
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-4">
      {assets.map((asset, index) => {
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
            <AssetCard asset={asset} href={href} index={index} />

            {ads.has(index) && (
              <CatalogGridAd
                key={`catalog-grid-ad-${page}-${index}`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
