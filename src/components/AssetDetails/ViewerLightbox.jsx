"use client";

import Image from "next/image";
import { FiChevronLeft, FiChevronRight, FiX } from "react-icons/fi";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { ShaderModes, ZoomControls, AngleLoading } from "./viewerParts";

export default function ViewerLightbox({ assetName, viewer, images }) {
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
    <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-2xl flex flex-col justify-between p-4 sm:p-6 select-none">
      <div className="flex items-center justify-between pb-3 border-b border-hairline relative z-30">
        <div className="flex items-center gap-3 min-w-0">
          <h3 className="text-sm font-semibold text-fg truncate font-sans max-w-xs sm:max-w-md">
            {assetName}
          </h3>
          <span className="px-2 py-0.5 rounded-tag text-[11px] font-mono bg-tint-3 text-fg-secondary shrink-0">
            Angle {activeImageIndex + 1} of {images.length}
          </span>
        </div>

        {/* Shaders + Close Button */}
        <div className="flex items-center gap-3">
          <ShaderModes
            mode={shaderMode}
            className="hidden sm:flex items-center gap-1 bg-surface/60 border border-line rounded-full p-1"
            onSelect={(id) => viewer.setShaderMode(id)}
          />

          <button
            type="button"
            onClick={viewer.closeFullscreen}
            className="p-2 rounded-control bg-tint-3 hover:bg-tint-4 text-fg transition-all cursor-pointer"
            aria-label="Close fullscreen"
            title="Close (Esc)"
          >
            <FiX className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Fullscreen Canvas Body */}
      <div
        className={`flex-1 relative flex items-center justify-center overflow-hidden my-4 ${
          zoomLevel > 1 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
        {...viewer.panHandlers}
      >
        {/* Fullscreen Left Arrow */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handlePrevAngle}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/70 hover:bg-black/95 text-white border border-hairline-strong backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Previous angle"
            title="Previous Angle (← key)"
          >
            <FiChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* Fullscreen Right Arrow */}
        {images.length > 1 && (
          <button
            type="button"
            onClick={handleNextAngle}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/70 hover:bg-black/95 text-white border border-hairline-strong backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 cursor-pointer"
            aria-label="Next angle"
            title="Next Angle (→ key)"
          >
            <FiChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* High-Res Image Transform Stage */}
        <div
          className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none"
          style={viewer.imageTransform}
        >
          <Image
            key={activeImage?.image || activeImageIndex}
            src={getOriginalImageUrl(activeImage?.image)}
            alt={activeImage?.alt?.trim() || assetName || "3D Model Render"}
            fill
            sizes="100vw"
            onLoad={() => viewer.setIsAngleLoading(false)}
            onError={() => viewer.setIsAngleLoading(false)}
            style={shaderFilterStyle}
            className={`object-contain p-6 drop-shadow-[0_20px_48px_rgba(0,0,0,0.9)] select-none transition-all duration-300 ${
              isAngleLoading ? "opacity-30 scale-[0.98]" : "opacity-100 scale-100"
            }`}
          />
        </div>

        {isAngleLoading && <AngleLoading />}
      </div>

      {/* Bottom Toolbar & Carousel */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-3 border-t border-hairline relative z-30">
        {/* Angle Thumbnails */}
        <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1">
          {images.map((img, idx) => (
            <button
              key={img?.id || idx}
              type="button"
              onClick={() => {
                switchAngle(idx);
              }}
              className={`w-14 h-10 rounded-control overflow-hidden border-2 transition-all relative shrink-0 cursor-pointer ${
                activeImageIndex === idx
                  ? "border-action scale-105"
                  : "border-hairline hover:border-hairline-strong opacity-60 hover:opacity-100"
              }`}
            >
              <Image
                src={getOriginalImageUrl(img?.image)}
                alt={`Angle #${idx + 1}`}
                width={56}
                height={40}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 bg-black/60 border border-hairline-strong rounded-tile p-1.5 shrink-0">
          <ZoomControls large zoomLevel={zoomLevel} onZoom={handleZoomChange} onReset={handleResetZoom} />
        </div>
      </div>
    </div>
  );
}
