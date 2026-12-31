// How badges and own icons are drawn. The same file is in the panel and the website (src/utils/socialLook.js),
// so the panel's preview is what visitors get.
export const ICON_SIZES = { small: 32, medium: 36, large: 44 }; // pixels
export const BADGE_HEIGHTS = { small: 32, medium: 40, large: 56 };

export const isBadge = ({ type }) => type === "badge" || type === "code";

// Pasted SVG code as a picture address. Only ever used as a picture or a mask: there the browser runs no script
// and loads nothing from it.
// toWellFormed: half an emoji would make encodeURIComponent throw
export const svgSrc = (svg) =>
  `data:image/svg+xml,${encodeURIComponent(svg.toWellFormed()).replace(/[()']/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`;

// True for a drawing without colours of its own: it takes the colour of the other icons
export const isOneColour = (svg) =>
  /currentcolor/i.test(svg) ||
  !/<(style|image)\b|\b(fill|stroke|stop-color)\s*[=:]\s*["']?\s*(?!none\b|inherit\b|transparent\b|url\b)[#a-z]/i.test(svg.replace(/\s+/g, " "));

// Code that needs its script runs in this box, away from the page around it and its cookies. Give the iframe
// src={boxSrc()} and referrerPolicy="no-referrer", never srcDoc: a srcdoc frame can read the page's whole address,
// and on the password page that holds the reset code.
export const BOX_SANDBOX = "allow-scripts allow-popups allow-popups-to-escape-sandbox";
export const boxSrc = (code, back) =>
  `data:text/html;charset=utf-8,${encodeURIComponent(
    `<!DOCTYPE html><base href="https://www.sketchshaper.com/" target="_blank"><body style="margin:0;overflow:hidden;font:14px system-ui,sans-serif;color:${back === "light" ? "#15201a" : "#eef3e6"}">${code}`.toWellFormed(),
  )}`;

// Neighbouring pieces with the same link belong in one link: [{ a, pieces }]
export function linkGroups(pieces) {
  const groups = [];
  for (const piece of pieces) {
    const last = groups.at(-1);
    if (last && last.a === piece.a) last.pieces.push(piece);
    else groups.push({ a: piece.a, pieces: [piece] });
  }
  return groups;
}
