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
