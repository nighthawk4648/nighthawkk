// Nav tree rows carry a count; full rows carry the asset list. Accept both.
export const countAssets = (sub) => sub?._count?.assets ?? sub?.assets?.length ?? 0;
export const countCategoryAssets = (cat) => cat.sub_categories?.reduce((sum, s) => sum + countAssets(s), 0) || 0;
