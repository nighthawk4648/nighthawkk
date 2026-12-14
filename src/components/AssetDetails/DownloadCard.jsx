"use client";

import { FiDownload, FiBox, FiHardDrive, FiLayers, FiLock } from "react-icons/fi";
import AccessBadge from "@/components/Shared/AccessBadge";
import { formatAssetSize } from "@/utils/formatAssetSize";

export default function DownloadCard({ asset, access, formatName, isDownloading, onDownload, onLocked }) {
  const { isPatron, isAuthenticated, isBlocked, isAdFreeOnly, authLoading } = access;
  const formattedSize = formatAssetSize(asset);

  return (
    <div className="bg-surface/30 backdrop-blur-2xl rounded-panel border border-hairline p-6 sm:p-7 overflow-hidden relative">

      {/* Subtle Specular Sheen & Glass Refraction */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] via-transparent to-action/[0.02] pointer-events-none" />
      <div className="absolute -top-24 -right-24 w-72 h-72 bg-action/[0.06] rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-72 h-72 bg-action/[0.04] rounded-full blur-3xl pointer-events-none" />

      {/* Top Meta Row */}
      <div className="flex items-center justify-between text-xs font-mono text-fg-secondary pb-3.5 border-b border-hairline relative z-10">
        <span className="glass-panel px-3 py-1 rounded-full text-xs text-fg-secondary border border-hairline">
          ASSET #{asset?.id || "SKP"}
        </span>
        <AccessBadge accessType={asset?.access_type} size="lg" />
      </div>

      <div className="mt-5 relative z-10">
        <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight font-sans">
          {asset?.name}
        </h1>
      </div>

      {/* 3-Row Technical Summary Stack */}
      <div className="mt-5 pt-4 border-t border-hairline space-y-2.5 font-mono text-xs relative z-10">
        {/* Row 1: Size */}
        <div className="bg-tint-1 backdrop-blur-md border border-hairline py-2.5 px-3.5 rounded-tile flex items-center justify-between hover:bg-tint-2 transition-colors">
          <div className="flex items-center gap-2 text-fg-secondary">
            <FiHardDrive className="w-3.5 h-3.5 text-action" />
            <span>Size</span>
          </div>
          <span className="font-bold text-fg">{formattedSize}</span>
        </div>

        {/* Row 2: Resolution */}
        <div className="bg-tint-1 backdrop-blur-md border border-hairline py-2.5 px-3.5 rounded-tile flex items-center justify-between hover:bg-tint-2 transition-colors">
          <div className="flex items-center gap-2 text-fg-secondary">
            <FiLayers className="w-3.5 h-3.5 text-action" />
            <span>Resolution</span>
          </div>
          <span className="font-bold text-action">
            {asset?.resolution || "4K PBR (Seamless)"}
          </span>
        </div>

        {/* Row 3: Format */}
        <div className="bg-tint-1 backdrop-blur-md border border-hairline py-2.5 px-3.5 rounded-tile flex items-center justify-between hover:bg-tint-2 transition-colors">
          <div className="flex items-center gap-2 text-fg-secondary">
            <FiBox className="w-3.5 h-3.5 text-action" />
            <span>Format</span>
          </div>
          <span className="font-bold text-fg">{formatName}</span>
        </div>
      </div>

      {/* Render Engine Compatibility Badges */}
      <div className="mt-4 relative z-10">
        <span className="block text-[11px] font-mono uppercase tracking-wide text-fg-muted mb-1.5">
          TESTED &amp; CALIBRATED FOR
        </span>
        <div className="flex flex-wrap gap-1.5 text-xs font-mono">
          <span className="glass-panel px-2.5 py-1 rounded-full text-fg-secondary border border-hairline text-xs font-mono bg-tint-1">
            V-Ray 6/7
          </span>
          <span className="glass-panel px-2.5 py-1 rounded-full text-fg-secondary border border-hairline text-xs font-mono bg-tint-1">
            Enscape 4.0+
          </span>
          <span className="glass-panel px-2.5 py-1 rounded-full text-fg-secondary border border-hairline text-xs font-mono bg-tint-1">
            D5 Render
          </span>
          <span className="glass-panel px-2.5 py-1 rounded-full text-fg-secondary border border-hairline text-xs font-mono bg-tint-1">
            Lumion 3D
          </span>
        </div>
      </div>

      {/* Primary Download CTA Button */}
      <div className="mt-6 pt-2 space-y-2 relative z-10">
        {asset?.access_type === "paid" ? (
          isPatron ? (
            <button
              type="button"
              onClick={onDownload}
              disabled={isDownloading}
              className="w-full bg-gradient-to-r from-pro to-action hover:brightness-110 active:scale-[0.99] text-canvas font-semibold text-sm py-3.5 px-4 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer font-sans"
            >
              <FiDownload className="w-4 h-4" />
              <span>{isDownloading ? "Downloading..." : "Download PRO .SKP Model"}</span>
            </button>
          ) : isAuthenticated ? (
            <button
              type="button"
              onClick={onLocked}
              className="w-full bg-member hover:bg-member-hover active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer font-sans"
            >
              <FiLock className="w-4 h-4" />
              <span>{isBlocked ? "PRO access is paused" : isAdFreeOnly ? "Upgrade to Unlock" : "Get PRO to Unlock"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLocked}
              className={`w-full bg-member hover:bg-member-hover active:scale-[0.99] text-white font-semibold text-sm py-3.5 px-4 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer font-sans ${authLoading ? "auth-pending" : ""}`}
            >
              <FiLock className="w-4 h-4" />
              <span>Sign in to Unlock</span>
            </button>
          )
        ) : (
          <button
            type="button"
            onClick={onDownload}
            disabled={isDownloading}
            className="w-full bg-action hover:bg-action-hover active:bg-action-pressed text-canvas font-semibold text-sm py-3.5 px-4 rounded-full shadow-glow flex items-center justify-center gap-2 transition-all cursor-pointer font-sans"
          >
            <FiDownload className="w-4 h-4" />
            <span>{isDownloading ? "Downloading..." : "Download"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
