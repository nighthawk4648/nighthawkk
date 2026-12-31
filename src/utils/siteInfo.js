// What the panel's "Application settings" holds (GET general/site). No answer (an older server) or an empty
// field gives what the website showed before.
export function siteInfo(data) {
  const digits = data?.whatsapp;
  return {
    bar: data?.bar || null,
    // The number is only ever inside this address, never text on a page
    whatsappUrl: /^\d{8,15}$/.test(digits) ? `https://wa.me/${digits}` : "",
    email: data?.email || "support@sketchshaper.com",
    shareImage: data?.share_image || "",
    footerText:
      data?.footer_text ||
      "A curated cloud library of 1000+ textures and SketchUp-ready 3D models crafted by architectural visualization experts.",
    googleText:
      data?.google_text ||
      "Discover free and pro SketchUp 3D models, high-quality textures, and helpful plugins for your next creative project.",
  };
}

// "full", "member" (only pro_text) or null for no bar. Days are "YYYY-MM-DD", the last one included
export function barFor(bar, { member, today }) {
  if (!bar || (bar.last_day && bar.last_day < today)) return null;
  if (bar.who !== "free" || !member) return "full";
  return bar.pro_text ? "member" : null;
}

const BAR_KEY = "ss_bar"; // the round this visitor closed
const browser = () => window.localStorage; // asked inside try: blocked storage can throw on the first touch

// Runs in the page head before anything is drawn. globals.css then hides a bar this visitor closed (data-bar), and one
// whose last day is over in a page saved before that (data-bar-over)
export function barScript(bar) {
  const closed =
    bar?.can_close && Number.isInteger(bar.round)
      ? `try{if(localStorage.getItem("${BAR_KEY}")==="${bar.round}")document.documentElement.dataset.bar="closed"}catch(e){}`
      : "";
  const over = /^\d{4}-\d{2}-\d{2}$/.test(bar?.last_day)
    ? `if(new Date().toISOString().slice(0,10)>"${bar.last_day}")document.documentElement.dataset.barOver="";`
    : "";
  return over + closed;
}

export function closeBar(round, storage = browser, root = document.documentElement) {
  try {
    storage().setItem(BAR_KEY, String(round));
  } catch {
    /* blocked storage: closed for this visit only */
  }
  root.dataset.bar = "closed";
}

// The head script knows the round of the first load only: a newer round must show again
export function showNewRound(round, storage = browser, root = document.documentElement) {
  try {
    if (storage().getItem(BAR_KEY) !== String(round)) delete root.dataset.bar;
  } catch {
    /* blocked storage: stays as it is */
  }
}
