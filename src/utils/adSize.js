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

// Size attributes for the AdSense <ins>. A fixed size is Google's "exact size per screen width" option,
// which requires leaving out data-ad-format and data-full-width-responsive.
export function insSizeProps({ format, fullWidthResponsive, fixedSize = null }) {
  if (fixedSize) {
    return {
      style: { display: "inline-block", width: `${fixedSize.width}px`, height: `${fixedSize.height}px` },
    };
  }
  return {
    style: { display: "block", width: "100%", minWidth: format === "fluid" ? "250px" : undefined },
    "data-ad-format": format,
    "data-full-width-responsive": fullWidthResponsive ? "true" : "false",
  };
}
