"use client";

import { useState, useEffect, useRef } from "react";
import { FiSearch, FiCamera, FiX } from "react-icons/fi";

export default function CatalogSearchBar({ variant, initialValue, placeholder, onSearch }) {
  const inputRef = useRef(null);
  const [value, setValue] = useState(initialValue);
  // Follow the URL when it changes (back button, clear search), keeping the same input and its focus
  const [syncedValue, setSyncedValue] = useState(initialValue);
  if (initialValue !== syncedValue) {
    setSyncedValue(initialValue);
    setValue(initialValue);
  }

  // Keyboard shortcut: Press / to focus catalog search input
  useEffect(() => {
    if (variant !== "desktop") return;
    const handleKeyDown = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [variant]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  const handleClear = () => {
    setValue("");
    onSearch("");
  };

  return (
    <form
      onSubmit={handleSubmit}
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
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={`flex-1 min-w-0 h-full bg-transparent text-fg placeholder:text-fg-muted font-sans focus:outline-none [&::-webkit-search-cancel-button]:hidden ${variant === "phone" ? "text-base" : "text-sm"}`}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={handleClear}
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
}
