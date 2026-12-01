export const revalidate = 300;

import { cache } from "react";
import SubCategoryDetails from "@/components/SubCategory/SubCategoryDetails/SubCategoryDetails";
import { notFound, redirect, permanentRedirect } from "next/navigation";
import getData from "@/utils/getData";
import { buildPageMetadata, cleanText } from "@/utils/seo";
import { validateAsset, notFoundMeta, safeDecode } from "@/utils/validateSlug";
import buildAssetPath from "@/utils/buildAssetPath";
import {
  INDEXED_SLUGS,
  describeTexture,
  findTexture,
  findTexturesSub,
  loadTextures,
  texturePath,
  textureThumbnail,
} from "@/utils/polyhaven";
import TexturePage from "@/components/FreeTextures/TexturePage";
import {
  JsonLd,
  generateAssetSchema,
  generateBreadcrumbSchema,
} from "@/utils/schema";

// Single constant flag to toggle between 307 (temporary, safe during slug stabilization) and 308 (permanent SEO)
const USE_PERMANENT_REDIRECT =
  process.env.NEXT_PUBLIC_USE_PERMANENT_REDIRECT === "true";

function executeRedirect(targetUrl, searchParamsObj = {}) {
  const qs = new URLSearchParams(searchParamsObj).toString();
  const destination = qs ? `${targetUrl}?${qs}` : targetUrl;
  if (USE_PERMANENT_REDIRECT) {
    permanentRedirect(destination);
  } else {
    redirect(destination);
  }
}

// Poly Haven textures live under the Textures category. Own assets end in -<id>, so this never matches one
const TEXTURE_SEGMENT = /^[a-z0-9-]+-texture$/i;
const isTextureSegment = (segment) => TEXTURE_SEGMENT.test(safeDecode(segment) ?? "");

// One lookup per request, shared by generateMetadata and Page. null = no such texture (404)
const resolveTexture = cache(async (category, subCategoryName, assetsName) => {
  const list = await loadTextures();
  // An outage must be a 500, never a 404 that deindexes the page
  if (!list) throw new Error("Poly Haven textures are unavailable");
  const slug = safeDecode(assetsName).toLowerCase().slice(0, -"-texture".length);
  const texture = findTexture(list, slug);
  if (!texture) return null;
  const nav = await getData("categories/nav");
  const found = findTexturesSub(nav?.data, texture.sub);
  if (!found) return null;

  const canonicalPath = texturePath(found.category, found.sub, texture);
  const requested = [category, subCategoryName, assetsName].map(safeDecode).join("/");
  return {
    texture,
    list,
    ...found,
    canonicalPath,
    redirectUrl: requested === canonicalPath.slice(1) ? null : canonicalPath,
  };
});

export async function generateMetadata({ params, searchParams }) {
  const { assetsName, category, subCategoryName } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  if (isTextureSegment(assetsName)) {
    const view = await resolveTexture(category, subCategoryName, assetsName);
    if (!view) return notFoundMeta;
    if (view.redirectUrl) executeRedirect(view.redirectUrl, resolvedSearchParams);
    return buildPageMetadata({
      title: `${view.texture.name} – Free PBR Texture for SketchUp`,
      description: describeTexture(view.texture),
      pathname: view.canonicalPath,
      image: textureThumbnail(view.texture, 1024),
      imageAlt: view.texture.name,
      noIndex: !INDEXED_SLUGS.has(view.texture.slug),
    });
  }

  const assetData = await validateAsset(category, subCategoryName, assetsName);
  if (!assetData) return notFoundMeta;

  if (assetData.redirectUrl) {
    executeRedirect(assetData.redirectUrl, resolvedSearchParams);
  }

  const asset = assetData.data || assetData.asset;
  const canonicalPath = buildAssetPath(asset);

  const rawTitle = cleanText(asset?.meta_title, 200);
  const rawDesc = cleanText(asset?.meta_description, 160);
  const rawShortDesc = cleanText(asset?.short_description, 160);

  const title =
    rawTitle ||
    (asset?.name ? `${cleanText(asset.name, 150)} 3D Model` : "3D Model");
  const description =
    rawDesc ||
    (rawShortDesc && rawShortDesc !== "-"
      ? rawShortDesc
      : `Download ${asset?.name || "3D model"} for SketchUp from Sketch shaper.`);

  const firstGalleryImage = Array.isArray(asset?.images)
    ? asset.images.find((item) => item?.image)?.image
    : undefined;

  return {
    ...buildPageMetadata({
      pathname: canonicalPath,
      title,
      description,
      image: asset?.cover || firstGalleryImage,
      imageAlt: asset?.name || "SketchUp 3D model",
    }),
    alternates: {
      canonical: canonicalPath,
    },
    keywords: cleanText(asset?.keywords, 300) || undefined,
  };
}

const Page = async ({ params, searchParams }) => {
  const { assetsName, category, subCategoryName } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : {};

  if (isTextureSegment(assetsName)) {
    const view = await resolveTexture(category, subCategoryName, assetsName);
    if (!view) notFound();
    if (view.redirectUrl) executeRedirect(view.redirectUrl, resolvedSearchParams);
    return <TexturePage texture={view.texture} category={view.category} sub={view.sub} list={view.list} />;
  }

  const assetData = await validateAsset(category, subCategoryName, assetsName);
  if (!assetData) notFound();

  if (assetData.redirectUrl) {
    executeRedirect(assetData.redirectUrl, resolvedSearchParams);
  }

  const asset = assetData.data || assetData.asset;
  if (!asset) notFound();

  const subCategory = asset?.sub_category;
  const cat = subCategory?.category;
  const canonicalPath = buildAssetPath(asset);

  const productSchema = generateAssetSchema(asset, {
    category: cat,
    subCategory,
    pathname: canonicalPath,
  });

  const breadcrumbsSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: cat?.name || "Models", url: `/${category}` },
    {
      name: subCategory?.name || "Category",
      url: `/${category}/${subCategoryName}`,
    },
    { name: asset.name, url: canonicalPath },
  ]);

  // Up to 5 neighbours in the same sub-category; the list is cached, and a failure just hides the section
  const siblingsRes = asset.sub_category_id
    ? await getData(`sub-categories/${asset.sub_category_id}`).catch(() => null)
    : null;
  const siblings = (siblingsRes?.data?.assets || []).filter((a) => a.id !== asset.id);
  const start = Math.max(
    0,
    (siblingsRes?.data?.assets || []).findIndex((a) => a.id === asset.id),
  );
  const relatedAssets = [...siblings.slice(start), ...siblings.slice(0, start)]
    .slice(0, 5)
    .map(({ id, name, slug, cover, cover_alt, access_type, size, file }) => ({
      id,
      name,
      slug,
      cover,
      cover_alt,
      access_type,
      size,
      file: file && { file_size: file.file_size },
    }));

  return (
    <div className="">
      <JsonLd data={productSchema} />
      <JsonLd data={breadcrumbsSchema} />
      <SubCategoryDetails assetDetails={asset} relatedAssets={relatedAssets} />
    </div>
  );
};

export default Page;
