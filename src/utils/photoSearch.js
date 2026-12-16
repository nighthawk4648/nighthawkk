// Pure helpers for searching by photo (used by PhotoSearch.jsx)
const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
export const SIGN_IN_TO_SEARCH = "Sign in to search by image.";
export const needsSignIn = (status) => status === 401;

// A drag shorter than this on either side is a click, not a box
const MIN_BOX = 24;

export function isAcceptedPhoto(file) {
  if (!file.type.startsWith("image/")) return { ok: false, reason: "type" };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, reason: "size" };
  return { ok: true };
}

// Scale so the longer side is at most `max`; never enlarge
export function fitSize(width, height, max = 768) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Points and bounds are in displayed pixels; bounds is { width, height }. Returns { x, y, w, h } or null
export function selectionBox(start, end, bounds) {
  const clamp = (v, max) => Math.min(Math.max(v, 0), max);
  const x1 = clamp(Math.min(start.x, end.x), bounds.width);
  const x2 = clamp(Math.max(start.x, end.x), bounds.width);
  const y1 = clamp(Math.min(start.y, end.y), bounds.height);
  const y2 = clamp(Math.max(start.y, end.y), bounds.height);
  if (x2 - x1 < MIN_BOX || y2 - y1 < MIN_BOX) return null;
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
}

// Box in displayed pixels to the photo's natural pixels
export function toImageRect(box, displayed, natural) {
  const sx = natural.width / displayed.width;
  const sy = natural.height / displayed.height;
  const x = Math.min(Math.round(box.x * sx), natural.width - 1);
  const y = Math.min(Math.round(box.y * sy), natural.height - 1);
  return {
    x,
    y,
    w: Math.max(1, Math.min(Math.round(box.w * sx), natural.width - x)),
    h: Math.max(1, Math.min(Math.round(box.h * sy), natural.height - y)),
  };
}

export function groupMatches(items) {
  return {
    close: items.filter((item) => item.match === "close"),
    related: items.filter((item) => item.match === "related"),
  };
}
