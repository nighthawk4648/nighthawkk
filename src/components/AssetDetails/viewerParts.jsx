"use client";

import { FiZoomIn, FiZoomOut, FiRotateCcw, FiLoader } from "react-icons/fi";

export const SHADER_MODES = [
  { id: "beauty", label: "Render" },
  { id: "clay", label: "Viewport" },
  { id: "wireframe", label: "Wireframe" },
];

export function ShaderModes({ mode, onSelect, className }) {
  return (
    <div className={className}>
      {SHADER_MODES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          onClick={() => onSelect(id, label)}
          className={`px-2.5 py-1 rounded-full text-xs font-mono font-medium transition-colors cursor-pointer ${
            mode === id
              ? "bg-fg text-canvas font-semibold"
              : "text-fg-secondary hover:text-fg hover:bg-surface/60"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function ZoomControls({ zoomLevel, onZoom, onReset, large = false }) {
  return (
    <>
      <button
        type="button"
        onClick={() => onZoom(-0.5)}
        disabled={zoomLevel <= 1}
        className="p-1.5 rounded-control text-fg-secondary hover:text-fg hover:bg-tint-3 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        title="Zoom Out"
      >
        <FiZoomOut className="w-4 h-4" />
      </button>

      <span
        className={
          large
            ? "text-xs font-mono px-2 text-fg min-w-[48px] text-center font-medium"
            : "text-[11px] font-mono px-1.5 text-fg min-w-[42px] text-center select-none font-medium"
        }
      >
        {Math.round(zoomLevel * 100)}%
      </span>

      <button
        type="button"
        onClick={() => onZoom(0.5)}
        disabled={zoomLevel >= 3}
        className="p-1.5 rounded-control text-fg-secondary hover:text-fg hover:bg-tint-3 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
        title="Zoom In"
      >
        <FiZoomIn className="w-4 h-4" />
      </button>

      {zoomLevel > 1 && (
        <button
          type="button"
          onClick={onReset}
          className="p-1.5 rounded-control text-fg-secondary hover:text-fg hover:bg-tint-3 transition-colors cursor-pointer"
          title="Reset Zoom"
        >
          <FiRotateCcw className="w-3.5 h-3.5" />
        </button>
      )}
    </>
  );
}

// Angle Switching Loading Pill Indicator
export function AngleLoading() {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
      <div className="bg-black/75 backdrop-blur-md px-3.5 py-2 rounded-tile border border-hairline-strong shadow-float flex items-center gap-2 text-xs font-mono text-fg animate-in fade-in duration-150">
        <FiLoader className="w-3.5 h-3.5 animate-spin text-action" />
        <span>Loading angle...</span>
      </div>
    </div>
  );
}
