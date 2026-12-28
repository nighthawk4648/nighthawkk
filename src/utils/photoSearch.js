// Pure helpers for searching by photo (used by components/PhotoSearch and the search entry points)
const MAX_PHOTO_BYTES = 25 * 1024 * 1024;
export const SIGN_IN_TO_SEARCH = "Sign in to search by image.";
export const needsSignIn = (status) => status === 401;
export const REFUSED = {
  type: "This file type isn't supported. Choose a JPEG, PNG or WebP photo.",
  size: "This photo is too large. Choose one under 25 MB.",
};
export const hasFiles = (e) => e.dataTransfer.types.includes("Files");
export const pastedImage = (e) => Array.from(e.clipboardData?.files || []).find((f) => f.type.startsWith("image/"));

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

// Boxes are fractions of the photo, { x, y, w, h } from 0 to 1; null means the whole photo
export const WHOLE = { x: 0, y: 0, w: 1, h: 1 };
const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

// The box after a pointer drag. mode: "move", "new" or a side or corner ("n", "se"...); from and to are pointer points
export function dragBox(mode, start, from, to, min) {
  const fx = clamp(from.x, 0, 1);
  const fy = clamp(from.y, 0, 1);
  const tx = clamp(to.x, 0, 1);
  const ty = clamp(to.y, 0, 1);
  const dx = tx - fx;
  const dy = ty - fy;
  if (mode === "move") return { ...start, x: clamp(start.x + dx, 0, 1 - start.w), y: clamp(start.y + dy, 0, 1 - start.h) };
  if (mode === "new") return { x: Math.min(fx, tx), y: Math.min(fy, ty), w: Math.abs(dx), h: Math.abs(dy) };
  let left = start.x;
  let top = start.y;
  let right = start.x + start.w;
  let bottom = start.y + start.h;
  // The outer max and min keep a box that is already under `min` inside the photo
  if (mode.includes("w")) left = clamp(left + dx, 0, Math.max(0, right - min.w));
  if (mode.includes("e")) right = clamp(right + dx, Math.min(1, left + min.w), 1);
  if (mode.includes("n")) top = clamp(top + dy, 0, Math.max(0, bottom - min.h));
  if (mode.includes("s")) bottom = clamp(bottom + dy, Math.min(1, top + min.h), 1);
  return { x: left, y: top, w: right - left, h: bottom - top };
}

// A tiny box grows around its centre to the smallest useful size; one covering nearly all is the whole photo
export function finishBox(box, min) {
  const w = Math.max(box.w, Math.min(1, min.w));
  const h = Math.max(box.h, Math.min(1, min.h));
  if (w > 0.97 && h > 0.97) return null;
  return { x: clamp(box.x - (w - box.w) / 2, 0, 1 - w), y: clamp(box.y - (h - box.h) / 2, 0, 1 - h), w, h };
}

// The box in the photo's natural pixels
export function areaRect(area, width, height) {
  const box = area || WHOLE;
  const x = clamp(Math.round(box.x * width), 0, width - 1);
  const y = clamp(Math.round(box.y * height), 0, height - 1);
  return { x, y, w: clamp(Math.round(box.w * width), 1, width - x), h: clamp(Math.round(box.h * height), 1, height - y) };
}

export function groupMatches(items) {
  return {
    close: items.filter((item) => item.match === "close"),
    related: items.filter((item) => item.match === "related"),
  };
}
