import { runColor } from "./popupColors.js";

// The contract's link rule: an own page, or an https:// address with a dot in its host
export function isLink(value) {
  if (typeof value !== "string" || value.length > 500) return false;
  if (/^\/(?![/\\])[^\s\\]*$/.test(value)) return true;
  if (!value.startsWith("https://")) return false;
  try {
    return new URL(value).hostname.includes(".");
  } catch {
    return false;
  }
}

// Rich text from the server as safe pieces, paragraph by paragraph. `bg` is what the words will stand on
// (the dark page by default); it picks the shade of gold and green. A link that fails the rule stays plain text.
export function richParagraphs(value, bg = "#070b14") {
  if (!Array.isArray(value)) return [];
  return value.filter(Array.isArray).map((runs) =>
    runs
      .filter((run) => typeof run?.t === "string" && run.t)
      .map(({ t, b, i, s, c, a }) => ({
        t,
        b: b === true,
        i: i === true,
        s: s === true,
        color: runColor(c, bg),
        href: isLink(a) ? a : undefined,
      })),
  );
}

// The words alone: "" when there is nothing to show
export const plainText = (value) =>
  richParagraphs(value)
    .map((runs) => runs.map((run) => run.t).join(""))
    .join(" ")
    .trim();
