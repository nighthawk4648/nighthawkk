import { HTML_TAG } from "./seo.js";

const allowedTags = new Set([
  "p", "br", "hr", "strong", "b", "em", "i", "u", "s", "sub", "sup", "mark", "a", "ul", "ol", "li",
  "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "code", "pre",
  "img", "span", "div", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
  "details", "summary", "section"
]);

const allowedAttributes = new Set(["href", "target", "rel", "src", "alt", "title", "class", "id", "style", "width", "height"]);

const sanitizeAttributes = (attributeString, tagName = "") => {
  if (!attributeString) return "";

  const allowed = [];
  const attributePattern = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let match;

  while ((match = attributePattern.exec(attributeString)) !== null) {
    const [, rawName, doubleQuoted, singleQuoted, unquoted] = match;
    const name = rawName.toLowerCase();
    const value = doubleQuoted ?? singleQuoted ?? unquoted ?? "";

    if (!allowedAttributes.has(name)) continue;

    if ((name === "href" || name === "src") && value.trim()) {
      const normalized = value.trim();
      const isSafeUrl = /^(https?:|mailto:|tel:|\/|#)/i.test(normalized);
      if (!isSafeUrl) continue;
    }

    if (name === "class") {
      const filteredClasses = value
        .split(/\s+/)
        .filter((c) => Boolean(c) && !/^mso/i.test(c));

      if (filteredClasses.length === 0) continue;
      allowed.push(`class="${filteredClasses.join(" ").replace(/"/g, "&quot;")}"`);
      continue;
    }

    if (name === "style") {
      // Disallow dangerous expressions or javascript inside CSS styles
      if (/javascript:|expression\(|behavior:|url\(/i.test(value)) continue;

      const declarations = value.split(";");
      const cleanDeclarations = [];

      for (const decl of declarations) {
        const trimmed = decl.trim();
        if (!trimmed) continue;
        const colonIdx = trimmed.indexOf(":");
        if (colonIdx === -1) continue;

        const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();

        // Strip text-indent
        if (prop === "text-indent") continue;

        // Strip margin and margin-* (all variants), EXCEPT allow margin on <img> tags (e.g. margin: 0 auto)
        if (prop === "margin" || prop.startsWith("margin-")) {
          if (tagName === "img") {
            cleanDeclarations.push(trimmed);
          }
          continue;
        }

        // Strip any mso-* property
        if (prop.startsWith("mso-")) continue;

        cleanDeclarations.push(trimmed);
      }

      if (cleanDeclarations.length === 0) continue;
      allowed.push(`style="${cleanDeclarations.join("; ").replace(/"/g, "&quot;")}"`);
      continue;
    }

    allowed.push(`${name}="${value.replace(/"/g, "&quot;")}"`);
  }

  return allowed.length ? ` ${allowed.join(" ")}` : "";
};

export function sanitizeHtml(html) {
  if (!html) return "";

  // Entities stay encoded: decoding &lt;b&gt; first would turn escaped sample code into live tags
  const withoutUnsafeTags = String(html)
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<(iframe|object|embed|link|meta)[^>]*>/gi, "");

  // A ">" inside a quoted attribute does not end the tag. A "<" that starts no tag becomes text,
  // or removing the tag after it could build a new, unchecked one
  const tags = /(<\/?)([a-zA-Z0-9]+)((?:"[^"]*"|'[^']*'|[^'"<>])*|[^<>]*)>|<(?![!?])/g;
  return withoutUnsafeTags.replace(tags, (fullMatch, opener, tagName, attributeString) => {
    if (!opener) return "&lt;";
    const normalizedTag = tagName.toLowerCase();

    if (!allowedTags.has(normalizedTag)) {
      return "";
    }

    const sanitizedAttributes = sanitizeAttributes(attributeString, normalizedTag);

    return opener === "</" ? `</${normalizedTag}>` : `<${normalizedTag}${sanitizedAttributes}>`;
  });
}

export function stripHtml(html, maxLength = 160) {
  if (!html) return "";

  const text = String(html)
    .replace(HTML_TAG, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

export function estimateReadingTime(content, wordsPerMinute = 200) {
  if (!content) return "3 min read";
  const text = stripHtml(content, 100000);
  const words = text ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${Math.max(1, minutes)} min read`;
}
