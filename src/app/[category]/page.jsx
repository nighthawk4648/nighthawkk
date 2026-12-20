export const revalidate = 300;

import SubCategory from "@/components/SubCategory/SubCategory/SubCategory";
import { notFound, redirect } from "next/navigation";
import getData from "@/utils/getData";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { loadTextures, withTextureCounts } from "@/utils/polyhaven";
import { loadCatalogPage } from "@/utils/catalogSearch";
import { validateCategory, notFoundMeta } from "@/utils/validateSlug";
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
  listLabel,
} from "@/utils/catalogPagination";

export async function generateMetadata({ params, searchParams }) {
  const { category } = await params;
  const resolvedSearchParams = await searchParams;

  const categoryData = await validateCategory(category);
  if (!categoryData?.data) return notFoundMeta;

  const activeFilters = resolveActiveFilters(resolvedSearchParams);
  const page = parsePageParam(resolvedSearchParams?.page);
  const filtersActive = hasActiveFilters(activeFilters);

  const catData = categoryData.data;
  const catName = catData?.name || "Models";
  const baseTitle = catData?.meta_title || listLabel(catName);
  const baseDesc =
    catData?.meta_description ||
    `Download free and PRO ${listLabel(catName)} for SketchUp.`;

  return buildCatalogMetadata({
    pathname: `/${category}`,
    baseTitle,
    baseDesc,
    keywords: catData?.keywords,
    page,
    hasFilters: filtersActive,
  });
}

const Page = async ({ params, searchParams }) => {
  const { category } = await params;
  const resolvedSearchParams = await searchParams;

  const categoryData = await validateCategory(category);
  if (!categoryData?.data) notFound();
  const navData = await getData("categories/nav");

  // 1. Resolve filters & requested page
  const activeFilters = resolveActiveFilters(resolvedSearchParams);
  const requestedPage = parsePageParam(resolvedSearchParams?.page);

  // 2. Search, filter, sort and page in the backend
  const catName = categoryData.data.name || "Sketchup 3D models";
  const catalog = await loadCatalogPage(activeFilters, { category: categoryData.data.id, page: requestedPage });
  const totalCount = catalog.total;
  const totalPages = catalog.totalPages;

  // 3. Out-of-bounds redirect: only when totalCount > 0 and requestedPage > totalPages
  if (totalCount > 0 && requestedPage > totalPages) {
    redirect(catalogHref(`/${category}`, activeFilters, {}, totalPages));
  }

  const currentPage = totalCount === 0 ? 1 : requestedPage;
  const paginatedAssets = catalog.result;
  const textureList = await loadTextures(); // only for the menu counts; never throws

  // The client only needs the category's own fields, not every sub-category's assets
  const { id, name, slug, short_description } = categoryData.data;
  const catalogCategory = { id, name, slug, short_description };

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: catName, url: `/${category}` },
  ]);

  const collectionSchema = generateCollectionSchema({
    name: `${listLabel(catName)} for SketchUp`,
    description:
      categoryData.data.meta_description ||
      `Explore and download curated ${listLabel(catName)} for SketchUp.`,
    pathname: `/${category}`,
    items: paginatedAssets.map((asset) => ({
      name: asset.name,
      url: asset.href || buildAssetPath(asset),
    })),
  });

  return (
    <div>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbsSchema} />
      <SubCategory
        subCategoriesByCategoryId={{ data: catalogCategory }}
        navCategories={withTextureCounts(navData?.data || [], textureList)}
        serverAssets={paginatedAssets}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        activeFilters={activeFilters}
        basePath={`/${category}`}
        facets={catalog.facets}
        closeResults={catalog.closeResults}
      />
    </div>
  );
};

export default Page;
