// Only same-site paths are allowed as a post-login return target (blocks //evil.com, /\evil.com, control chars)
export function safeReturnPath(url) {
  return typeof url === "string" && /^\/(?![/\\])[^\u0000-\u001f]*$/.test(url)
    ? url
    : "/";
}

// The /login or /signup address, keeping where to go afterwards and the Studio invite note (?team=1)
export function authPath(mode, next = "/", team = false) {
  const query = new URLSearchParams();
  if (team) query.set("team", "1");
  if (next !== "/") query.set("next", next);
  const path = mode === "signup" ? "/signup" : "/login";
  return query.size ? `${path}?${query}` : path;
}

// Where a visitor who signs in from the menu comes back to. The pages opened from an email link work only once.
const ONE_TIME = ["/verify-email", "/reset-password", "/forgot-password"];
export const returnHere = (pathname, search = "") => (ONE_TIME.includes(pathname) ? "/" : pathname + search);
