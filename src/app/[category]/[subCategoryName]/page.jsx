export const revalidate = 300;

import SingleSubCategoryPage from "@/components/SubCategory/SubCategory/SingleSubCategoryPage";
import { notFound, redirect } from "next/navigation";
import getData from "@/utils/getData";
import { buildAssetPath } from "@/utils/buildAssetPath";
import { loadTextures, isTextureCategory, catalogTextures, withTextureCounts } from "@/utils/polyhaven";
import { validateSubCategory, notFoundMeta } from "@/utils/validateSlug";
import {
  JsonLd,
  generateBreadcrumbSchema,
  generateCollectionSchema,
} from "@/utils/schema";
import {
  ITEMS_PER_PAGE,
  parsePageParam,
  resolveActiveFilters,
  hasActiveFilters,
  filterAndSortAssets,
  buildCatalogMetadata,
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
  const subName = subData?.name || "Models";
  const baseTitle = subData?.meta_title || `${subName} 3D Models`;
  const baseDesc =
    subData?.meta_description ||
    `Download free and PRO ${subName} 3D models for SketchUp.`;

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

  // 2. Aggregate raw assets
  const catName = result.categoryData?.data?.name || "Sketchup 3D models";
  const catSlug = result.categoryData?.data?.slug;
  const subName = result.subCategoryData?.data?.name || "Models";
  const subSlug = result.subCategoryData?.data?.slug;
  const rawAssets = (result.subCategoryData?.data?.assets || []).map((a) => ({
    ...a,
    category_name: catName,
    category_slug: catSlug,
    sub_category_name: subName,
    sub_category_slug: subSlug,
  }));

  // 3. Filter and sort on server
  // Textures category: Poly Haven items follow the own assets, filtered and sorted the same way
  const textureList = await loadTextures(); // also for the menu counts; never throws
  const textureItems = isTextureCategory(result.categoryData.data)
    ? catalogTextures(result.categoryData.data, [result.subCategoryData.data], textureList)
    : [];
  const filteredAssets = [
    ...filterAndSortAssets(rawAssets, activeFilters),
    ...filterAndSortAssets(textureItems, activeFilters),
  ];
  const totalCount = filteredAssets.length;
  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / ITEMS_PER_PAGE);

  // 4. Out-of-bounds redirect: only when totalCount > 0 and requestedPage > totalPages
  if (totalCount > 0 && requestedPage > totalPages) {
    const q = new URLSearchParams();
    if (activeFilters.search) q.set("search", activeFilters.search);
    if (activeFilters.access !== "all") q.set("access", activeFilters.access);
    if (activeFilters.sort !== "newest") q.set("sort", activeFilters.sort);
    if (totalPages > 1) q.set("page", totalPages.toString());
    const qs = q.toString();
    redirect(`/${category}/${subCategoryName}${qs ? `?${qs}` : ""}`);
  }

  // 5. Slice only this page's models (empty if 0 results)
  const currentPage = totalCount === 0 ? 1 : Math.min(requestedPage, totalPages);
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedAssets =
    totalCount === 0 ? [] : filteredAssets.slice(start, start + ITEMS_PER_PAGE);

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: catName, url: `/${category}` },
    { name: subName, url: `/${category}/${subCategoryName}` },
  ]);

  const collectionSchema = generateCollectionSchema({
    name: `${subName} 3D Models - ${catName}`,
    description:
      result.subCategoryData?.data?.meta_description ||
      `Download free and PRO ${subName} 3D models for SketchUp.`,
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
      />
    </div>
  );
};

export default Page;
