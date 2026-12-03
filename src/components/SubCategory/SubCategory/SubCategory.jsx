"use client";

import React from "react";
import CatalogLayout from "@/components/Catalog/CatalogLayout";

const SubCategory = ({
  subCategoriesByCategoryId,
  navCategories = [],
  serverAssets = null,
  currentPage = 1,
  totalPages = 1,
  totalCount = 0,
  activeFilters = { search: "", access: "all", sort: "newest" },
  basePath = "",
  facets = {},
  closeResults = false,
}) => {
  return (
    <CatalogLayout
      activeCategoryId={subCategoriesByCategoryId?.data?.id}
      activeSubCategoryId={null}
      initialCategoryData={subCategoriesByCategoryId}
      initialSubCategoryData={null}
      navCategories={navCategories}
      serverAssets={serverAssets}
      page={currentPage}
      totalPages={totalPages}
      totalCount={totalCount}
      activeFilters={activeFilters}
      basePath={basePath}
      facets={facets}
      closeResults={closeResults}
    />
  );
};

export default SubCategory;
