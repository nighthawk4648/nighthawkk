// Combine cover and gallery images so the primary cover is always slide #1
export function viewerImages(asset) {
  if (!asset) return [];
  const gallery = asset?.images || [];
  const hasCoverInGallery =
    asset?.cover &&
    gallery.some((img) => img?.image === asset.cover);

  const list = [];
  if (asset?.cover && !hasCoverInGallery) {
    list.push({
      id: "primary-cover",
      image: asset.cover,
      alt:
        asset?.cover_alt?.trim() ||
        asset?.name ||
        "Model preview render",
    });
  }
  list.push(...gallery);
  return list.length > 0
    ? list
    : [
        {
          id: "fallback-cover",
          image: asset?.cover || "",
          alt: asset?.name || "3D Model",
        },
      ];
}
