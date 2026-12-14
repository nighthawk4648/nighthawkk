import { FiChevronRight, FiChevronLeft } from "react-icons/fi";
import { ITEMS_PER_PAGE, pageList } from "@/utils/catalogPagination";

export default function CatalogPagination({ page, totalPages, totalCount, hrefFor }) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Catalog pagination"
      className="pt-6 pb-2 mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-hairline"
    >
      <span className="text-xs font-mono text-fg-secondary">
        Showing {(page - 1) * ITEMS_PER_PAGE + 1}–
        {Math.min(page * ITEMS_PER_PAGE, totalCount)} of{" "}
        {totalCount} models
      </span>

      {/* Controls: Prev, Number Pills, Next */}
      <div className="flex items-center gap-1.5 flex-wrap justify-center">
        {page > 1 && (
          <a
            href={hrefFor(page - 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-control border border-hairline bg-canvas/60 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
            aria-label="Previous page"
          >
            <FiChevronLeft className="w-3.5 h-3.5" />
            <span>Prev</span>
          </a>
        )}

        {pageList(page, totalPages).map((pill, idx) => {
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

          const isCurrent = pill === page;
          return (
            <a
              key={pill}
              href={hrefFor(pill)}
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
        })}

        {page < totalPages && (
          <a
            href={hrefFor(page + 1)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-control border border-hairline bg-canvas/60 text-xs font-mono text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
            aria-label="Next page"
          >
            <span>Next</span>
            <FiChevronRight className="w-3.5 h-3.5" />
          </a>
        )}
      </div>
    </nav>
  );
}
