export const revalidate = 300;

import CatalogLayout from "@/components/Catalog/CatalogLayout";
import { redirect } from "next/navigation";
import getData from "@/utils/getData";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { loadTextures, withTextureCounts } from "@/utils/polyhaven";
import { loadCatalogPage } from "@/utils/catalogSearch";
import {
  JsonLd,
  generateBreadcrumbSchema,
  generateCollectionSchema,
} from "@/utils/schema";
import {
  parsePageParam,
  resolveActiveFilters,
  hasActiveFilters,
  catalogHref,
  buildCatalogMetadata,
} from "@/utils/catalogPagination";

const TITLE = "All SketchUp Models, Textures & Plugins";
const DESCRIPTION =
  "Browse every free and PRO SketchUp model, texture and plugin on Sketch shaper, most downloaded first.";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const activeFilters = resolveActiveFilters(sp, "popular");

  return buildCatalogMetadata({
    pathname: "/all-assets",
    baseTitle: TITLE,
    baseDesc: DESCRIPTION,
    page: parsePageParam(sp?.page),
    hasFilters: hasActiveFilters(activeFilters, "popular"),
  });
}

const Page = async ({ searchParams }) => {
  const sp = await searchParams;
  const navData = await getData("categories/nav");

  const activeFilters = resolveActiveFilters(sp, "popular");
  const requestedPage = parsePageParam(sp?.page);

  const catalog = await loadCatalogPage(activeFilters, { page: requestedPage });
  const totalCount = catalog.total;
  const totalPages = catalog.totalPages;

  if (totalCount > 0 && requestedPage > totalPages) {
    redirect(catalogHref("/all-assets", activeFilters, {}, totalPages, "popular"));
  }

  const currentPage = totalCount === 0 ? 1 : requestedPage;
  const textureList = await loadTextures(); // only for the menu counts; never throws

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "All Assets", url: "/all-assets" },
  ]);

  const collectionSchema = generateCollectionSchema({
    name: TITLE,
    description: DESCRIPTION,
    pathname: "/all-assets",
    items: catalog.result.map((asset) => ({
      name: asset.name,
      url: asset.href || buildAssetPath(asset),
    })),
  });

  return (
    <div>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbsSchema} />
      <CatalogLayout
        navCategories={withTextureCounts(navData?.data || [], textureList)}
        serverAssets={catalog.result}
        page={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        activeFilters={activeFilters}
        basePath="/all-assets"
        facets={catalog.facets}
        closeResults={catalog.closeResults}
        browseSort="popular"
      />
    </div>
  );
};

export default Page;
