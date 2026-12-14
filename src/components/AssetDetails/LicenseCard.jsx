import { FiShield, FiCheckCircle } from "react-icons/fi";

export default function LicenseCard() {
  return (
    <div className="bg-surface/30 backdrop-blur-2xl border border-hairline rounded-panel p-4 sm:p-5 relative space-y-3">
      <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
        <div className="flex items-center gap-2">
          <FiShield className="w-4 h-4 text-action" />
          <span className="text-xs font-mono uppercase tracking-wide text-fg font-semibold">
            License &amp; Geometry
          </span>
        </div>
        <span className="text-[11px] font-mono text-action bg-action-tintBg border border-action-tintLine px-2 py-0.5 rounded-full">
          Verified .SKP
        </span>
      </div>

      {/* Highlighted 100% Human-Made Guarantee Badge */}
      <div className="p-2.5 rounded-tile bg-action-tintBg/50 border border-action-tintLine flex items-start gap-2.5">
        <FiCheckCircle className="w-4 h-4 text-action shrink-0 mt-0.5" />
        <span className="text-xs font-mono text-fg-secondary leading-relaxed">
          <strong className="text-action font-semibold">100% Human-Made:</strong> Each model is handcrafted by 3D artists with clean quad topology — zero AI-generated meshes.
        </span>
      </div>

      <div className="space-y-2 text-xs font-mono text-fg-secondary pt-0.5">
        <div className="flex items-start gap-2">
          <FiCheckCircle className="w-3.5 h-3.5 text-action/70 shrink-0 mt-0.5" />
          <span>
            <strong className="text-fg font-medium">Commercial &amp; Personal Renders:</strong> Royalty-free for client projects.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <FiCheckCircle className="w-3.5 h-3.5 text-action shrink-0 mt-0.5" />
          <span>
            <strong className="text-fg font-medium">Clean 3D Topology:</strong> 1:1 real-world scale, origin-centered axis.
          </span>
        </div>
        <div className="flex items-start gap-2">
          <FiCheckCircle className="w-3.5 h-3.5 text-action shrink-0 mt-0.5" />
          <span>
            <strong className="text-fg font-medium">Native SketchUp:</strong> Fully compatible with SketchUp 2022–2026.
          </span>
        </div>
      </div>
    </div>
  );
}
