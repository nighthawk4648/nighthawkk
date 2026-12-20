import { categoryPath, subCategoryPath, blogPath } from "./paths.js";
import { cleanText } from "./seo.js";
import { yearlyPrice } from "./pricing.js";

const MAX_ARTICLES = 10;

// What a category holds, read from its name; any other kind of category counts as "assets"
export const unitFor = (categoryName = "") =>
  /texture/i.test(categoryName)
    ? "textures"
    : /plugin|extension/i.test(categoryName)
      ? "plugins"
      : /model/i.test(categoryName)
        ? "models"
        : "assets";

const number = (n) => n.toLocaleString("en-US");
const countText = (count, unit) => (count > 0 ? `${number(count)} ${unit}` : "");
const planPrice = (plan) => `$${plan.monthly}/month or $${yearlyPrice(plan.monthly)}/year`;

// "all free", or "228 free and 176 PRO"; empty when the free count is unknown
const freeText = ({ total, free }) =>
  !(total > 0) || free == null ? "" : free >= total ? "all free" : `${number(free)} free and ${number(total - free)} PRO`;

// "- [Name](url): note. note"; empty notes are left out
const link = (name, url, ...notes) => {
  const text = notes.filter(Boolean).join(". ");
  return `- [${cleanText(name, 150)}](${url})${text ? `: ${text}` : ""}`;
};

/**
 * Builds the llms.txt Markdown file that tells AI tools what the site offers.
 * categories: the categories/nav data with the Poly Haven textures counted in
 * catalog: { [categoryId]: { total, free, popular: [{ name, href, access_type }] } }, missing parts are left out
 * descriptions: { [subCategoryId]: text }, subCounts: false when the sub-category counts are incomplete
 * plans: PLANS, blogs: blog posts, site: origin without trailing slash
 */
export function buildLlmsTxt({
  categories = [],
  catalog = {},
  descriptions = {},
  subCounts = true,
  plans = [],
  blogs = [],
  extensionVersion = "",
  site,
}) {
  const groups = categories
    .filter((cat) => cat?.name && unitFor(cat.name) !== "plugins") // the file is about models and textures
    .map((cat) => ({ cat, unit: unitFor(cat.name), popular: [], ...catalog[cat.id] }))
    .sort((a, b) => (b.unit === "models") - (a.unit === "models")); // models are the main offer
  const known = groups.length > 0 && groups.every((g) => g.total > 0 && g.free != null);
  const sum = (key) => groups.reduce((n, g) => n + g[key], 0);
  const pro = plans.find((plan) => plan.id === "pro");

  const lines = [
    "# Sketch shaper",
    "",
    `> Sketch shaper is an online library of ${known ? `${number(sum("total"))} ` : ""}SketchUp 3D models and textures. ` +
      `${known ? `${number(sum("free"))} of them are free` : "Many of them are free"}, and a free SketchUp extension places models and textures straight into an open SketchUp file.`,
    "",
    "Made for architects, interior designers and 3D artists.",
    "",
    "## Quick facts",
    "",
  ];

  for (const g of groups) {
    if (g.total > 0) lines.push(`- ${[countText(g.total, g.unit), freeText(g)].filter(Boolean).join(", ")}`);
  }
  lines.push(
    "- Models are SketchUp files (.skp)",
    `- The extension is free${extensionVersion ? ` (version ${extensionVersion})` : ""} and works in SketchUp 2022 to 2026 on Windows and macOS`,
  );
  if (pro) lines.push(`- PRO models come with the ${pro.name} plan: ${planPrice(pro)}`);
  lines.push(
    "- The first free download needs no account. After that, a free account is enough for free items",
    "",
    "## Good for",
    "",
    "- Furnishing interior scenes with beds, sofas, chairs, tables, storage, lights, electronics and decoration",
    "- Finding free wood, brick, concrete, tile, stone, marble, fabric and metal textures",
    `- Adding models and textures without leaving SketchUp, with the [extension](${site}/extension)`,
    "- Finding similar models and textures from a photo, with the image search in the site's search box (needs a free account)",
    "",
  );

  const withPopular = groups.filter((g) => g.popular.length);
  if (withPopular.length) lines.push("## Most downloaded", "");
  for (const g of withPopular) {
    for (const item of g.popular.slice(0, g.unit === "models" ? 10 : 3)) {
      const access = item.access_type === "free" ? "free" : "PRO";
      lines.push(link(item.name, `${site}${item.href}`, `${access} ${g.unit.replace(/s$/, "")}`));
    }
  }
  if (withPopular.length) lines.push("");

  lines.push("## Library", "");
  for (const { cat, unit, total } of groups) {
    lines.push(link(cat.name, `${site}${categoryPath(cat)}`, countText(total, unit)));
    for (const sub of cat.sub_categories || []) {
      if (!sub?.name) continue;
      const count = subCounts ? countText(sub._count?.assets || 0, unit) : "";
      lines.push(`  ${link(sub.name, `${site}${subCategoryPath(cat, sub)}`, count, cleanText(descriptions[sub.id], 160))}`);
    }
  }

  if (plans.length) lines.push("", "## Paid plans", "");
  for (const plan of plans) {
    lines.push(`- ${plan.name}: ${planPrice(plan)}${plan.features?.length ? ` (${plan.features.join("; ")})` : ""}`);
  }

  lines.push(
    "",
    "## Common questions",
    "",
    "**How do I install the extension?** Download the .rbz file and do not unzip it. In SketchUp, open Extensions > Extension Manager, click Install Extension and choose the file.",
    "",
    "**Which render engines do the models and textures work with?** V-Ray, Enscape, Lumion, Twinmotion, D5 Render and Thea Render, and SketchUp's own display.",
    "",
    "**Where do the textures come from?** Some are Sketch shaper's own. The others come from Poly Haven under the CC0 license, and each of those pages names its author. Sketch shaper is not affiliated with Poly Haven.",
    "",
  );

  const posts = blogs.filter((b) => b?.title).slice(0, MAX_ARTICLES);
  if (posts.length) lines.push("## Guides", "");
  for (const blog of posts) {
    lines.push(link(blog.title, `${site}${blogPath(blog)}`, cleanText(blog.short_description, 200)));
  }
  if (posts.length) lines.push("");

  lines.push(
    "## More pages",
    "",
    `- [Extension](${site}/extension): download, install steps and common questions`,
    `- [Pricing](${site}/pricing): what each plan includes`,
    `- [License](${site}/license)`,
    `- [About](${site}/about-us): the team behind Sketch shaper`,
    `- [Contact](${site}/contact)`,
    `- [Blog](${site}/blog): all guides`,
  );

  return `${lines.join("\n")}\n`;
}
