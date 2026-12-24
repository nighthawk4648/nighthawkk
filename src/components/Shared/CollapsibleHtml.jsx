"use client";

import { useState, useEffect, useRef } from "react";
import { FiChevronUp, FiChevronDown } from "react-icons/fi";
import { sanitizeHtml } from "@/utils/sanitizeHtml";

// Admin-written HTML that folds to 140px on phones when long; give it a new key to fold it again for new content
export default function CollapsibleHtml({ html, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  const [isLong, setIsLong] = useState(false);
  const ref = useRef(null);

  // Measure description element height to conditionally enable mobile see more toggle
  useEffect(() => {
    if (ref.current) setIsLong(ref.current.scrollHeight > 160);
  }, [html]);

  const folded = !expanded && isLong;

  return (
    <>
      <div className="relative">
        <div
          ref={ref}
          className={`text-sm text-fg-secondary leading-relaxed font-sans prose prose-invert max-w-none [&_p]:mb-2.5 [&_a]:text-action hover:[&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_:is(h1,h2,h3,h4)]:mt-5 [&_:is(h1,h2,h3,h4)]:mb-2 [&_:is(h1,h2,h3,h4)]:font-semibold [&_:is(h1,h2,h3,h4)]:text-fg [&_:is(h1,h2)]:text-lg [&_h3]:text-base ${className} ${
            folded
              ? "max-h-[140px] overflow-hidden sm:max-h-none sm:overflow-visible"
              : "max-h-none"
          }`}
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(html),
          }}
        />

        {/* Gradient Fade Overlay on Mobile when Collapsed */}
        {folded && (
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface/95 via-surface/60 to-transparent pointer-events-none sm:hidden" />
        )}
      </div>

      {/* See More / See Less Toggle Button (Phone Only) */}
      {isLong && (
        <div className="pt-1 sm:hidden">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-tint-2 hover:bg-tint-3 border border-hairline text-xs font-mono font-medium text-action transition-[color,background-color,border-color,transform] cursor-pointer active:scale-95"
            aria-expanded={expanded}
          >
            <span>
              {expanded ? "See less" : "See more"}
            </span>
            {expanded ? (
              <FiChevronUp className="w-3.5 h-3.5" />
            ) : (
              <FiChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
    </>
  );
}
