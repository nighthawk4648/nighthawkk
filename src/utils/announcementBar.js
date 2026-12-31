// The announcement bar's colours and days. The same file in the website and the admin panel: keep them identical.
export const BAR_SETS = {
  green: { bg: "#162c1f", text: "#eef3e6", strong: "#e8c96a" },
  gold: { bg: "#e8c96a", text: "#15201a", strong: "#15201a" },
  light: { bg: "#eef3e6", text: "#15201a", strong: "#137a45" },
};
const HEX = /^#[0-9a-f]{6}$/i;
const DAY_MS = 24 * 60 * 60 * 1000;

export function barColors(bar) {
  if (bar.colors !== "own") return BAR_SETS[bar.colors] || BAR_SETS.green;
  const own = { bg: bar.own_bg, text: bar.own_text, strong: bar.own_strong };
  return Object.fromEntries(Object.entries(own).map(([key, value]) => [key, HEX.test(value) ? value : BAR_SETS.green[key]]));
}

export const utcDay = (now = new Date()) => now.toISOString().slice(0, 10);

// Days are "YYYY-MM-DD" in UTC; the last day counts as one
export function daysLeft(lastDay, today) {
  const days = Math.round((Date.parse(lastDay) - Date.parse(today)) / DAY_MS) + 1;
  if (!(days > 0)) return "";
  return days === 1 ? "Last day" : `${days} days left`;
}
