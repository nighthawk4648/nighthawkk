// The "Source" line under an article: { href, host }, or null when there is no usable web address
export function sourceLink(url) {
  try {
    const { protocol, hostname, href } = new URL(url);
    return /^https?:$/.test(protocol) ? { href, host: hostname.replace(/^www\./, "") } : null;
  } catch {
    return null;
  }
}
