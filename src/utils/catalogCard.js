// The card shapes of a catalog item. Pure, so client components can import it too
import { buildAssetPath } from "./buildAssetPath.js";
import { texturePath } from "./polyhaven.js";

// The card shape the catalog's AssetCard draws. A truthy `source` means Poly Haven there
export function toCatalogCard(item) {
  const sub = item.sub_category;
  if (item.source === "polyhaven") {
    return {
      id: item.id,
      name: item.name,
      href: texturePath(sub.category, sub, { slug: item.texture_slug }),
      thumbnail: item.thumbnail,
      access_type: "free",
      size: item.size,
      sub_category_name: sub.name,
      source: "Poly Haven",
    };
  }
  const { source, file_bytes, ...rest } = item;
  return {
    ...rest,
    file: { file_size: file_bytes },
    href: buildAssetPath(item),
    sub_category_name: sub.name,
  };
}

// A photo-search match as the popup draws it
export function toPhotoMatch(item) {
  const card = toCatalogCard(item);
  return {
    id: card.id,
    name: card.name,
    href: card.href,
    cover: card.cover || null,
    thumbnail: card.thumbnail || null,
    subCategoryName: card.sub_category_name,
    source: card.source || null,
    match: item.match,
  };
}
