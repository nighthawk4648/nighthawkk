import Footer from "@/components/Shared/Footer/Footer";
import Navbar from "@/components/Shared/Navbar/Navbar";
import getData, { getOptional } from "@/utils/getData";
import "./globals.css";

import { GoogleAnalytics } from "@next/third-parties/google";
import { ErrorFallback } from "@/components/Shared/ErrorFallback/ErrorFallback";
import AnnouncementBar from "@/components/Shared/AnnouncementBar";
import SiteFrame from "@/components/Shared/SiteFrame";
import Providers from "@/components/Providers";
import { AUTH_NOTE_SCRIPT } from "@/utils/authNote";
import { utcDay } from "@/utils/announcementBar";
import { barScript, siteInfo } from "@/utils/siteInfo";
import localFont from "next/font/local";
import { cleanText, getOgImageUrl } from "@/utils/seo";
import { JsonLd, generateWebsiteAndOrgSchema } from "@/utils/schema";
import { loadTextures, withTextureCounts } from "@/utils/polyhaven";

const geistSans = localFont({
  src: "../../public/fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: "../../public/fonts/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  display: "swap",
});

export async function generateMetadata() {
  let site;
  try {
    site = await getData("general/site");
  } catch (e) {
    console.error("Failed to load site metadata:", e);
  }

  const { googleText, shareImage } = siteInfo(site?.data);
  const siteName = "Sketch shaper";
  const description = cleanText(googleText, 160);
  const defaultImage = shareImage ? getOgImageUrl(shareImage) : "/assets/seo/social-card-v3.jpg";

  return {
    metadataBase: new URL("https://www.sketchshaper.com"),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description,
    openGraph: {
      title: siteName,
      description,
      siteName,
      type: "website",
      images: [{ url: defaultImage, width: 1200, height: 630, alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description,
      images: [defaultImage],
    },
  };
}

export default async function RootLayout({ children }) {
  const categoriesPromise = getData("categories/nav");
  // Only the navbar's featured card: the navbar has its own fallback if this fails
  const featuredAssetPromise = getOptional("assets/247");
  const footerPagesPromise = getData("pages");
  const socialPromise = getData("social/site");
  const sitePromise = getData("general/site");
  // Never throws or waits long: only adds the Poly Haven textures to the menu counts
  const texturesPromise = loadTextures();

  // Parallel fetch data required by Navbar and Footer
  const [categories, featuredAsset, footerPages, social, site, textures, offer] = await Promise.all([
    categoriesPromise,
    featuredAssetPromise,
    footerPagesPromise,
    socialPromise,
    sitePromise,
    texturesPromise,
    getOptional("polar/offer"),
  ]);

  // The Navbar is a client component: send only the fields its featured card reads
  const featuredAssetData = featuredAsset?.data;
  const featuredSub = featuredAssetData?.sub_category;
  const featuredCard = featuredAssetData && {
    id: featuredAssetData.id,
    name: featuredAssetData.name,
    slug: featuredAssetData.slug,
    cover: featuredAssetData.cover,
    access_type: featuredAssetData.access_type,
    size: featuredAssetData.size,
    file: featuredAssetData.file && { file_size: featuredAssetData.file.file_size },
    sub_category: featuredSub && {
      name: featuredSub.name,
      slug: featuredSub.slug,
      category: featuredSub.category && {
        name: featuredSub.category.name,
        slug: featuredSub.category.slug,
      },
    },
  };

  // getData throws on backend failures (global-error.jsx handles those); null here means the nav data is missing (404)
  if (!categories) {
    return (
      <html
        lang="en"
        className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans`}
      >
        <body className={`${geistSans.className} antialiased font-sans`}>
          <ErrorFallback />
        </body>
      </html>
    );
  }

  const socialUrls = (social?.data?.items || []).map((s) => s.url).filter(Boolean);
  const { bar, email, footerText, googleText } = siteInfo(site?.data);
  const description = cleanText(googleText, 300);
  const hideBarScript = barScript(bar);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans`}
    >
      <head>
        {/* data-cfasync: Cloudflare must not delay it, it has to run before the first paint */}
        <script data-cfasync="false" dangerouslySetInnerHTML={{ __html: AUTH_NOTE_SCRIPT }} />
        {hideBarScript && <script data-cfasync="false" dangerouslySetInnerHTML={{ __html: hideBarScript }} />}
      </head>
      <body className={geistSans.className}>
        <JsonLd data={generateWebsiteAndOrgSchema(socialUrls, { description })} />
        <Providers offer={offer}>
          <SiteFrame>
            <AnnouncementBar bar={bar} today={utcDay()} />
            <Navbar
              categories={withTextureCounts(categories?.data || [], textures)}
              featuredAsset={featuredCard || null}
            />
          </SiteFrame>

          {children}

          <SiteFrame>
            <Footer
              categories={categories?.data || []}
              footerPages={footerPages?.data || []}
              social={social?.data}
              footerText={footerText}
              email={email}
            />
          </SiteFrame>
        </Providers>
        <GoogleAnalytics gaId="G-JCLNX11Z2V" />
      </body>
    </html>
  );
}
