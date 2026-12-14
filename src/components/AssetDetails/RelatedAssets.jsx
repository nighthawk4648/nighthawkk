import Image from "next/image";
import Link from "next/link";
import { FiZap } from "react-icons/fi";
import AccessBadge from "@/components/Shared/AccessBadge";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { formatAssetSize } from "@/utils/formatAssetSize";
import { EXTENSION_VERSION } from "@/utils/constants";

export default function RelatedAssets({
  assets,
  categoryName,
  categorySlug,
  subCategoryName,
  subCategorySlug,
  subCategoryHref,
}) {
  if (assets.length === 0) return null;

  const renderRelatedCard = (asset) => (
    <RelatedAssetCard
      key={asset.id}
      asset={asset}
      categoryName={categoryName}
      categorySlug={categorySlug}
      subCategoryName={subCategoryName}
      subCategorySlug={subCategorySlug}
    />
  );

  return (
    <div className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-line space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-bold text-fg tracking-tight font-sans">
          Related Assets
        </h2>
        <Link
          href={subCategoryHref}
          className="text-xs font-mono text-action hover:text-action-hover transition-colors flex items-center gap-1 font-medium"
        >
          <span>View All {subCategoryName}</span>
          <span>&rarr;</span>
        </Link>
      </div>

      {/* 6-Column Grid: 5 Models + 1 Native In-Feed Ad at Card #3 */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">

        {assets.slice(0, 2).map(renderRelatedCard)}

        {/* Card #3: OFFICIAL EXTENSION PROMOTION CARD */}
        <ExtensionPromoCard />

        {assets.slice(2, 5).map(renderRelatedCard)}

      </div>
    </div>
  );
}

// Sub-component for Extension Promotion Card inside Related Assets
function ExtensionPromoCard() {
  return (
    <article className="bg-surface border border-line hover:border-action/50 rounded-tile overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:shadow-raise relative">
      <div>
        <Link
          href="/extension"
          className="aspect-[4/3] w-full bg-canvas/60 overflow-hidden relative flex flex-col items-center justify-center p-2.5 group-hover:bg-canvas/80 transition-colors"
        >
          {/* Subtle Ambient Radial Glow */}
          <div className="absolute w-32 h-32 rounded-full bg-action/15 blur-2xl pointer-events-none group-hover:bg-action/25 transition-all duration-500" />

          {/* Centered Extension Icon / Visual */}
          <div className="relative z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-control bg-action/10 border border-action/30 flex items-center justify-center text-action group-hover:scale-110 group-hover:border-action/60 transition-transform duration-300">
            <FiZap className="w-6 h-6 sm:w-7 sm:h-7 fill-action/20" />
          </div>

          {/* Top-Left Pricing Badge (matching Asset Card PRO/Free badge) */}
          <div className="absolute top-2 left-2 z-10 pointer-events-none">
            <span className="px-1.5 py-0.5 rounded-tag text-[11px] font-mono font-bold bg-action-tintBg text-action border border-action-tintLine flex items-center gap-1">
              <span>⚡</span> PLUGIN
            </span>
          </div>

          {/* Top-Right Version Chip */}
          <div className="absolute top-2 right-2 z-10 pointer-events-none">
            <span className="px-1.5 py-0.5 rounded-tag text-[11px] font-mono font-semibold bg-tint-2 text-fg-secondary border border-hairline">
              v{EXTENSION_VERSION}
            </span>
          </div>
        </Link>

        {/* Info Block (matches title + subtitle spacing of models) */}
        <div className="p-2.5">
          <Link href="/extension" className="block group">
            <h3
              className="text-xs font-semibold text-fg truncate group-hover:text-action transition-colors font-sans"
              title="Sketch shaper Extension for SketchUp"
            >
              Sketch shaper Plugin
            </h3>
            <p className="text-xs text-fg-secondary truncate mt-0.5 font-mono">
              Direct SketchUp Library
            </p>
          </Link>
        </div>
      </div>

      {/* Bottom CTA Button (matches Inspect Model button) */}
      <div className="p-2.5 pt-0">
        <Link
          href="/extension"
          className="w-full block text-center bg-action/10 hover:bg-action text-action hover:text-canvas border border-action/30 hover:border-action text-[11px] font-mono font-medium py-1.5 rounded-full transition-all"
        >
          Free Extension &rarr;
        </Link>
      </div>
    </article>
  );
}

// Sub-component for individual Related Asset Cards
function RelatedAssetCard({
  asset,
  categoryName,
  categorySlug,
  subCategoryName,
  subCategorySlug,
}) {
  const assetSize = formatAssetSize(asset);

  const href = buildAssetPath(asset, {
    categorySlug,
    categoryName,
    subCategorySlug,
    subCategoryName,
  });

  return (
    <article className="bg-surface border border-line hover:border-action/40 rounded-tile overflow-hidden flex flex-col justify-between group transition-all duration-300 hover:shadow-raise hover:-translate-y-0.5">
      <div>
        <Link
          href={href}
          className="aspect-[4/3] w-full bg-canvas/40 overflow-hidden relative flex items-center justify-center p-2.5"
        >
          {asset?.cover ? (
            <Image
              src={getOriginalImageUrl(asset.cover)}
              alt={asset?.cover_alt?.trim() || asset?.name || "Asset image"}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16.6vw"
              className="object-contain p-2 group-hover:scale-[1.20] transition-transform duration-500 ease-out drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-fg-muted font-mono text-xs">
              .SKP
            </div>
          )}

          {/* Top-Right Pricing Badge */}
          <div className="absolute top-2 right-2 z-10 pointer-events-none">
            <AccessBadge accessType={asset?.access_type} />
          </div>
        </Link>

        {/* Info */}
        <div className="p-2.5">
          <Link href={href} className="block group">
            <h3
              className="text-xs font-medium text-fg truncate group-hover:text-action transition-colors font-sans"
              title={asset?.name}
            >
              {asset?.name}
            </h3>
            <p className="text-xs text-fg-secondary truncate mt-0.5 font-mono">
              {assetSize}
            </p>
          </Link>
        </div>
      </div>

      <div className="p-2.5 pt-0">
        <Link
          href={href}
          className="w-full block text-center bg-surface-raised hover:bg-surface border border-line text-fg text-[11px] font-mono py-1.5 rounded-full transition-colors"
        >
          Inspect Model &rarr;
        </Link>
      </div>
    </article>
  );
}
