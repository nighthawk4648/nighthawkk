import { tryKind } from "./tryDraft.js";

// Small counts for the admin dashboard. It never gets in the visitor's way: no answer is read, errors are dropped
export function sendEvent(body) {
  try {
    if (globalThis.navigator?.webdriver) return;
    if (tryKind(globalThis.location?.search, globalThis.opener)) return; // the panel's test window
    fetch(`${process.env.NEXT_PUBLIC_BACKEND_BASE_URL}/site-events`, {
      method: "POST",
      keepalive: true, // still sent when the visitor leaves the page at once
      credentials: "include",
      body: JSON.stringify(body), // goes as text/plain on purpose: JSON would need a permission request first, lost when the tab closes
    }).catch(() => {});
  } catch {
    // nothing to do: a lost count is fine
  }
}

// One per opening of the search box, so the same words are counted once
export function searchReporter(send = sendEvent) {
  const sent = new Set();
  return (value) => {
    const text = value.trim().replace(/\s+/g, " ").toLowerCase();
    if (text.length < 2 || sent.has(text)) return;
    sent.add(text);
    send({ type: "search", text });
  };
}
