"use client";

import { FiChevronDown } from "react-icons/fi";

const SORT_OPTIONS = [
  { value: "popular", label: "Popular" },
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
  { value: "lowpoly", label: "Low Poly" },
  { value: "highpoly", label: "High Poly" },
];

export default function SortSelect({ variant, value, hasSearch, onChange }) {
  const options = (
    <>
      {hasSearch && (
        <option value="best" className="bg-surface text-fg">
          Best match
        </option>
      )}
      {SORT_OPTIONS.map((o) => (
        <option key={o.value} value={o.value} className="bg-surface text-fg">
          {o.label}
        </option>
      ))}
    </>
  );

  if (variant === "phone") {
    return (
      <div className="relative flex items-center justify-between h-11 px-3 rounded-control bg-surface/60 border border-hairline hover:border-hairline-strong focus-within:border-action/60 transition-colors group">
        <span className="text-xs font-mono text-fg-secondary font-semibold shrink-0">
          Sort
        </span>
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent text-fg text-xs font-mono focus:outline-none cursor-pointer pl-1 truncate text-right flex-1 appearance-none pr-3"
        >
          {options}
        </select>
        <FiChevronDown className="w-3.5 h-3.5 text-fg-muted group-hover:text-fg pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 shrink-0" />
      </div>
    );
  }

  return (
    <div className="h-11 justify-self-end flex items-center gap-2 bg-surface/50 border border-hairline hover:border-hairline-strong focus-within:border-action/60 rounded-control px-3 text-xs font-mono transition-colors">
      <span className="text-xs text-fg-secondary font-semibold">
        Sort
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-fg text-xs font-mono focus:outline-none cursor-pointer pr-1"
      >
        {options}
      </select>
    </div>
  );
}
