import { ICON_SIZES, isBadge } from "./socialLook.js";

// The decisions behind SocialLinks.jsx, kept plain so they can be tested. The data is not trusted.

export const objectsIn = (list) => (Array.isArray(list) ? list.filter((x) => x && typeof x === "object") : []);

export const iconItems = (items) =>
  objectsIn(items).filter(({ type, url }) => (type === "network" || type === "icon") && url);

export const badgeItems = (items) =>
  objectsIn(items).filter(
    (item) =>
      isBadge(item) && (item.type === "badge" ? item.url && item.icon : item.closed || objectsIn(item.pieces).length > 0),
  );

export function iconLook(look) {
  const shape = look?.shape === "rounded" || look?.shape === "none" ? look.shape : "circle";
  const size = ICON_SIZES[look?.size] ?? ICON_SIZES.medium;
  return {
    shape,
    size,
    // 16px in the 36px circle; bigger where there is no background
    drawing: Math.round(size * (shape === "none" ? 0.55 : 0.45)),
    picture: Math.round(size * 0.55),
    brand: look?.colors === "brand",
  };
}

// A network's own colours, as inline styles so they also win over the green hover
export function brandStyle(color, shape) {
  if (shape !== "none") {
    return { color: "#fff", backgroundColor: color, borderColor: `color-mix(in srgb, #fff 18%, ${color})` };
  }
  // Black drawings would be lost on the dark page
  const drawing = color === "#000000" || color === "#181717" ? "#eef3e6" : color;
  return { color: drawing, backgroundColor: "transparent", borderColor: "transparent" };
}

export const isHttps = (url) => typeof url === "string" && url.startsWith("https://");
