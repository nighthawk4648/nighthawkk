// Our own visitor count: which pages were shown, how long each was really visible, and a few things done on it
const KEY = "ss_visitor";
const ID = /^[A-Za-z0-9_-]{22}$/;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-";

// Not crypto.randomUUID: plain http does not have it
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(22)), (byte) => ALPHABET[byte & 63]).join("");

// Without storage (null or throwing) the visitor is new on every page load
function visitorId(storage) {
  try {
    const kept = storage.getItem(KEY);
    if (ID.test(kept)) return kept;
    const id = newId();
    storage.setItem(KEY, id);
    return id;
  } catch {
    return newId();
  }
}

const browserClock = {
  now: () => performance.now(),
  setInterval: (run, ms) => setInterval(run, ms),
  clearInterval: (id) => clearInterval(id),
};

export function createVisits({ storage, clock = browserClock, isVisible, send, source }) {
  const visitor = visitorId(storage);
  let view = null; // the page on screen
  let timer;

  // `stay` is the total seen on this page so far, sent only when it has grown
  const report = () => {
    if (!view || view.since === null) return;
    const now = clock.now();
    view.ms += now - view.since;
    view.since = now;
    const seconds = Math.min(3600, Math.floor(view.ms / 1000));
    if (seconds <= view.sent) return;
    view.sent = seconds;
    send({ type: "stay", view: view.id, seconds });
  };

  const pause = () => {
    report();
    if (view) view.since = null;
    clock.clearInterval(timer);
  };

  const resume = () => {
    if (!view || view.since !== null || !isVisible()) return;
    view.since = clock.now();
    timer = clock.setInterval(report, 60000);
  };

  const show = (path, from) => {
    pause();
    view = { id: newId(), path, ms: 0, sent: 0, since: null, read: false };
    send({ type: "view", visitor, view: view.id, path, source: from });
    resume();
  };

  return {
    // The same path again (React's development double run) is not a new page; only the first one names the source
    open(path) {
      if (path !== view?.path) show(path, view ? undefined : source);
    },
    // Back from the back/forward cache: the same page, seen again
    restored() {
      if (view) show(view.path);
    },
    visibility() {
      if (isVisible()) resume();
      else pause();
    },
    pause,
    action(name) {
      if (!view || (name === "read_end" && view.read)) return;
      if (name === "read_end") view.read = true;
      send({ type: "action", view: view.id, name });
    },
  };
}

let active; // the site's one count, so any component can report an action

export function startVisits(options) {
  active ??= createVisits(options);
  return active;
}

export function sendAction(name) {
  active?.action(name);
}

// For an IntersectionObserver on the end of the content. It counts only after that end was below the screen,
// so a page shorter than the screen does not.
export function endWatcher(reached) {
  let below = false;
  return (entries) => {
    for (const { isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting) below = boundingClientRect.top > 0;
      else if (below) reached();
    }
  };
}

// A link to a web page on a host that is not ours (subdomains of ours count as ours)
export function isOutsideLink(href, ownHosts) {
  try {
    const { protocol, hostname } = new URL(href);
    return /^https?:$/.test(protocol) && !ownHosts.some((own) => hostname === own || hostname.endsWith(`.${own}`));
  } catch {
    return false;
  }
}
