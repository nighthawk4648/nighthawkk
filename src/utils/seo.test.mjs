import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCanonicalUrl,
  buildPageMetadata,
  cleanText,
  getOgImageUrl,
} from "./seo.js";
import { stripHtml } from "./sanitizeHtml.js";

test("stripHtml keeps a quoted '>' inside the tag", () => {
  assert.equal(stripHtml('<p class="[&>*]:mt-2">Sofa sizes</p>'), "Sofa sizes");
});

test("cleanText removes markup, decodes entities, and truncates at word boundaries", () => {
  assert.equal(cleanText(" <p>Hi &amp; &#x1F600; &#169;</p> there "), "Hi & 😀 © there");
  assert.equal(cleanText("<b>one two three</b>", 7), "one...");
  assert.equal(cleanText("  <p> </p> "), "");
  // pasted ChatGPT markup: a ">" inside a quoted class must not end the tag
  assert.equal(cleanText('<div class="[&amp;:has([data-x])&gt;*]:pointer-events-auto">Solid oak bed</div>'), "Solid oak bed");
  assert.equal(cleanText(null), "");
});

test("buildCanonicalUrl allows only a valid page number", () => {
  assert.equal(
    buildCanonicalUrl(
      "/models/",
      { page: "2", search: "chair", utm_source: "newsletter" },
      { preservePage: true },
    ),
    "https://www.sketchshaper.com/models?page=2",
  );
  assert.equal(
    buildCanonicalUrl("/models", { page: "1" }, { preservePage: true }),
    "https://www.sketchshaper.com/models",
  );
  assert.equal(
    buildCanonicalUrl("/models", { page: "2", sort: "lowpoly" }, { preservePage: false }),
    "https://www.sketchshaper.com/models",
  );
  assert.equal(
    buildCanonicalUrl("/models", { page: ["2", "3"] }, { preservePage: true }),
    "https://www.sketchshaper.com/models",
  );
  assert.equal(
    buildCanonicalUrl("/\\\\evil.example"),
    "https://www.sketchshaper.com/",
  );
});

test("getOgImageUrl falls back for missing or invalid values", () => {
  const fallback = "https://www.sketchshaper.com/assets/seo/social-card-v2.jpg";
  assert.equal(getOgImageUrl(""), fallback);
  assert.equal(getOgImageUrl("http://[invalid"), fallback);
});

test("getOgImageUrl returns the absolute original image URL", () => {
  assert.equal(
    getOgImageUrl("https://cdn.example.com/photo.jpg"),
    "https://cdn.example.com/photo.jpg",
  );
  assert.match(getOgImageUrl("cover-1.png"), /^https:\/\/.+\/cover-1\.png$/);
});

test("buildPageMetadata applies title branding, canonicals, and robots rules", () => {
  const metadata = buildPageMetadata({
    title: "Filtered catalog | SketchShaper",
    description: "Filtered results",
    pathname: "/models",
    noIndex: true,
  });

  assert.equal(metadata.title, "Filtered catalog");
  assert.equal(
    buildPageMetadata({ title: "Chair 3D Model | SKP File | Sketch Shaper" }).title,
    "Chair 3D Model | SKP File",
  );
  assert.equal(metadata.alternates.canonical, "https://www.sketchshaper.com/models");
  assert.deepEqual(
    { index: metadata.robots.index, follow: metadata.robots.follow },
    { index: false, follow: true },
  );
  assert.equal(
    metadata.openGraph.images[0].url,
    "https://www.sketchshaper.com/assets/seo/social-card-v2.jpg",
  );
});

test("buildPageMetadata retains article-specific social metadata", () => {
  const metadata = buildPageMetadata({
    title: "Article",
    description: "Summary",
    pathname: "/blog/article-42",
    type: "article",
    publishedTime: "2026-01-01",
    modifiedTime: "2026-02-01",
    authors: ["Example Author"],
  });

  assert.equal(metadata.openGraph.type, "article");
  assert.equal(metadata.openGraph.publishedTime, "2026-01-01");
  assert.equal(metadata.openGraph.modifiedTime, "2026-02-01");
  assert.deepEqual(metadata.openGraph.authors, ["Example Author"]);
  assert.equal(metadata.twitter.card, "summary_large_image");
});
