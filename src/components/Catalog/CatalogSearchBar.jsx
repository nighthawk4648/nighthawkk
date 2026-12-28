"use client";

import { useState, useEffect, useRef } from "react";
import { FiSearch, FiCamera, FiX } from "react-icons/fi";
import { usePhotoPicker } from "@/hooks/usePhotoPicker";
import { hasFiles, pastedImage } from "@/utils/photoSearch";

export default function CatalogSearchBar({ variant, initialValue, placeholder, onSearch }) {
  const inputRef = useRef(null);
  const [value, setValue] = useState(initialValue);
  // Follow the URL when it changes (back button, clear search), keeping the same input and its focus
  const [syncedValue, setSyncedValue] = useState(initialValue);
  if (initialValue !== syncedValue) {
    setSyncedValue(initialValue);
    setValue(initialValue);
  }

  // Camera button: phones go straight to their own photo picker; computers get a panel to drop or paste into
  const { choosePhoto, onFileChange } = usePhotoPicker();
  const fileInputRef = useRef(null);
  const cameraRef = useRef(null);
  const panelRef = useRef(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [over, setOver] = useState(false);

  const closePanel = () => {
    setPanelOpen(false);
    setOver(false);
  };

  useEffect(() => {
    if (!panelOpen) return;
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      closePanel();
      cameraRef.current?.focus();
    };
    const handlePointerDown = (e) => {
      if (!panelRef.current?.contains(e.target) && !cameraRef.current?.contains(e.target)) closePanel();
    };
    const handlePaste = (e) => {
      const file = pastedImage(e);
      if (!file) return;
      e.preventDefault();
      closePanel();
      choosePhoto(file);
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("paste", handlePaste);
    };
  }, [panelOpen, choosePhoto]);

  const dropHandlers = {
    onDragOver: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: (e) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOver(false);
    },
    onDrop: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      closePanel();
      const file = e.dataTransfer.files[0];
      if (file) choosePhoto(file);
    },
  };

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
    <div className="relative w-full min-w-0">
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
        <button
          ref={cameraRef}
          type="button"
          aria-label="Search by photo"
          title="Search by photo"
          aria-expanded={variant === "desktop" ? panelOpen : undefined}
          onClick={() => {
            if (variant === "phone") fileInputRef.current?.click();
            else if (panelOpen) closePanel();
            else setPanelOpen(true);
          }}
          className="w-9 h-9 mr-1 shrink-0 rounded-tag flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
        >
          <FiCamera className="w-4 h-4" />
        </button>
      </form>
      <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onFileChange} />
      {panelOpen && (
        <div
          ref={panelRef}
          {...dropHandlers}
          className="photo-rise absolute z-30 inset-x-0 top-[calc(100%+8px)] p-4 rounded-panel bg-surface border border-hairline-strong shadow-float"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-fg">Search by photo</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => {
                closePanel();
                cameraRef.current?.focus();
              }}
              className="w-8 h-8 -mr-1 rounded-tag flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-tint-3 cursor-pointer"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
          <div
            className={`rounded-tile border border-dashed px-6 py-10 flex flex-col items-center gap-4 text-center transition-colors ${
              over ? "border-action bg-action-tintBg" : "border-line-control bg-canvas/40"
            }`}
          >
            <p className="text-sm text-fg-secondary">Drop or paste a photo here</p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 px-5 rounded-control bg-action hover:bg-action-hover text-canvas text-sm font-semibold cursor-pointer"
            >
              Choose a photo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
