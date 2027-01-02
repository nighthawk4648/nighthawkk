"use client";
import { useState, useMemo } from "react";
import { FiFileText } from "react-icons/fi";
import slugify from "@/utils/slugify";
import PlanPromo from "@/components/Pricing/PlanPromo";
import CollapsibleHtml from "@/components/Shared/CollapsibleHtml";
import LinkedAssetsSection from "@/components/Shared/LinkedAssets/LinkedAssetsSection";
import InFeedAd from "@/components/Shared/GoogleAdsense/InFeedAd";
import ResponsiveBannerAd from "@/components/Shared/GoogleAdsense/ResponsiveBannerAd";
import { formatLabel } from "@/utils/formatAssetSize";
import { canDownloadFree, countFreeDownload, getStore } from "@/utils/freeDownloads";
import { viewerImages } from "@/utils/assetImages";
import { sendEvent } from "@/utils/siteEvents";
import { sendAction } from "@/utils/visits";
import { useAssetAccess } from "./useAssetAccess";
import { useModelViewer } from "./useModelViewer";
import AssetBreadcrumb from "./AssetBreadcrumb";
import ModelViewer from "./ModelViewer";
import ViewerLightbox from "./ViewerLightbox";
import DownloadCard from "./DownloadCard";
import LicenseCard from "./LicenseCard";
import AccessModal from "./AccessModal";
import RelatedAssets from "./RelatedAssets";

export default function AssetDetails({ assetDetails, relatedAssets = [] }) {
  const [showModal, setShowModal] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [toast, setToast] = useState(null);

  const access = useAssetAccess(assetDetails);
  const { isPatron, isAuthenticated, isBlocked, authLoading } = access;

  const images = useMemo(() => viewerImages(assetDetails), [assetDetails]);
  const viewer = useModelViewer(images);

  // Toast notification helper
  const showToast = (message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((current) => (current?.message === message ? null : current));
    }, 3200);
  };

  // The box of a locked PRO model; a signed-in member without PRO who wanted it is counted
  const openLocked = () => {
    if (isAuthenticated && !isBlocked) sendEvent({ type: "wanted_pro", assetId: assetDetails.id });
    setShowModal(true);
  };

  // Download handler
  const handleDownload = async () => {
    if (!assetDetails?.id || isDownloading) return;

    // The session cookie proves who is downloading; no token goes in the URL
    const downloadUrl = `${process.env.NEXT_PUBLIC_BACKEND_BASE_URL}/assets/${assetDetails.id}/download`;

    // PRO models need a signed-in PRO account; everything else downloads directly
    if (assetDetails?.access_type === "paid" && !isPatron) {
      openLocked();
      return;
    }

    // Signed-out visitors get a limited number of free downloads, counted in this browser
    if (assetDetails?.access_type !== "paid" && !isAuthenticated && !authLoading) {
      const store = getStore();
      if (!canDownloadFree(store)) {
        setShowModal(true);
        return;
      }
      // Only a file that is really there uses up the free download (the server never counts a HEAD)
      setIsDownloading(true);
      const file = await fetch(downloadUrl, { method: "HEAD" }).catch(() => null);
      if (!file?.ok) {
        setIsDownloading(false);
        showToast("The download didn't start. Please try again in a moment.", "error");
        return;
      }
      countFreeDownload(store);
    }

    setIsDownloading(true);
    sendAction("download");

    const a = document.createElement("a");
    a.style.display = "none";
    a.href = downloadUrl;
    a.download = "";
    document.body.appendChild(a);
    a.click();

    setTimeout(() => {
      document.body.removeChild(a);
      setIsDownloading(false);
    }, 1200);
  };

  // Breadcrumb taxonomy variables
  const categoryName =
    assetDetails?.sub_category?.category?.name ||
    "Sketchup 3D models";
  const categorySlug =
    assetDetails?.sub_category?.category?.slug ||
    slugify(categoryName);
  const categoryId =
    assetDetails?.sub_category?.category?.id ||
    "1";
  const subCategoryName =
    assetDetails?.sub_category?.name ||
    "3D Models";
  const subCategorySlug =
    assetDetails?.sub_category?.slug ||
    slugify(subCategoryName);
  const subCategoryId =
    assetDetails?.sub_category?.id ||
    assetDetails?.sub_category_id ||
    "";
  const categoryHref = `/${categorySlug}-${categoryId}`;
  const subCategoryHref = `${categoryHref}/${subCategorySlug}-${subCategoryId}`;

  return (
    <div className="w-full min-h-screen text-fg font-sans pt-6 sm:pt-10 pb-20 px-4 sm:px-6 md:px-[0.5in] relative overflow-hidden bg-transparent">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 pointer-events-none animate-fadeIn">
          <div className="px-4 py-2.5 rounded-tile text-xs font-mono bg-surface-raised border border-line text-fg shadow-float flex items-center gap-2 pointer-events-auto">
            <span
              className={`w-2 h-2 rounded-full ${
                toast.type === "success" ? "bg-action" : "bg-action/60"
              }`}
            />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main 1600px Max-width Container */}
      <div className="max-w-[1600px] mx-auto space-y-8 sm:space-y-10">

        <AssetBreadcrumb
          assetName={assetDetails?.name}
          categoryName={categoryName}
          categoryHref={categoryHref}
          subCategoryName={subCategoryName}
          subCategoryHref={subCategoryHref}
        />

        {/* TOP ROW: ad 70% | plan box 30% (phones get the plan box only) */}
        <div className="mb-2 grid grid-cols-1 lg:grid-cols-[7fr_3fr] gap-4 items-stretch">
          <div className="hidden lg:block min-w-0">
            <ResponsiveBannerAd className="h-full" />
          </div>
          <PlanPromo />
        </div>

        {/* MAIN 12-COLUMN ASYMMETRIC SPLIT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN (lg:col-span-8): Viewport & Specifications Sheet */}
          {/* contents below lg so children reorder in the page grid: viewer, download, then description */}
          <div className="lg:col-span-8 contents lg:flex lg:flex-col lg:gap-5">

            <ModelViewer asset={assetDetails} viewer={viewer} images={images} onToast={showToast} />

            {/* Textures & Materials Used (internal linking) */}
            <LinkedAssetsSection
              assets={assetDetails?.used_assets}
              title="Textures & Materials Used in this Model"
              className="order-1 lg:order-none"
            />

            {/* Model Description & Specifications Card */}
            {assetDetails?.short_description && (
              <div className="order-1 lg:order-none bg-surface/30 backdrop-blur-2xl rounded-panel border border-hairline p-5 sm:p-7 overflow-hidden relative space-y-3.5">
                <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] via-transparent to-action/[0.02] pointer-events-none" />
                <div className="flex items-center justify-between pb-3.5 border-b border-hairline relative z-10">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-action" />
                    <h2 className="text-xs font-mono uppercase tracking-wide text-action font-semibold flex items-center gap-2">
                      <FiFileText className="w-3.5 h-3.5" />
                      Model Description
                    </h2>
                  </div>
                  <span className="text-[11px] font-mono text-fg-muted uppercase">
                    Overview
                  </span>
                </div>

                <div className="relative z-10 space-y-3.5">
                  <CollapsibleHtml
                    html={assetDetails.short_description}
                    className="[&_strong]:text-fg [&_b]:text-fg [&_h1]:text-fg [&_h2]:text-fg [&_h3]:text-fg"
                  />
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN (Sticky Download Hub - lg:col-span-4) */}
          <div className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24">

            <DownloadCard
              asset={assetDetails}
              access={access}
              formatName={formatLabel(categoryName)}
              isDownloading={isDownloading}
              onDownload={handleDownload}
              onLocked={openLocked}
            />

            {/* 3D Asset License & Model Guarantee Card (Separates Download from Ad) */}
            <LicenseCard />

            {/* Right Rail In-Feed AdSense */}
            <InFeedAd />

          </div>
        </div>

        <RelatedAssets
          assets={relatedAssets}
          categoryName={categoryName}
          categorySlug={categorySlug}
          subCategoryName={subCategoryName}
          subCategorySlug={subCategorySlug}
          subCategoryHref={subCategoryHref}
        />

        {/* Bottom ad banner, not on phones */}
        <div className="hidden sm:block">
          <ResponsiveBannerAd />
        </div>

      </div>

      {showModal && <AccessModal access={access} onClose={() => setShowModal(false)} />}

      {viewer.isFullscreen && (
        <ViewerLightbox assetName={assetDetails?.name} viewer={viewer} images={images} />
      )}
    </div>
  );
}
