// The Supported by row: which card a logo has, and how the moving row is filled. The same file in the website and the admin panel: keep them identical.
export const cardOf = (logo, look) => (logo.back === "same" ? look.card : logo.back);

const SECONDS = { slow: 9, normal: 6, fast: 3.5 }; // for one logo to pass

// How often the logos are repeated so that one set is wider than the row, and how long one set takes to pass
export function movingRow(count, look) {
  const copies = count ? Math.max(1, Math.ceil((Math.max(look.cols, look.phone) + 1) / count)) : 0;
  return { copies, seconds: count * copies * (SECONDS[look.speed] || SECONDS.normal) };
}
