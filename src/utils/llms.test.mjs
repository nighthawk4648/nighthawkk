import test from "node:test";
import assert from "node:assert/strict";
import { buildLlmsTxt, unitFor } from "./llms.js";
import { PLANS } from "./pricing.js";

const site = "https://www.sketchshaper.com";

const categories = [
  {
    id: 1,
    name: "Furniture",
    slug: "furniture",
    sub_categories: [
      { id: 5, name: "Chairs", slug: "chairs", _count: { assets: 30 } },
      { id: 6, name: "Tables", slug: "tables", _count: { assets: 12 } },
    ],
  },
  { id: 2, name: "Plants", slug: "plants", sub_categories: [{ id: 7, name: "Trees", slug: "trees" }] },
];

const catalog = {
  1: { total: 42, free: 30, popular: [{ name: "Oak chair", href: "/furniture/chairs/oak-chair-9", access_type: "paid" }] },
  2: { total: 8, free: 8, popular: [] },
};

test("the summary and quick facts use the real totals", () => {
  const out = buildLlmsTxt({ categories, catalog, plans: PLANS, site });

  assert.ok(out.startsWith("# Sketch shaper\n\n> Sketch shaper is an online library of 50 SketchUp 3D models"));
  assert.ok(out.includes("38 of them are free"));
  assert.ok(out.includes("- 42 assets, 30 free and 12 PRO\n"));
  assert.ok(out.includes("- 8 assets, all free\n"));
  assert.ok(out.includes("PRO models come with the Sketch shaper PRO plan: $5/month or $50/year"));
});

test("the library lists links, counts and descriptions; popular items say free or PRO", () => {
  const out = buildLlmsTxt({ categories, catalog, descriptions: { 5: "<p>Office &amp; dining chairs</p>" }, site });

  assert.ok(out.includes(`- [Furniture](${site}/furniture-1): 42 assets\n`));
  assert.ok(out.includes(`  - [Chairs](${site}/furniture-1/chairs-5): 30 assets. Office & dining chairs\n`));
  assert.ok(out.includes(`  - [Trees](${site}/plants-2/trees-7)\n`), "no count and no text: just the link");
  assert.ok(out.includes(`- [Oak chair](${site}/furniture/chairs/oak-chair-9): PRO asset\n`));
});

test("numbers that are missing or incomplete are left out, never guessed", () => {
  const out = buildLlmsTxt({ categories, catalog: { 1: catalog[1] }, subCounts: false, site });

  assert.ok(out.includes("an online library of SketchUp 3D models"));
  assert.ok(out.includes("Many of them are free"));
  assert.ok(out.includes(`  - [Chairs](${site}/furniture-1/chairs-5)\n`));
  assert.ok(!/undefined|null|NaN/.test(out));
});

test("counts are named after what the category holds: textures, plugins, models, otherwise assets", () => {
  assert.equal(unitFor("Textures"), "textures");
  assert.equal(unitFor("Sketchup plugins"), "plugins");
  assert.equal(unitFor("SketchUp Extensions"), "plugins");
  assert.equal(unitFor("Sketchup 3D models"), "models");
  assert.equal(unitFor("HDRI"), "assets");
  assert.equal(unitFor(undefined), "assets");
});

test("buildLlmsTxt lists key pages and plan prices", () => {
  const out = buildLlmsTxt({ plans: PLANS, site });

  for (const path of ["/extension", "/pricing", "/license", "/about-us", "/contact", "/blog"]) {
    assert.ok(out.includes(`(${site}${path})`), path);
  }
  assert.ok(out.includes("Sketch shaper PRO: $5/month or $50/year"));
  assert.ok(out.includes("Early Access: $3/month or $30/year"));
});

test("buildLlmsTxt lists at most 10 articles", () => {
  const blogs = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, title: `Post ${i + 1}`, short_description: "<p>About it</p>", slug: `post-${i + 1}` }));
  const out = buildLlmsTxt({ blogs, site });

  assert.ok(out.includes(`- [Post 1](${site}/blog/post-1-1): About it`));
  assert.ok(out.includes(`- [Post 10](${site}/blog/post-10-10)`));
  assert.ok(!out.includes("Post 11"));
});

test("buildLlmsTxt works with empty inputs", () => {
  const out = buildLlmsTxt({ site });

  assert.ok(out.includes("## Quick facts") && out.includes("## More pages"));
  assert.ok(!out.includes("## Most downloaded") && !out.includes("## Guides"), "no empty sections");
  assert.ok(!/undefined|null|NaN/.test(out));
  assert.ok(out.endsWith("\n"));
});

test("models come first and plugins are left out of the text and the totals", () => {
  const out = buildLlmsTxt({
    site,
    categories: [
      { id: 5, name: "Sketchup plugins", slug: "sketchup-plugins" },
      { id: 4, name: "Textures", slug: "textures" },
      { id: 3, name: "Sketchup 3D models", slug: "sketchup-3d-models" },
    ],
    catalog: { 5: { total: 9, free: 9 }, 4: { total: 70, free: 70 }, 3: { total: 400, free: 200 } },
  });

  assert.ok(out.includes("library of 470 SketchUp 3D models and textures. 270 of them are free"));
  assert.ok(out.indexOf("- 400 models") < out.indexOf("- 70 textures"));
  assert.ok(!/plugin/i.test(out));
});
