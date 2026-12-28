// Phones: screens below Tailwind's sm breakpoint (640px)
export const PHONE_QUERY = "(max-width: 639px)";

// Exact sizes for top-of-page banners: phones get 300x250, bigger screens the widest leaderboard that fits
const PHONE_SIZE = { width: 300, height: 250 };
const WIDE_SIZES = [
  { width: 728, height: 90 },
  { width: 468, height: 60 },
];

// A fixed size never grows after load, so the banner cannot push the page down; null keeps the responsive ad
export function topBannerSize(boxWidth, isPhone) {
  if (isPhone) return PHONE_SIZE;
  return WIDE_SIZES.find((size) => size.width <= boxWidth) ?? null;
}

// The tall bar above the catalog, 250px high for the common 970x250 ad: it fills the height its box reserves (less 8px padding),
// 16px in from the sides so the round corners never cut it.
// Where the box is low (tablets) it is a normal top banner. 1200px is AdSense's limit.
export function tallBannerSize(boxWidth, isPhone, boxHeight) {
  if (isPhone || boxHeight < 250) return topBannerSize(boxWidth, isPhone);
  return { width: Math.min(boxWidth - 32, 1200), height: boxHeight - 8 };
}

// The square beside the catalog. 200px when a scrollbar narrows the column, or the ad would be cut off
export function sideAdSize(boxWidth) {
  const side = boxWidth >= 250 ? 250 : 200;
  return { width: side, height: side };
}

// Size attributes for the AdSense <ins>. A fixed size is Google's "exact size per screen width" option,
// which requires leaving out data-ad-format and data-full-width-responsive.
export function insSizeProps({ format, fullWidthResponsive, fixedSize = null }) {
  if (fixedSize) {
    return {
      // verticalAlign: as text it would sit on a baseline and make its box 7px taller than reserved
      style: { display: "inline-block", verticalAlign: "top", width: `${fixedSize.width}px`, height: `${fixedSize.height}px` },
    };
  }
  return {
    style: { display: "block", width: "100%", minWidth: format === "fluid" ? "250px" : undefined },
    "data-ad-format": format,
    "data-full-width-responsive": fullWidthResponsive ? "true" : "false",
  };
}
