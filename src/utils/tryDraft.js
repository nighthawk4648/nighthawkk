// The panel's "Test on my website": it opens ?try=popup or ?try=slider and sends the unsaved draft by message
const PANEL = "https://admin.sketchshaper.com";
const DEV_PANEL = "http://localhost:5173";

// "popup", "slider" or null; only for a window the panel could have opened
export function tryKind(search, opener) {
  const kind = new URLSearchParams(search).get("try");
  return opener && (kind === "popup" || kind === "slider") ? kind : null;
}

// The draft in a message, or null unless the panel that opened this window sent it
export function draftFrom(event, { kind, opener, dev }) {
  const origins = dev ? [PANEL, DEV_PANEL] : [PANEL];
  if (!opener || event.source !== opener || !origins.includes(event.origin)) return null;
  if (event.data?.type !== "ss-try-draft" || event.data.kind !== kind) return null;
  return event.data.draft || null;
}

// New pictures arrive as the File itself: each one is swapped for the address `toUrl` gives it
export function fileUrls(value, toUrl) {
  if (value instanceof Blob) return toUrl(value);
  if (Array.isArray(value)) return value.map((item) => fileUrls(item, toUrl));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fileUrls(item, toUrl)]));
}
