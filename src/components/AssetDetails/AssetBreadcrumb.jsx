import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";

export default function AssetBreadcrumb({ assetName, categoryName, categoryHref, subCategoryName, subCategoryHref }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 text-xs pb-1 min-w-0">
      {/* Left: Monospace Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-fg-secondary min-w-0 max-w-full">
        <Link href="/" className="hover:text-action transition-colors shrink-0">
          Home
        </Link>
        <span className="text-fg-muted shrink-0">/</span>
        <Link
          href={categoryHref}
          className="hidden sm:inline hover:text-action transition-colors truncate max-w-[150px] sm:max-w-none"
        >
          {categoryName}
        </Link>
        {/* Phones skip the category so the subcategory and name keep readable widths */}
        <span className="hidden sm:inline text-fg-muted shrink-0">/</span>
        <Link
          href={subCategoryHref}
          className="hover:text-action transition-colors shrink-0 truncate max-w-[120px] sm:max-w-none"
        >
          {subCategoryName}
        </Link>
        <span className="text-fg-muted shrink-0">/</span>
        <span className="text-fg font-medium truncate min-w-0 max-w-[220px] sm:max-w-none">
          {assetName}
        </span>
      </nav>

      {/* Right: Back to Models Button */}
      <Link
        href={subCategoryHref}
        className="inline-flex items-center gap-1.5 bg-surface hover:bg-surface-raised border border-line hover:border-action/40 text-fg-secondary hover:text-fg rounded-control px-3.5 py-1.5 text-xs font-mono transition-all"
      >
        <FiArrowLeft className="w-3.5 h-3.5 text-action" />
        <span>Back to {subCategoryName}</span>
      </Link>
    </div>
  );
}
