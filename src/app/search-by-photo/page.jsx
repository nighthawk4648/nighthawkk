import PhotoSearchPage from "@/components/PhotoSearch/PhotoSearchPage";
import { buildPageMetadata } from "@/utils/seo";

export const metadata = buildPageMetadata({
  title: "Search by photo",
  description: "Find SketchUp models and textures that look like your photo.",
  pathname: "/search-by-photo",
  noIndex: true,
});

export default function Page() {
  return <PhotoSearchPage />;
}
