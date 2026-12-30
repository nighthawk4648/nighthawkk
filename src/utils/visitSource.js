// Where a visitor first came from, kept in this browser until they make an account
const KEY = "ss_from";
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
// Our own pages, and the pages people pass through to sign in or pay, say nothing about where they came from
const NOT_A_SOURCE = ["sketchshaper.com", "localhost", "accounts.google.com", "polar.sh"];

const clean = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 100);

function outsideHost(referrer) {
  try {
    const host = new URL(referrer).hostname;
    if (NOT_A_SOURCE.some((own) => host === own || host.endsWith(`.${own}`))) return "";
    return clean(host.replace(/^www\./, ""));
  } catch {
    return ""; // no referrer
  }
}

// The source of this arrival: utm_source, else the outside referrer, else "direct"
export const arrivalSource = (address, referrer) =>
  clean(new URL(address).searchParams.get("utm_source")) || outsideHost(referrer) || "direct";

// The note kept on the first visit, or null. Storage may be null or throw (private mode).
function note(storage, now) {
  try {
    const kept = JSON.parse(storage.getItem(KEY));
    return now - kept.at < KEEP_MS ? kept : null;
  } catch {
    return null;
  }
}

export const visitSource = (storage, now = Date.now()) => clean(note(storage, now)?.from) || undefined;

// The first page of that first visit; older notes have none
export function visitPage(storage, now = Date.now()) {
  const page = note(storage, now)?.page;
  return typeof page === "string" && page.startsWith("/") ? page.slice(0, 191) : undefined;
}

// A first source is not replaced until it is 30 days old
export function keepVisitSource(storage, { address, referrer, now = Date.now() }) {
  if (visitSource(storage, now)) return;
  try {
    const page = new URL(address).pathname.slice(0, 191);
    storage.setItem(KEY, JSON.stringify({ from: arrivalSource(address, referrer), page, at: now }));
  } catch {
    // storage unavailable: the source stays unknown
  }
}
