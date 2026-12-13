"use client";

import React, { useEffect, useState, useRef, useMemo, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { categoryPath } from "@/utils/paths";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { useAuth } from "@/contexts/AuthContext";
import { sawWall } from "@/utils/adBlock";
import { isAdFree } from "@/utils/membership";
import { isAcceptedPhoto } from "@/utils/photoSearch";
import PhotoSearch from "./PhotoSearch";

// Module-scope LRU cache: survives unmounts, capped at 40 entries
const SEARCH_CACHE_MAX = 40;
const searchCache = new Map();
const getCacheKey = (q) => (q || "").trim().toLowerCase();

const REFUSED = {
  type: "This file type isn't supported. Choose a JPEG, PNG or WebP photo.",
  size: "This photo is too large. Choose one under 25 MB.",
};

const kbdClass = "px-1.5 py-0.5 rounded-tag text-[11px] font-mono text-fg-secondary bg-tint-2 border border-hairline";

const CameraIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9zm12 4a3 3 0 11-6 0 3 3 0 016 0z"
    />
  </svg>
);

const hasFiles = (e) => e.dataTransfer.types.includes("Files");

export default function SearchModal({
  isOpen,
  initialQuery = "",
  onClose,
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);
  // The photo to search ({ file }) or why one was refused ({ message }); null means text search
  const [photo, setPhoto] = useState(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const fileInputRef = useRef(null);

  // Sync initial query and focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery || "");
      setSelectedIndex(-1);
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
      setResults(null);
      setSelectedIndex(-1);
      setPhoto(null);
      setDragging(false);
      dragDepth.current = 0;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    }
  }, [isOpen, initialQuery]);

  const choosePhoto = useCallback((file) => {
    const check = isAcceptedPhoto(file);
    setPhoto(check.ok ? { file } : { message: REFUSED[check.reason] });
  }, []);

  // A pasted image searches; anything else pastes into the input as usual
  useEffect(() => {
    if (!isOpen) return;
    const handlePaste = (e) => {
      const file = Array.from(e.clipboardData?.files || []).find((f) => f.type.startsWith("image/"));
      if (!file) return;
      e.preventDefault();
      choosePhoto(file);
    };
    document.addEventListener("paste", handlePaste);
    return () => document.removeEventListener("paste", handlePaste);
  }, [isOpen, choosePhoto]);

  // Global ESC listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Debounced search query using BFF route with AbortController cancellation & module cache
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setResults(null);
      setLoading(false);
      setSelectedIndex(-1);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      return;
    }

    const cacheKey = getCacheKey(trimmed);
    if (searchCache.has(cacheKey)) {
      setResults(searchCache.get(cacheKey));
      setLoading(false);
      setSelectedIndex(-1);
      return;
    }

    setLoading(true);

    const timeoutId = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch(
          `/api/assets/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );

        if (res.ok) {
          const json = await res.json();
          const data = json.data || null;

          if (searchCache.size >= SEARCH_CACHE_MAX) {
            const oldestKey = searchCache.keys().next().value;
            searchCache.delete(oldestKey);
          }
          searchCache.set(cacheKey, data);
          setResults(data);
          setSelectedIndex(-1);
        } else {
          setResults(null);
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Search fetch error:", err);
          setResults(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 140);

    return () => {
      clearTimeout(timeoutId);
      // A slower earlier request must not overwrite results for a newer query
      abortControllerRef.current?.abort();
    };
  }, [query]);

  const handleSelect = (url) => {
    onClose();
    // Visitors who have seen the ad-block wall get a real page load, so its check runs again (see AdBlockWall)
    if (!isAdFree(user) && sawWall()) window.location.assign(url);
    else router.push(url);
  };

  const assets = results?.asset || [];
  const categories = results?.category || [];
  const subCategories = results?.subCategory || [];

  const hasResults =
    assets.length > 0 || categories.length > 0 || subCategories.length > 0;

  // Flatten active items for keyboard arrow navigation: Subcategories -> Categories -> 3D Models
  const flatItems = useMemo(() => {
    if (!hasResults) return [];
    const items = [];
    subCategories.forEach((sub) => {
      items.push({ type: "subCategory", id: `sub-${sub.id}`, name: sub.name, url: sub.slug });
    });
    categories.forEach((cat) => {
      items.push({ type: "category", id: `cat-${cat.id}`, name: cat.name, url: cat.slug });
    });
    assets.forEach((asset) => {
      const assetUrl =
        asset.slug && typeof asset.slug === "string" && asset.slug.startsWith("/")
          ? asset.slug
          : buildAssetPath(asset);
      items.push({ type: "asset", id: `asset-${asset.id}`, name: asset.name, url: assetUrl });
    });
    return items;
  }, [hasResults, subCategories, categories, assets]);

  const handleEnterPress = () => {
    // 1. If an item is selected via arrow keys, open that item
    if (selectedIndex >= 0 && flatItems[selectedIndex]) {
      handleSelect(flatItems[selectedIndex].url);
      return;
    }

    // 2. If matching subcategory exists, take directly to that subcategory!
    if (subCategories.length > 0) {
      handleSelect(subCategories[0].slug);
      return;
    }

    // 3. If matching category exists, take directly to that category!
    if (categories.length > 0) {
      handleSelect(categories[0].slug);
      return;
    }

    // 4. Default: navigate to catalog search page
    const trimmed = query.trim();
    if (trimmed) {
      handleSelect(`/sketchup-3d-models-3?search=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleInputKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev + 1 >= flatItems.length ? 0 : prev + 1));
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (flatItems.length === 0) return;
      setSelectedIndex((prev) => (prev <= 0 ? flatItems.length - 1 : prev - 1));
      return;
    }
  };

  const dropHandlers = {
    onDragEnter: (e) => {
      if (!hasFiles(e)) return;
      dragDepth.current += 1;
      setDragging(true);
    },
    onDragLeave: (e) => {
      if (!hasFiles(e)) return;
      dragDepth.current -= 1;
      if (dragDepth.current <= 0) setDragging(false);
    },
    onDragOver: (e) => {
      if (hasFiles(e)) e.preventDefault();
    },
    onDrop: (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) choosePhoto(file);
    },
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      {...dropHandlers}
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 animate-in fade-in duration-150"
    >
      {/* The dimming is its own layer, so the panel above it stays sharp */}
      <div aria-hidden="true" className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full bg-surface rounded-panel border border-hairline-strong p-5 shadow-float animate-in zoom-in-95 duration-150 text-fg ${
          photo ? "max-w-4xl max-sm:fixed max-sm:inset-0 max-sm:max-w-none max-sm:rounded-none max-sm:overflow-y-auto" : "max-w-2xl"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            const file = e.target.files[0];
            // Reset, so choosing the same photo again still fires
            e.target.value = "";
            if (file) choosePhoto(file);
          }}
        />
        {dragging && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-panel max-sm:rounded-none border-2 border-dashed border-action bg-surface/90 text-action font-medium pointer-events-none">
            Drop to search
          </div>
        )}
        {photo ? (
          <PhotoSearch
            file={photo.file}
            message={photo.message}
            onBack={() => setPhoto(null)}
            onClose={onClose}
            onPick={() => fileInputRef.current?.click()}
            onSelect={handleSelect}
          />
        ) : (
          <>
        {/* Search Input Form (Form submit handles Enter key natively on desktop & mobile) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleEnterPress();
          }}
          className="h-12 w-full rounded-control bg-tint-2 border border-hairline px-4 flex items-center gap-3 mb-4 focus-within:border-hairline-strong focus-within:bg-tint-3 transition-colors"
        >
          <svg
            className="w-4 h-4 text-fg-muted flex-shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(-1);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search models, categories, textures..."
            className="bg-transparent border-none outline-none focus:outline-none focus-visible:outline-none ring-0 focus:ring-0 text-fg placeholder:text-fg-muted w-full text-base font-normal shadow-none"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Search with a photo"
            title="Search with a photo"
            className="text-fg-secondary hover:text-fg transition-colors cursor-pointer flex-shrink-0 w-8 h-8 rounded-tag flex items-center justify-center hover:bg-tint-3"
          >
            <CameraIcon className="w-4 h-4" />
          </button>
          {loading && (
            <div className="w-4 h-4 border-2 border-action border-t-transparent rounded-full animate-spin flex-shrink-0" />
          )}
          {query && !loading && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedIndex(-1);
                inputRef.current?.focus();
              }}
              className="text-xs font-mono text-fg-secondary hover:text-fg mr-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-mono text-fg-secondary bg-tint-2 px-2 py-0.5 rounded-tag border border-hairline hover:text-fg hover:border-line-strong transition-colors cursor-pointer"
          >
            ESC
          </button>
        </form>

        {/* Results / Suggestions Container */}
        <div className="max-h-[380px] overflow-y-auto space-y-4 pr-1">
          {query.trim().length >= 2 ? (
            hasResults ? (
              <div className="space-y-4">
                {/* 1. Subcategories (Clean prominence at top for fast navigation) */}
                {subCategories.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-fg-secondary px-3 mb-1">
                      Subcategories · {subCategories.length}
                    </div>
                    <div className="space-y-1">
                      {subCategories.map((sub) => {
                        const url = sub.slug;
                        const isSelected =
                          flatItems[selectedIndex]?.id === `sub-${sub.id}`;

                        return (
                          <div
                            key={sub.id}
                            onClick={() => handleSelect(url)}
                            className={`flex items-center justify-between h-10 px-3 rounded-control cursor-pointer border transition-colors ${
                              isSelected
                                ? "bg-tint-3 border-hairline-strong"
                                : "border-transparent hover:bg-tint-2"
                            }`}
                          >
                            <span className="text-sm text-fg truncate">
                              {sub.name}
                            </span>
                            <span className="text-xs text-fg-muted">
                              &rarr;
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. Categories */}
                {categories.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-fg-secondary px-3 mb-1">
                      Categories · {categories.length}
                    </div>
                    <div className="space-y-1">
                      {categories.map((cat) => {
                        const url = cat.slug || categoryPath(cat);
                        const isSelected =
                          flatItems[selectedIndex]?.id === `cat-${cat.id}`;

                        return (
                          <div
                            key={cat.id}
                            onClick={() =>
                              handleSelect(url)
                            }
                            className={`flex items-center justify-between h-10 px-3 rounded-control cursor-pointer border transition-colors ${
                              isSelected
                                ? "bg-tint-3 border-hairline-strong"
                                : "border-transparent hover:bg-tint-2"
                            }`}
                          >
                            <span className="text-sm text-fg truncate">
                              {cat.name}
                            </span>
                            <span className="text-xs text-fg-muted">
                              &rarr;
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. 3D Models */}
                {assets.length > 0 && (
                  <div>
                    <div className="text-xs font-medium text-fg-secondary px-3 mb-1">
                      Models · {assets.length}
                    </div>
                    <div className="space-y-1">
                      {assets.map((asset) => {
                        const assetUrl =
                          asset.slug && typeof asset.slug === "string" && asset.slug.startsWith("/")
                            ? asset.slug
                            : buildAssetPath(asset);
                        const isSelected =
                          flatItems[selectedIndex]?.id === `asset-${asset.id}`;

                        return (
                          <div
                            key={asset.id}
                            onClick={() => handleSelect(assetUrl)}
                            className={`flex items-center justify-between px-3 py-2 rounded-control cursor-pointer transition-colors border ${
                              isSelected
                                ? "bg-tint-3 border-hairline-strong"
                                : "border-transparent hover:bg-tint-2"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-control overflow-hidden bg-surface flex-shrink-0 relative border border-line">
                                {asset.cover ? (
                                  <Image
                                    src={getOriginalImageUrl(asset.cover)}
                                    alt={asset.name}
                                    width={40}
                                    height={40}
                                    className="w-full h-full object-cover"
                                  />
                                ) : asset.thumbnail ? (
                                  // Plain img: Poly Haven textures load straight from their CDN, past our image optimizer
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={asset.thumbnail}
                                    alt={asset.name}
                                    width={40}
                                    height={40}
                                    loading="lazy"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-surface-raised flex items-center justify-center text-xs font-mono text-fg-secondary">
                                    .SKP
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm text-fg truncate">
                                  {asset.name}
                                </div>
                                <div className="text-xs text-fg-secondary font-mono truncate">
                                  {asset.subCategoryName ||
                                    asset.sub_category?.name ||
                                    "Model"}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              !loading && (
                <div className="py-8 text-center text-sm text-fg-secondary">
                  No models or categories found for &ldquo;{query}&rdquo;
                </div>
              )
            )
          ) : (
            <div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full mb-4 flex flex-col items-center gap-1 rounded-tile border border-dashed border-line-strong px-4 py-5 text-center hover:bg-tint-2 transition-colors cursor-pointer"
              >
                <CameraIcon className="w-6 h-6 text-action" />
                <span className="text-sm font-medium text-fg">Search with a photo</span>
                <span className="text-xs text-fg-secondary">Drop a photo here, paste it, or choose one</span>
              </button>
              <div className="text-xs font-medium text-fg-secondary px-3 mb-1">
                Popular collections
              </div>
              <div className="space-y-1">
                {[
                  { title: "Bed", query: "Bed" },
                  { title: "New Model", query: "New Model" },
                  { title: "Marble", query: "Marble" },
                  { title: "Tiles", query: "Tiles" },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => {
                      setQuery(item.query);
                      inputRef.current?.focus();
                    }}
                    className="flex items-center justify-between h-10 px-3 rounded-control border border-transparent hover:bg-tint-2 cursor-pointer text-sm text-fg transition-colors"
                  >
                    <span className="truncate">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer info bar */}
        <div className="hidden sm:flex items-center mt-4 pt-3 border-t border-hairline text-xs text-fg-muted">
          <span>
            <kbd className={kbdClass}>Enter</kbd> to open · <kbd className={kbdClass}>↑</kbd> <kbd className={kbdClass}>↓</kbd> to move
          </span>
        </div>
          </>
        )}
      </div>
    </div>
  );
}
