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

// A photo-search match: the catalog's card plus how close it is
export function toPhotoMatch(item) {
  return { ...toCatalogCard(item), match: item.match };
}
