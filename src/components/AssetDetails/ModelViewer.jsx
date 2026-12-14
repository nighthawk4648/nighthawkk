"use client";

import { useState, ViewTransition } from "react";
import Image from "next/image";
import { FiChevronLeft, FiChevronRight, FiMaximize } from "react-icons/fi";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { cardImageFor } from "@/utils/cardImage";
import { ShaderModes, ZoomControls, AngleLoading } from "./viewerParts";

export default function ModelViewer({ asset, viewer, images, onToast }) {
  const [cardCopy, setCardCopy] = useState(() => cardImageFor(asset?.id));
  const {
    activeImageIndex,
    activeImage,
    isAngleLoading,
    zoomLevel,
    isDragging,
    shaderMode,
    shaderFilterStyle,
    switchAngle,
    handlePrevAngle,
    handleNextAngle,
    handleZoomChange,
    handleResetZoom,
  } = viewer;

  return (
    <div className="bg-surface/50 border border-line rounded-panel overflow-hidden relative">

      {/* Top Floating Controls (Shader modes - hidden on mobile) */}
      <div className="absolute top-4 inset-x-4 z-20 hidden sm:flex items-center justify-start pointer-events-none">
        <ShaderModes
          mode={shaderMode}
          className="bg-surface-raised/90 backdrop-blur-md border border-line p-1 rounded-full flex items-center gap-1 pointer-events-auto"
          onSelect={(id, label) => {
            viewer.setShaderMode(id);
            onToast(`Mode: ${label}`);
          }}
        />
      </div>

      {/* Main Canvas Stage */}
      <div
        className={`aspect-[4/3] sm:aspect-[16/9] bg-gradient-to-b from-surface/20 to-canvas/80 flex items-center justify-center relative overflow-hidden select-none group/canvas ${
          zoomLevel > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
        {...viewer.panHandlers}
      >
        {/* Subtle radial center glow */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(79,219,134,0.06)_0%,transparent_70%)] pointer-events-none" />

        {/* Blurred Floor Shadow (only visible at 1x for crisp CAD render) */}
        <div
          className={`absolute bottom-12 w-3/4 h-8 bg-black/80 blur-xl rounded-full transform scale-y-50 pointer-events-none transition-opacity duration-300 ${
            zoomLevel > 1 ? "opacity-0" : "opacity-100"
          }`}
        />

        {/* Left Navigation Arrow (hidden on mobile, tap thumbs or swipe) */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handlePrevAngle}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white border border-hairline-strong backdrop-blur-md hidden sm:flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Previous camera angle"
            title="Previous Angle (← key)"
          >
            <FiChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* Right Navigation Arrow (hidden on mobile, tap thumbs or swipe) */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handleNextAngle}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/90 text-white/80 hover:text-white border border-hairline-strong backdrop-blur-md hidden sm:flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Next camera angle"
            title="Next Angle (→ key)"
          >
            <FiChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Stage Zoom & Fullscreen Toolbar (Zoom hidden on mobile, Fullscreen accessible) */}
        <div className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 bg-black/70 backdrop-blur-md border border-hairline-strong rounded-tile p-1 shadow-float">
          <div className="hidden sm:flex items-center gap-1.5">
            <ZoomControls zoomLevel={zoomLevel} onZoom={handleZoomChange} onReset={handleResetZoom} />

            <div className="w-px h-4 bg-tint-4 my-auto mx-0.5" />
          </div>

          {/* Fullscreen Inspect Button */}
          <button
            type="button"
            onClick={viewer.openFullscreen}
            className="p-1.5 rounded-control text-fg-secondary hover:text-action hover:bg-tint-3 transition-colors cursor-pointer"
            aria-label="Fullscreen inspection"
            title="Fullscreen Lightbox Inspection"
          >
            <FiMaximize className="w-4 h-4" />
          </button>
        </div>

        {/* Model Render Image Container with Zoom & Pan Transforms */}
        <ViewTransition name={`asset-img-${asset.id}`} share="morph" default="none">
          <div
            className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none"
            style={viewer.imageTransform}
          >
            {/* Arriving from a catalog card: its picture is already downloaded, so the morph lands on it */}
            {cardCopy && activeImageIndex === 0 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cardCopy} alt="" className="absolute inset-0 h-full w-full object-contain" />
            )}
            <Image
              key={activeImage?.image || activeImageIndex}
              src={getOriginalImageUrl(activeImage?.image)}
              alt={activeImage?.alt?.trim() || asset?.name || "3D Model Render"}
              fill
              sizes="(max-width: 1024px) 100vw, 65vw"
              priority
              fetchPriority="high"
              loading="eager"
              onLoad={() => {
                viewer.setIsAngleLoading(false);
                setCardCopy(null);
              }}
              onError={() => viewer.setIsAngleLoading(false)}
              style={shaderFilterStyle}
              className={`object-contain drop-shadow-[0_16px_36px_rgba(0,0,0,0.85)] select-none transition-all duration-300 ${
                isAngleLoading ? "opacity-30 scale-[0.98]" : "opacity-100 scale-100"
              }`}
            />
          </div>
        </ViewTransition>

        {isAngleLoading && <AngleLoading />}
      </div>

      {/* Bottom Angle Carousel */}
      <div className="p-3 bg-surface/70 border-t border-line flex items-center gap-2 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-mono uppercase text-fg-muted mr-1 hidden sm:inline">
          Camera:
        </span>
        {images.slice(0, 5).map((img, idx) => (
          <button
            key={img?.id || idx}
            type="button"
            onClick={() => {
              if (activeImageIndex !== idx) {
                switchAngle(idx);
                onToast(`Switched to Camera Angle #${idx + 1}`);
              }
            }}
            className={`w-12 h-9 rounded-control overflow-hidden border-2 transition-all hover:scale-105 relative bg-canvas ${
              activeImageIndex === idx
                ? "border-action"
                : "border-line hover:border-line-control"
            }`}
            title={img?.alt || `Angle #${idx + 1}`}
          >
            <Image
              src={getOriginalImageUrl(img?.image)}
              alt={img?.alt || `Angle #${idx + 1}`}
              width={48}
              height={36}
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
