// The FREE / PRO tag on every model; "lg" is the pill on the model page
export default function AccessBadge({ accessType, size = "sm", className = "" }) {
  const paid = accessType === "paid";
  const shape = size === "lg" ? "px-3 py-1 rounded-full text-xs" : "px-1.5 py-0.5 rounded-tag text-[11px]";
  const colours = paid ? "bg-pro text-canvas border-pro" : "bg-free text-white border-free";
  return (
    <span className={`${shape} font-mono font-semibold border ${colours} ${className}`}>
      {paid ? "PRO" : "FREE"}
    </span>
  );
}
