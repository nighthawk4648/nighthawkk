// Hide-on-scroll rule for the navbar: hide when scrolling down, show on any real scroll up.
export const NAV_SHOW_ZONE = 80; // px from the top where the navbar always shows
export const NAV_SCROLL_SLACK = 8; // smaller moves are trackpad/phone jitter and change nothing

// Returns the next { hidden, lastY }. lastY only moves on a counted scroll, so slow scrolling still adds up.
export function nextNavState({ y, lastY, hidden, menuOpen }) {
  if (menuOpen || y < NAV_SHOW_ZONE) return { hidden: false, lastY: y };
  const delta = y - lastY;
  if (Math.abs(delta) < NAV_SCROLL_SLACK) return { hidden, lastY };
  return { hidden: delta > 0, lastY: y };
}
