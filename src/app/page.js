import HeroSection from "@/components/Home/HeroSection";
import Features from "@/components/Home/Features";
import ExtensionBanner from "@/components/Home/ExtensionBanner";
import SiteNumbers from "@/components/Home/SiteNumbers";
import NewAssets from "@/components/Home/NewAssets";
import ArticlesSection from "@/components/Home/ArticlesSection";
import SupportDesk from "@/components/Home/SupportDesk";
import SupportedBy from "@/components/Shared/SupportedBy/SupportedBy";
import getData, { getOptional } from "@/utils/getData";
import { buildPageMetadata } from "@/utils/seo";
import { siteInfo } from "@/utils/siteInfo";

export async function generateMetadata() {
  const { googleText, shareImage } = siteInfo((await getData("general/site"))?.data);
  return buildPageMetadata({
    title: "Sketch shaper: Free SketchUp 3D Models, Textures & Plugins",
    description: googleText,
    image: shareImage,
    pathname: "/",
  });
}

export default async function Home() {
  const carouselsPromise = getData("sliders/home");
  const categoriesPromise = getData("categories/nav");
  const latestAssetsPromise = getData("assets/pages?page=1&limit=18&order=desc");
  const extensionPromise = getOptional("extension-downloads/MyExtension");
  const statsPromise = getOptional("site-stats");
  const blogsPromise = getData("blogs");
  const supportedByPromise = getData("supportedby/site");
  const sitePromise = getData("general/site");

  const [
    carousels,
    categories,
    latestAssets,
    extension,
    stats,
    blogs,
    supportedby,
    site,
  ] = await Promise.all([
    carouselsPromise,
    categoriesPromise,
    latestAssetsPromise,
    extensionPromise,
    statsPromise,
    blogsPromise,
    supportedByPromise,
    sitePromise,
  ]);

  // Calculate live total models from database or fallback to 4,280
  const totalAssets =
    categories?.data?.reduce(
      (acc, cat) =>
        acc +
        (cat.sub_categories?.reduce(
          (subAcc, sub) => subAcc + (sub._count?.assets || 0),
          0,
        ) || 0),
      0,
    ) || 0;
  const totalModels = totalAssets || 4280;

  // NewAssets is a client component: send only the fields its cards read
  const latestCards = (latestAssets?.data?.result || []).map(
    ({ id, name, slug, cover, cover_alt, access_type, sub_category: sub }) => ({
      id,
      name,
      slug,
      cover,
      cover_alt,
      access_type,
      sub_category: sub && {
        name: sub.name,
        slug: sub.slug,
        category: sub.category && { name: sub.category.name, slug: sub.category.slug },
      },
    }),
  );

  return (
    <main className="w-full overflow-x-hidden selection:bg-action selection:text-canvas">
      {/* 1. Hero Section (CAD Viewport Golden Split 1fr : 1.618fr) */}
      <HeroSection
        settings={carousels?.data?.settings}
        slides={carousels?.data?.slides}
        totalModels={totalModels}
      />

      {/* 2. Features Category Section (Fluid 0.5-inch 3-Pillar Row) */}
      <Features categories={categories?.data || []} />

      {/* 4. SketchUp Extension Promo Banner (Mirrored Golden Split 1.618fr : 1fr) */}
      <ExtensionBanner />

      {/* Site numbers, just under the banner */}
      <SiteNumbers extension={extension} stats={stats} />

      {/* 5. New Assets Feed (Band #0E1611, Segmented Tabs, Responsive CAD Grid) */}
      <NewAssets
        assets={latestCards}
        totalAssetsCount={totalAssets}
      />

      {/* 6. Articles / Editorial Section (Golden Split 1.618fr : 1fr) */}
      <ArticlesSection blogs={blogs?.data || []} />

      {/* 8. Support & Custom 3D Modeling Desk */}
      <SupportDesk whatsappUrl={siteInfo(site?.data).whatsappUrl} />

      {/* 9. Supported By Partners */}
      <SupportedBy section={supportedby?.data} />
    </main>
  );
}
