"use client";

import React from "react";
import Loader from "@/components/Shared/Loader/Loader";
import { ErrorFallback } from "@/components/Shared/ErrorFallback/ErrorFallback";
import CatalogLayout from "@/components/Catalog/CatalogLayout";

const SingleSubCategoryPage = ({
  categoryId,
  subCategoryId,
  initialCategoryData,
  initialSubCategoryData,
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
  const categoryData = initialCategoryData;
  const subCategoryData = initialSubCategoryData;

  if (!categoryData || !subCategoryData) {
    return <ErrorFallback />;
  }

  return (
    <CatalogLayout
      activeCategoryId={categoryId}
      activeSubCategoryId={subCategoryId}
      initialCategoryData={categoryData}
      initialSubCategoryData={subCategoryData}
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

export default SingleSubCategoryPage;
