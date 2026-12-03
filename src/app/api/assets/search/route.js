import { NextResponse } from "next/server";
import { categoryPath, subCategoryPath } from "@/utils/paths";
import { toCatalogCard } from "@/utils/catalogSearch";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || searchParams.get("search") || "";
  const sanitizedQuery = query.trim();

  // If query < 2 chars, return empty sets
  if (!sanitizedQuery || sanitizedQuery.length < 2) {
    return NextResponse.json(
      { success: true, data: { asset: [], category: [], subCategory: [] } },
      { status: 200 }
    );
  }

  try {
    const backendBaseUrl =
      process.env.API_URL_INTERNAL ||
      process.env.NEXT_PUBLIC_BACKEND_BASE_URL ||
      "https://api.sketchshaper.com/api";

    const res = await fetch(
      `${backendBaseUrl}/search/suggest?q=${encodeURIComponent(sanitizedQuery.slice(0, 100))}`,
      {
        signal: AbortSignal.timeout(6000),
        headers: { Accept: "application/json" },
        cache: "no-store",
      }
    );

    if (!res.ok) {
      throw new Error(`Upstream search responded with HTTP ${res.status}`);
    }

    // The backend already ranks and limits these
    const payload = await res.json();

    const asset = (payload?.data?.asset || []).map((item) => {
      const card = toCatalogCard(item);
      return {
        id: item.id,
        name: item.name,
        slug: card.href,
        cover: card.cover || null,
        thumbnail: card.thumbnail || null,
        access_type: item.access_type,
        categoryName: item.sub_category.category.name,
        subCategoryName: card.sub_category_name,
      };
    });

    const category = (payload?.data?.category || []).map((item) => ({
      id: item.id,
      name: item.name,
      slug: categoryPath(item),
    }));

    const subCategory = (payload?.data?.subCategory || []).map((item) => ({
      id: item.id,
      name: item.name,
      category_id: item.category.id,
      category_name: item.category.name,
      slug: subCategoryPath(item.category, item),
    }));

    return NextResponse.json(
      { success: true, data: { asset, category, subCategory } },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      }
    );
  } catch (error) {
    console.error("Asset search route error:", error.message);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Search failed",
        data: { asset: [], category: [], subCategory: [] },
      },
      { status: 500 }
    );
  }
}
