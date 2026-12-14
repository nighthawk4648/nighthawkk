"use client";

import AdUnit from "./AdUnit";
import { topBannerSize } from "@/utils/adSize";

// A responsive ad grows after load (on desktop up to 280px) and pushes the page down.
// fixedSize (top-of-page banners) picks an exact size that fits the box: 300x250 on phones
// (box 260px = 250 + 8px padding + 2px border), 728x90 or 468x60 on bigger screens (box 100px).
export default function ResponsiveBannerAd({
  className = "",
  slot = "2114378043",
  adTest = false,
  fixedSize = false,
}) {
  return (
    <AdUnit
      slot={slot}
      format="auto"
      fullWidthResponsive={true}
      sizeFor={fixedSize ? topBannerSize : null}
      minHeight={fixedSize ? "min-h-[260px] sm:min-h-[100px]" : "min-h-[250px] sm:min-h-[100px]"}
      className={className}
      adTest={adTest}
    />
  );
}
