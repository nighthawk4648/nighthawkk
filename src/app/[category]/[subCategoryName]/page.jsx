export const revalidate = 300;

import SingleSubCategoryPage from "@/components/SubCategory/SubCategory/SingleSubCategoryPage";
import { notFound, redirect } from "next/navigation";
import getData from "@/utils/getData";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { loadTextures, withTextureCounts } from "@/utils/polyhaven";
import { loadCatalogPage } from "@/utils/catalogSearch";
import { validateSubCategory, notFoundMeta } from "@/utils/validateSlug";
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
  const { category, subCategoryName } = await params;
  const resolvedSearchParams = await searchParams;

  const result = await validateSubCategory(category, subCategoryName);
  if (!result) return notFoundMeta;

  const activeFilters = resolveActiveFilters(resolvedSearchParams);
  const page = parsePageParam(resolvedSearchParams?.page);
  const filtersActive = hasActiveFilters(activeFilters);

  const subData = result.subCategoryData?.data;
  const label = listLabel(subData?.name || "Models", result.categoryData?.data?.name);
  const baseTitle = subData?.meta_title || label;
  const baseDesc =
    subData?.meta_description ||
    `Download free and PRO ${label} for SketchUp.`;

  return buildCatalogMetadata({
    pathname: `/${category}/${subCategoryName}`,
    baseTitle,
    baseDesc,
    keywords: subData?.keywords,
    page,
    hasFilters: filtersActive,
  });
}

// The client only needs these fields, not the sub-categories and assets they carry
const pickCatalogFields = ({ id, name, slug, short_description }) => ({
  id,
  name,
  slug,
  short_description,
});

const Page = async ({ params, searchParams }) => {
  const { category, subCategoryName } = await params;
  const resolvedSearchParams = await searchParams;

  const result = await validateSubCategory(category, subCategoryName);
  if (!result) notFound();
  const navData = await getData("categories/nav");

  const categoryId = category?.split("-").slice(-1)?.[0];
  const subCategoryId = subCategoryName?.split("-").slice(-1)?.[0];

  // 1. Resolve filters & requested page
  const activeFilters = resolveActiveFilters(resolvedSearchParams);
  const requestedPage = parsePageParam(resolvedSearchParams?.page);

  // 2. Search, filter, sort and page in the backend
  const catName = result.categoryData?.data?.name || "Sketchup 3D models";
  const subName = result.subCategoryData?.data?.name || "Models";
  const catalog = await loadCatalogPage(activeFilters, { subcategory: result.subCategoryData.data.id, page: requestedPage });
  const totalCount = catalog.total;
  const totalPages = catalog.totalPages;

  // 3. Out-of-bounds redirect: only when totalCount > 0 and requestedPage > totalPages
  if (totalCount > 0 && requestedPage > totalPages) {
    redirect(catalogHref(`/${category}/${subCategoryName}`, activeFilters, {}, totalPages));
  }

  const currentPage = totalCount === 0 ? 1 : requestedPage;
  const paginatedAssets = catalog.result;
  const textureList = await loadTextures(); // only for the menu counts; never throws

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: catName, url: `/${category}` },
    { name: subName, url: `/${category}/${subCategoryName}` },
  ]);

  const label = listLabel(subName, catName);
  const collectionSchema = generateCollectionSchema({
    name: `${label} - ${catName}`,
    description:
      result.subCategoryData?.data?.meta_description ||
      `Download free and PRO ${label} for SketchUp.`,
    pathname: `/${category}/${subCategoryName}`,
    items: paginatedAssets.map((asset) => ({
      name: asset.name,
      url: asset.href || buildAssetPath(asset),
    })),
  });

  return (
    <div>
      <JsonLd data={collectionSchema} />
      <JsonLd data={breadcrumbsSchema} />
      <SingleSubCategoryPage
        categoryId={categoryId}
        subCategoryId={subCategoryId}
        initialCategoryData={{ data: pickCatalogFields(result.categoryData.data) }}
        initialSubCategoryData={{ data: pickCatalogFields(result.subCategoryData.data) }}
        navCategories={withTextureCounts(navData?.data || [], textureList)}
        serverAssets={paginatedAssets}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        activeFilters={activeFilters}
        basePath={`/${category}/${subCategoryName}`}
        facets={catalog.facets}
        closeResults={catalog.closeResults}
      />
    </div>
  );
};

export default Page;
