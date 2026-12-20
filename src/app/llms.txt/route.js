import { getOptional } from "@/utils/getData";
import { buildLlmsTxt } from "@/utils/llms";
import { PLANS } from "@/utils/pricing";
import { EXTENSION_VERSION } from "@/utils/constants";
import { loadCatalogPage } from "@/utils/catalogSearch";
import { loadTextures, withTextureCounts } from "@/utils/polyhaven";

export const revalidate = 86400;

const catalogOf = async (id) => {
  const load = (access) => loadCatalogPage({ access, sort: "popular" }, { category: id }).catch(() => null);
  const [all, free] = await Promise.all([load("all"), load("free")]);
  return [id, { total: all?.total, free: free?.total, popular: all?.result || [] }];
};

export async function GET() {
  // Whatever is missing is left out: the file is still worth serving
  const [nav, subs, blogs, textures] = await Promise.all([
    getOptional("categories/nav"),
    getOptional("sub-categories"),
    getOptional("blogs/pages?page=1&limit=10&order=desc"),
    loadTextures(),
  ]);
  const categories = nav?.data || [];
  const catalog = Object.fromEntries(await Promise.all(categories.map((cat) => catalogOf(cat.id))));

  const body = buildLlmsTxt({
    categories: withTextureCounts(categories, textures),
    catalog,
    descriptions: Object.fromEntries((subs?.data || []).map((s) => [s.id, s.meta_description || s.short_description])),
    subCounts: Boolean(textures), // without the Poly Haven list the texture counts are far too low
    plans: PLANS,
    blogs: blogs?.data?.result || [],
    extensionVersion: EXTENSION_VERSION,
    site: "https://www.sketchshaper.com",
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
