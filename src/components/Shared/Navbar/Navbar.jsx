"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { SiPatreon } from "react-icons/si";
import {
  patreonStartUrl,
  PATREON_JOIN_URL,
  PATREON_MANAGE_URL,
} from "@/utils/authApi";
import { hasLivePolar, membershipKind, planBadge, polarProblem, polarText, proUntilText } from "@/utils/membership";
import ManageBillingButton from "@/components/Pricing/ManageBillingButton";
import { formatAssetSize } from "@/utils/formatAssetSize";
import dynamic from "next/dynamic";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { categoryPath } from "@/utils/paths";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { nextNavState } from "@/utils/navbarScroll";

const preloadSearchModal = () => import("./SearchModal");

const SearchModal = dynamic(() => import("./SearchModal"), {
  ssr: false,
  loading: () => null,
});

export default function Navbar({ categories = [], featuredAsset = null }) {
  const { user: siteUser, loading: siteLoading, signOut, openAuth } = useAuth();
  const pathname = usePathname();
  const kind = membershipKind(siteUser);
  const badge = planBadge(siteUser);

  const [isBrowseOpen, setIsBrowseOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [initialSearchQuery, setInitialSearchQuery] = useState("");
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [isNavHidden, setIsNavHidden] = useState(false);

  const browseRef = useRef(null);
  const userMenuRef = useRef(null);
  const headerRef = useRef(null);
  const navScroll = useRef(null);

  const anyMenuOpen = isBrowseOpen || isSearchOpen || isUserMenuOpen || isMobileMenuOpen;

  // Hide on scroll down, show on scroll up (rule in utils/navbarScroll)
  useEffect(() => {
    // Start from where the page already is (a reload can land mid-page)
    navScroll.current ??= { hidden: false, lastY: window.scrollY };
    let frame = 0;
    const update = () => {
      frame = 0;
      navScroll.current = nextNavState({ ...navScroll.current, y: window.scrollY, menuOpen: anyMenuOpen });
      setIsNavHidden(navScroll.current.hidden);
    };
    update();
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [anyMenuOpen]);

  // Lets the blog's sticky side rails move up into the space the navbar left
  useEffect(() => {
    document.documentElement.toggleAttribute("data-nav-hidden", isNavHidden);
  }, [isNavHidden]);

  // Idle preload of search modal bundle chunk (zero initial bundle bloat)
  useEffect(() => {
    if (typeof window !== "undefined") {
      if ("requestIdleCallback" in window) {
        window.requestIdleCallback(() => preloadSearchModal());
      } else {
        setTimeout(() => preloadSearchModal(), 2000);
      }
    }
  }, []);

  // Global keyboard listener for Escape & custom open-search-modal event
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setIsBrowseOpen(false);
        setIsUserMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    const handleOpenSearchEvent = (e) => {
      const query = e.detail?.query || "";
      setInitialSearchQuery(query);
      setIsSearchOpen(true);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("open-search-modal", handleOpenSearchEvent);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("open-search-modal", handleOpenSearchEvent);
    };
  }, []);

  // Close flyouts and mobile drawer on click/tap outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (browseRef.current && !browseRef.current.contains(e.target)) {
        setIsBrowseOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, {
      passive: true,
    });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, []);

  // Extract top categories for the Browse flyout (sorted: 3D models -> Textures -> Plugins)
  const sortedCategories = useMemo(() => {
    return [...categories].sort(
      (a, b) => (Number(a.id) || 0) - (Number(b.id) || 0),
    );
  }, [categories]);

  // shortcut: the 4 oldest categories, pick which 4 when more are added
  const topCategories = sortedCategories.slice(0, 4);

  // Featured Sofa metadata (Asset ID 247: /sketchup-3d-models/sofa/stockholm-sundhamn-beige-sofa-by-ikea-247)
  const STOCKHOLM_SOFA = {
    id: 247,
    name: "Stockholm Sundhamn beige sofa by ikea",
    cover: "cover-1757323725958.png",
    access_type: "free",
    size: "Native .SKP",
    categoryName: "Sketchup 3D models",
    subCategoryName: "Sofa",
    href: "/sketchup-3d-models/sofa/stockholm-sundhamn-beige-sofa-by-ikea-247",
  };

  // Featured asset (ID 247) is fetched directly by the layout; category/subcategory come with it
  const featuredSubCategory = featuredAsset?.sub_category || null;
  const featuredCategory = featuredSubCategory?.category || null;

  // Resolved metadata with guaranteed Stockholm sofa presentation
  const featuredCover = featuredAsset?.cover || STOCKHOLM_SOFA.cover;
  const featuredName = featuredAsset?.name || STOCKHOLM_SOFA.name;
  const featuredCategoryName =
    featuredCategory?.name || STOCKHOLM_SOFA.categoryName;
  const featuredSubCategoryName =
    featuredSubCategory?.name || STOCKHOLM_SOFA.subCategoryName;
  const featuredAccessType =
    featuredAsset?.access_type || STOCKHOLM_SOFA.access_type;
  const featuredSize = formatAssetSize(featuredAsset) || STOCKHOLM_SOFA.size;
  const featuredAssetHref =
    featuredAsset && featuredCategory && featuredSubCategory
      ? buildAssetPath(featuredAsset)
      : STOCKHOLM_SOFA.href;

  return (
    <>
      {/* Sticky Floating Header Nav (Full-bleed fluid with 0.5in side margin) */}
      <header
        ref={headerRef}
        className={`site-header sticky top-4 z-40 px-4 md:px-[0.5in] w-full transition-all duration-[350ms] ease-out motion-reduce:transition-none mb-4 sm:mb-6 ${
          isNavHidden ? "-translate-y-[calc(100%+1rem)] opacity-0 pointer-events-none" : ""
        }`}
        // Tabbing into a hidden navbar brings it back
        onFocus={() => {
          if (navScroll.current) navScroll.current.hidden = false;
          setIsNavHidden(false);
        }}
      >
        <div className="h-14 rounded-full px-3.5 sm:px-6 flex items-center justify-between relative w-full">
          {/* The glass is its own layer: a blur on this bar itself would stop the dropdowns inside it from blurring the page */}
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 rounded-full border border-hairline bg-black/20 shadow-float backdrop-blur-md"
          />
          {/* Left: Hamburger (Mobile) + Wordmark & Desktop Navigation */}
          <div className="flex items-center gap-2.5 sm:gap-4 md:gap-8 min-w-0">
            {/* Mobile Drawer Hamburger Button */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle menu"
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-fg-secondary hover:text-fg hover:bg-surface-raised transition-colors shrink-0 cursor-pointer"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {isMobileMenuOpen ? (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M6 18L18 6M6 6l12 12"
                  />
                ) : (
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                )}
              </svg>
            </button>

            {/* Wordmark */}
            <Link
              href="/"
              className="flex items-center text-lg sm:text-xl font-medium tracking-tight-brand gap-[0.25em] select-none group font-sans shrink-0"
            >
              <span className="text-fg group-hover:text-fg/90 transition-colors">
                Sketch
              </span>
              <span className="text-action">shaper</span>
            </Link>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-fg-secondary">
              <div className="relative" ref={browseRef}>
                <button
                  type="button"
                  onClick={() => setIsBrowseOpen(!isBrowseOpen)}
                  aria-expanded={isBrowseOpen}
                  className={`px-3.5 py-1.5 rounded-full hover:text-fg hover:bg-surface-raised transition-colors flex items-center gap-1.5 ${
                    isBrowseOpen ? "text-fg bg-surface-raised" : ""
                  }`}
                >
                  <span>Browse</span>
                  <svg
                    className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                      isBrowseOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {/* Browse Flyout Panel (Golden Ratio Layout: 1.618fr : 1fr) */}
                {isBrowseOpen && (
                  <div className="absolute top-12 left-0 w-[780px] !bg-glass/55 backdrop-blur-2xl rounded-panel p-6 shadow-float border border-line-strong transition-all z-50 text-fg">
                    {/* Header bar inside Browse with compact, non-stretched Search Button */}
                    <div className="flex items-center justify-between pb-3.5 mb-5 border-b border-line/60">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-action" />
                        <span className="text-xs font-mono uppercase tracking-wide text-fg-secondary">
                          Browse Catalog
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setIsBrowseOpen(false);
                          setIsSearchOpen(true);
                        }}
                        onMouseEnter={preloadSearchModal}
                        className="w-72 max-w-full flex items-center justify-between px-3 py-1.5 rounded-control bg-tint-2 hover:bg-tint-3 border border-hairline hover:border-action/40 transition-all text-left group"
                      >
                        <div className="flex items-center gap-2 text-fg-secondary group-hover:text-fg text-xs truncate">
                          <svg
                            className="w-3.5 h-3.5 text-fg-secondary group-hover:text-action transition-colors flex-shrink-0"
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
                          <span className="truncate">Search 3D models...</span>
                        </div>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[1.618fr_1fr] gap-8">
                      {/* Left: Top Categories */}
                      <div>
                        <div className="text-xs font-mono uppercase tracking-wide text-fg-secondary mb-4">
                          Top Categories (Live Catalog)
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          {topCategories.map((category) => {
                            const assetCount =
                              category.sub_categories?.reduce(
                                (acc, sub) => acc + (sub._count?.assets || 0),
                                0,
                              ) || 0;

                            return (
                              <Link
                                key={category.id}
                                href={categoryPath(category)}
                                onClick={() => setIsBrowseOpen(false)}
                                className="flex items-center justify-between p-2.5 rounded-control hover:bg-surface-raised group transition-colors"
                              >
                                <span className="text-fg group-hover:text-action transition-colors truncate">
                                  {category.name}
                                </span>
                                {assetCount > 0 && (
                                  <span className="text-xs text-fg-secondary font-mono ml-2 flex-shrink-0">
                                    {assetCount.toLocaleString()}
                                  </span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                        <div className="mt-4 pt-4 border-t border-line flex justify-end items-center text-xs">
                          <Link
                            href="/#categories"
                            onClick={() => setIsBrowseOpen(false)}
                            className="text-action hover:underline font-medium"
                          >
                            View all categories &rarr;
                          </Link>
                        </div>
                      </div>

                      {/* Right: Featured Release */}
                      <div className="border-l border-line/60 pl-6 hidden md:block">
                        <div className="text-xs font-mono uppercase tracking-wide text-fg-secondary mb-3">
                          Featured Release
                        </div>
                        <Link
                          href={featuredAssetHref}
                          onClick={() => setIsBrowseOpen(false)}
                          className="block rounded-tile overflow-hidden border border-line bg-surface group cursor-pointer hover:border-action/50 transition-colors"
                        >
                          <div className="aspect-video relative overflow-hidden bg-surface-raised">
                            <Image
                              src={getOriginalImageUrl(featuredCover)}
                              alt={featuredName}
                              fill
                              sizes="(max-width: 768px) 100vw, 320px"
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className={`absolute top-2 left-2 px-2 py-0.5 rounded-tag text-[11px] font-mono border ${featuredAccessType === "paid" ? "bg-pro-tintBg text-pro-tintFg border-pro-tintLine" : "bg-action-tintBg text-action-tintFg border-action-tintLine"}`}>
                              {featuredAccessType === "paid" ? "PRO" : "Free"}
                            </span>
                          </div>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <Link
                href="/gallery"
                className="px-3.5 py-1.5 rounded-full hover:text-fg hover:bg-surface-raised transition-colors"
              >
                Gallery
              </Link>
              <Link
                href="/blog"
                className="px-3.5 py-1.5 rounded-full hover:text-fg hover:bg-surface-raised transition-colors"
              >
                Articles
              </Link>
              <Link
                href="/contact"
                className="px-3.5 py-1.5 rounded-full hover:text-fg hover:bg-surface-raised transition-colors"
              >
                Contact
              </Link>
              <Link
                href="/pricing"
                className="px-3.5 py-1.5 rounded-full font-bold text-fg hover:bg-surface-raised transition-colors"
              >
                Pricing
              </Link>
            </nav>
          </div>

          {/* Right: Extension pill (desktop), account control */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Extension Pill (Action green tint, bolt icon, links to /extension) - desktop only */}
            <Link
              href="/extension"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-action-tintBg text-action-tintFg border border-action-tintLine hover:bg-action/20 transition-all font-mono"
            >
              <svg
                className="w-3.5 h-3.5 text-action fill-current"
                viewBox="0 0 24 24"
              >
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              <span className="tracking-tight">Extension</span>
            </Link>

            {/* Account Control Container */}
            <div className="relative" ref={userMenuRef}>
              {siteUser ? (
                /* Signed in with an email account */
                <div>
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 glass-panel px-3 py-1 rounded-full border border-line hover:border-action transition-all cursor-pointer"
                  >
                    <div className="w-6 h-6 rounded-full bg-action/20 border border-action text-action flex items-center justify-center text-xs font-bold">
                      {(siteUser.name || siteUser.email)
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                    <span className="text-xs font-medium text-fg hidden sm:inline max-w-[100px] truncate">
                      {siteUser.name?.split(" ")[0] ||
                        siteUser.email.split("@")[0]}
                    </span>
                    {badge && (
                      <span
                        className={`text-[11px] font-mono font-semibold px-1.5 py-0.2 rounded-tag ${
                          badge === "AD-FREE" ? "border border-action text-action" : "bg-action text-canvas"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 !bg-surface/95 backdrop-blur-2xl rounded-tile p-3 shadow-float border border-line-strong z-50 text-fg">
                      <div className="px-3 py-2 border-b border-line mb-2">
                        <div className="text-xs font-medium text-fg truncate">
                          {siteUser.name || "Your account"}
                        </div>
                        <div className="text-[11px] font-mono text-fg-secondary truncate">
                          {siteUser.email}
                        </div>
                        {!siteUser.emailVerified && (
                          <div className="mt-1 text-[11px] text-fg-secondary">
                            Email not confirmed yet
                          </div>
                        )}
                      </div>
                      <Link
                        href="/account"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                      >
                        My account
                      </Link>
                      {kind === "blocked" ? (
                        <Link
                          href="/contact"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                        >
                          PRO access is paused &middot; contact us &rarr;
                        </Link>
                      ) : (
                        <>
                          {polarProblem(siteUser) && (
                            <div className="px-3 py-1.5 text-xs text-fg">
                              Payment problem &middot; please update your card in Manage billing
                            </div>
                          )}
                          {kind === "manual" && (
                            <div className="px-3 py-1.5 text-xs text-fg">
                              PRO &middot; {proUntilText(siteUser)}
                            </div>
                          )}
                          {kind === "adfree" && siteUser.proSource === "manual" && (
                            <div className="px-3 py-1.5 text-xs text-fg">
                              Ad-free &middot; {proUntilText(siteUser)}
                            </div>
                          )}
                          {hasLivePolar(siteUser) && (
                            <div className="px-3 py-1.5 text-xs text-fg">
                              {polarText(siteUser.polar)}
                            </div>
                          )}
                          {siteUser.proSource === "patreon" && (
                            <a
                              href={PATREON_MANAGE_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                            >
                              <SiPatreon aria-hidden="true" className="w-3 h-3" />
                              {/* with a Polar plan too, the tier name may be the Polar one */}
                              {siteUser.membershipTier && !hasLivePolar(siteUser)
                                ? `Patreon: ${siteUser.membershipTier}`
                                : "Patreon membership"}
                            </a>
                          )}
                          {kind === "adfree" &&
                            (siteUser.proSource === "patreon" ? (
                              <a
                                href={PATREON_MANAGE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                              >
                                Upgrade for PRO models
                              </a>
                            ) : (
                              <Link
                                href="/pricing"
                                onClick={() => setIsUserMenuOpen(false)}
                                className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                              >
                                Upgrade for PRO models
                              </Link>
                            ))}
                          {siteUser.polar && (
                            <ManageBillingButton className="block w-full text-left px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors cursor-pointer" />
                          )}
                          {kind === "free" && !polarProblem(siteUser) && (
                            <Link
                              href="/pricing"
                              onClick={() => setIsUserMenuOpen(false)}
                              className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                            >
                              Become a member
                            </Link>
                          )}
                          {/* Patreon only for patrons: someone who pays on our site never needs it */}
                          {(siteUser.patreonLinked || (kind === "free" && !siteUser.polar)) && (
                            <a
                              href={patreonStartUrl(pathname)}
                              className="block px-3 py-1.5 text-xs rounded-control hover:bg-surface-raised hover:text-action transition-colors"
                            >
                              {siteUser.patreonLinked
                                ? "Refresh Patreon status"
                                : "Already a patron? Connect Patreon"}{" "}
                              &rarr;
                            </a>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          signOut();
                        }}
                        className="w-full text-left px-3 py-1.5 text-xs text-danger hover:bg-surface-raised rounded-control transition-colors"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                /* Signed Out State (Default); hidden until we know, so it does not flash for signed-in visitors */
                <div
                  className={`flex items-center gap-2 ${siteLoading ? "auth-pending" : ""}`}
                >
                  <Link
                    href="/login"
                    onClick={(e) => {
                      e.preventDefault();
                      openAuth("login");
                    }}
                    className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full text-xs font-semibold bg-action text-canvas hover:bg-action-hover active:bg-action-pressed transition-colors"
                  >
                    Sign in
                  </Link>
                  <a
                    href={PATREON_JOIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-member text-white hover:bg-member-hover transition-colors"
                  >
                    Become a member
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Slide-down Drawer */}
        {isMobileMenuOpen && (
          <div className="md:hidden mt-2 !bg-surface/95 backdrop-blur-2xl rounded-panel p-5 border border-line shadow-float text-fg space-y-4 max-h-[calc(100vh-5.5rem)] overflow-y-auto">
            {/* Mobile Search Button */}
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSearchOpen(true);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-control bg-surface-raised border border-line text-left text-sm text-fg-secondary hover:text-fg hover:border-action/40 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <svg
                  className="w-4 h-4 text-action"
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
                <span>Search models, categories...</span>
              </div>
            </button>

            <div className="flex flex-col space-y-2 text-sm font-medium">
              <Link
                href="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control hover:bg-surface-raised"
              >
                Home
              </Link>
              <Link
                href="/gallery"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control hover:bg-surface-raised"
              >
                Gallery
              </Link>
              <Link
                href="/blog"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control hover:bg-surface-raised"
              >
                Articles
              </Link>
              <Link
                href="/contact"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control hover:bg-surface-raised"
              >
                Contact
              </Link>
              <Link
                href="/pricing"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control font-bold text-fg hover:bg-surface-raised"
              >
                Pricing
              </Link>
              <Link
                href="/extension"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-2 rounded-control hover:bg-surface-raised text-action font-mono"
              >
                SketchUp Extension
              </Link>
              {!siteUser && (
                <>
                  <Link
                    href="/login"
                    onClick={(e) => {
                      e.preventDefault();
                      setIsMobileMenuOpen(false);
                      openAuth("login");
                    }}
                    className="p-2 rounded-control hover:bg-surface-raised"
                  >
                    Sign in
                  </Link>
                  <a
                    href={PATREON_JOIN_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 rounded-control hover:bg-surface-raised flex items-center gap-2"
                  >
                    Become a member
                  </a>
                </>
              )}
            </div>

            <div className="border-t border-line pt-3">
              <div className="text-xs font-mono uppercase tracking-wide text-fg-secondary mb-2">
                Categories
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {topCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={categoryPath(cat)}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 rounded-control hover:bg-surface-raised text-fg-secondary hover:text-action truncate"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Universal Command Palette / Search Modal (Cmd+K) */}
      {isSearchOpen && (
        <SearchModal
          isOpen={isSearchOpen}
          initialQuery={initialSearchQuery}
          onClose={() => setIsSearchOpen(false)}
        />
      )}
    </>
  );
}
