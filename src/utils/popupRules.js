import { WALL_FREE_PATHS } from "./adBlock.js";
import { isAdFree, polarProblem } from "./membership.js";

// When the pop-up may open, and what the browser remembers about it: localStorage { round, at, clicked },
// and under the same name in sessionStorage the round already seen in this browser session
export const STORE_KEY = "ss_popup";
const OLD_KEY = "ss_promo_new_year_2027"; // the pop-up before this one counts as round 1
const DAY_MS = 24 * 60 * 60 * 1000;
const SKIP_PATHS = [...WALL_FREE_PATHS, "/account"];

export function pageFits(pages, pathname) {
  if (SKIP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return false;
  if (pages === "home") return pathname === "/";
  if (pages === "models") return pathname.split("/").filter(Boolean).length === 3; // /category/sub-category/model
  return true;
}

// "free": not for members, who already have a plan
export const audienceFits = (audience, user) => audience === "all" || (!isAdFree(user) && !polarProblem(user));

export function mayOpen({ popup, stored, now, sessionSeen }) {
  if (!stored || stored.round !== popup.round) return true;
  if (stored.clicked) return false;
  if (popup.often === "visit") return !sessionSeen;
  if (popup.often === "days") return now - stored.at >= popup.days * DAY_MS;
  if (popup.often === "day") return new Date(stored.at).toDateString() !== new Date(now).toDateString(); // the visitor's own day
  return false; // once
}

const browser = () => ({ local: window.localStorage, session: window.sessionStorage });

const parse = (raw) => {
  try {
    const value = JSON.parse(raw);
    return typeof value?.round === "number" ? { ...value, at: Number(value.at) || 0 } : null;
  } catch {
    return null; // a broken value: as if never shown
  }
};

// What this browser remembers, or null when storage is blocked: then the pop-up stays closed
export function readSeen(round, storage = browser) {
  try {
    const { local, session } = storage();
    const stored =
      parse(local.getItem(STORE_KEY)) || (local.getItem(OLD_KEY) === "1" ? { round: 1, at: 0, clicked: false } : null);
    return { stored, sessionSeen: session.getItem(STORE_KEY) === String(round) };
  } catch {
    return null;
  }
}

// False when it cannot be written down (blocked or full storage)
export function remember({ round, at, clicked }, storage = browser) {
  try {
    const { local, session } = storage();
    local.setItem(STORE_KEY, JSON.stringify({ round, at, clicked }));
    session.setItem(STORE_KEY, String(round));
    return true;
  } catch {
    return false;
  }
}

// Asked at the moment of opening: writes down that it was shown, or answers false and it stays closed
export function openNow(popup, now = Date.now(), storage = browser) {
  const seen = readSeen(popup.round, storage);
  return Boolean(seen) && mayOpen({ popup, ...seen, now }) && remember({ round: popup.round, at: now, clicked: false }, storage);
}
