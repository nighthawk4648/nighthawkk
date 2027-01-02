import { getOriginalImageUrl } from "@/utils/imageUrl";
import { formatDate } from "@/utils/formateDate";
import getData from "@/utils/getData";
import { sanitizeHtml, stripHtml, estimateReadingTime } from "@/utils/sanitizeHtml";
import Image from "next/image";
import Link from "next/link";
import React from "react";
import { notFound } from "next/navigation";
import { buildPageMetadata, cleanText, decodeHtmlEntities } from "@/utils/seo";
import { JsonLd, generateBreadcrumbSchema, ORG_REF } from "@/utils/schema";
import { notFoundMeta } from "@/utils/validateSlug";
import { FiArrowLeft, FiArrowUpRight, FiCalendar, FiClock, FiUser } from "react-icons/fi";
import BlogLeftRail from "@/components/Blog/BlogLeftRail";
import BlogRightRailAd from "@/components/Blog/BlogRightRailAd";
import BlogMobileToc from "@/components/Blog/BlogMobileToc";
import BlogHorizontalAd from "@/components/Blog/BlogHorizontalAd";
import BlogNextArticle from "@/components/Blog/BlogNextArticle";
import BlogSimilarArticles from "@/components/Blog/BlogSimilarArticles";
import LinkedAssetsSection from "@/components/Shared/LinkedAssets/LinkedAssetsSection";
import { getBlogRecommendations } from "@/utils/blogRecommendations";
import { blogPath } from "@/utils/paths";
import { sourceLink } from "@/utils/sourceLink";

function extractHeadingsAndInjectIds(sections) {
  const toc = [];
  const existingIds = new Set();

  const processedSections = sections.map((section) => {
    if (!section.html) return section;

    const processedHtml = section.html.replace(
      /<(h[1-4])([^>]*)>([\s\S]*?)<\/\1>/gi,
      (match, tag, attrs, text) => {
        const plainText = text.replace(/<[^>]*>/g, "").trim();
        if (!plainText) return match;

        // Check if id already exists in attrs
        const idMatch = attrs.match(/id=["']([^"']+)["']/i);
        let slug = idMatch ? idMatch[1] : null;

        if (!slug) {
          let baseSlug = plainText
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
          if (!baseSlug) baseSlug = "section";

          slug = baseSlug;
          let counter = 1;
          while (existingIds.has(slug)) {
            slug = `${baseSlug}-${counter++}`;
          }
        }
        existingIds.add(slug);

        toc.push({ id: slug, text: decodeHtmlEntities(plainText), level: tag.toLowerCase() });

        if (idMatch) {
          return match;
        }
        return `<${tag} id="${slug}"${attrs}>${text}</${tag}>`;
      }
    );

    return {
      ...section,
      html: processedHtml,
    };
  });

  return { processedSections, toc };
}

// Dynamic metadata generation
export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const id = resolvedParams?.blog?.split("-").pop();

  if (!id || isNaN(Number(id))) {
    return notFoundMeta;
  }
  const blog = await getData(`blogs/${id}`);

  if (!blog?.data) {
    return notFoundMeta;
  }

  const post = blog.data;
  const cleanDescription =
    cleanText(
      post.short_description || post.paragraph_one || "",
      160,
    ) ||
    "Read our latest architectural 3D and visualization insights on Sketch shaper.";

  const title =
    cleanText(post.meta_title, 200) || `${post.title} - Sketch shaper Blog`;
  const description =
    (post.meta_description
      ? cleanText(post.meta_description, 160)
      : "") || cleanDescription;
  const keywords = cleanText(post.keywords, 300) || undefined;

  return {
    ...buildPageMetadata({
      title,
      description,
      pathname: blogPath(post),
      image: post.image,
      imageAlt: post.title,
      type: "article",
      publishedTime: post.created_at,
      modifiedTime: post.updated_at || post.created_at,
      authors: post.name ? [cleanText(post.name, 100)] : undefined,
    }),
    keywords,
  };
}

const BlogDetailPage = async ({ params }) => {
  const resolvedParams = await params;
  const id = resolvedParams?.blog?.split("-").pop();
  if (!id || isNaN(Number(id))) {
    notFound();
  }

  const blogPromise = getData(`blogs/${id}`);
  const allBlogsPromise = getData("blogs").catch((e) => {
    console.warn("Failed to fetch all blogs for recommendations:", e?.message);
    return null;
  });

  const [blog, allBlogsRes] = await Promise.all([
    blogPromise,
    allBlogsPromise,
  ]);

  if (!blog?.data) {
    notFound();
  }

  const post = blog.data;
  const source = sourceLink(post.back_link);

  // Determine Next Article (Option B) and Similar Articles via tested pure calculation
  const { nextArticle, similarArticles } = getBlogRecommendations(
    post,
    allBlogsRes?.data
  );

  // Filter out empty sections, literal "undefined" strings, and blank markup
  const rawSections = [
    { key: "short_description", html: post.short_description },
    { key: "paragraph_one", html: post.paragraph_one },
    { key: "paragraph_two", html: post.paragraph_two },
    { key: "paragraph_three", html: post.paragraph_three },
    { key: "content", html: post.content || post.body },
  ];

  const contentSections = rawSections.filter((section) => {
    if (!section.html) return false;
    const str = String(section.html).trim();
    if (!str || str === "undefined" || str === "<p>undefined</p>") return false;
    const textOnly = str.replace(/<[^>]*>/g, "").trim();
    return textOnly.length > 0 && textOnly !== "undefined";
  });

  const { processedSections, toc: tocItems } =
    extractHeadingsAndInjectIds(contentSections);

  // Calculate estimated reading time
  const fullText = processedSections.map((s) => s.html).join(" ");
  const readingTime = estimateReadingTime(fullText);

  const canonicalUrl = `https://www.sketchshaper.com${blogPath(post)}`;

  const normalizedAuthor = (post?.name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  const authorObject =
    normalizedAuthor === "sketchshaper" || !normalizedAuthor
      ? {
          "@type": "Organization",
          name: "Sketch shaper",
          url: "https://www.sketchshaper.com",
        }
      : {
          "@type": "Person",
          name: post.name.trim(),
        };

  const coverUrl = post.image ? getOriginalImageUrl(post.image) : undefined;
  const postDescription =
    post.meta_description?.trim()
      ? stripHtml(post.meta_description, 160)
      : stripHtml(post.short_description || post.paragraph_one || "", 160);

  const blogPostingLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: postDescription,
    image: coverUrl ? [coverUrl] : [],
    datePublished: post.created_at,
    dateModified: post.updated_at || post.created_at,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    url: canonicalUrl,
    keywords: post.keywords?.trim() || undefined,
    author: authorObject,
    publisher: ORG_REF,
  };

  const breadcrumbLd = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Articles", url: "/blog" },
    { name: post.title, url: canonicalUrl },
  ]);

  return (
    <article className="min-h-screen text-fg font-sans px-4 py-8 sm:px-6 md:px-8 xl:px-10 md:py-14 relative">
      {/* JSON-LD Structured Data */}
      <JsonLd data={blogPostingLd} />
      <JsonLd data={breadcrumbLd} />
      <div className="w-full max-w-[1560px] mx-auto relative z-10">
        <div className="flex justify-center gap-8 2xl:gap-12 items-start">
          {/* Left Rail (Sticky Table of Contents + Share) */}
          <BlogLeftRail
            tocItems={tocItems}
            title={post.title}
            url={canonicalUrl}
          />

          {/* Central Article Column */}
          <div className="w-full max-w-3xl shrink min-w-0">
            {/* Top Breadcrumb / Back Link (visible on mobile/tablet, hidden on desktop XL where left rail has it) */}
            <nav className="mb-8 xl:hidden">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-xs font-mono text-fg-secondary hover:text-action transition-colors duration-200 group"
              >
                <FiArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform duration-200" />
                <span>Back to all articles</span>
              </Link>
            </nav>

            {/* Article Header */}
            <header className="mb-8">
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-fg tracking-tight-h2 leading-tight mb-6 font-sans">
                {post.title}
              </h1>

              {/* Metadata Row: Author, Date, Reading Time */}
              <div className="flex flex-wrap items-center gap-y-3 gap-x-6 pb-6 border-b border-hairline text-xs font-mono text-fg-secondary">
                {/* Author */}
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-action-tintBg border border-action-tintLine flex items-center justify-center text-action">
                    <FiUser className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-medium text-fg">
                    {post.name || "Sketch shaper"}
                  </span>
                </div>

                {/* Publication Date */}
                {post.created_at && (
                  <div className="flex items-center gap-1.5">
                    <FiCalendar className="w-3.5 h-3.5 text-fg-muted" />
                    <time dateTime={post.created_at}>
                      {formatDate(post.created_at)}
                    </time>
                  </div>
                )}

                {/* Reading Time */}
                <div className="flex items-center gap-1.5">
                  <FiClock className="w-3.5 h-3.5 text-fg-muted" />
                  <span>{readingTime}</span>
                </div>
              </div>
            </header>

            {/* Cover Hero Image in Frosted Glass Frame */}
            {post.image && (
              <div className="mb-10 rounded-panel overflow-hidden border border-hairline bg-surface/30 backdrop-blur-2xl p-2 sm:p-3 relative">
                <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] via-transparent to-action/[0.02] pointer-events-none" />
                <div className="relative aspect-[16/9] w-full rounded-tile overflow-hidden bg-canvas/80 border border-hairline z-10">
                  <Image
                    src={getOriginalImageUrl(post.image)}
                    alt={
                      post?.image_alt?.trim() || post?.title || "Blog cover image"
                    }
                    fill
                    priority
                    fetchPriority="high"
                    className="object-cover"
                    sizes="(max-width: 896px) 100vw, 896px"
                  />
                </div>
              </div>
            )}

            {/* Mobile / Tablet Collapsible Table of Contents */}
            <BlogMobileToc tocItems={tocItems} />

            {/* Content Body */}
            <div>
              {processedSections.length > 0 ? (
                processedSections.map((section) => {
                  const hasHtml = /<[a-z][\s\S]*>/i.test(section.html);
                  const isLead = section.key === "short_description";
                  const textStyle = isLead
                    ? "text-lg md:text-xl text-fg-secondary mb-8 italic font-normal"
                    : "text-base md:text-lg text-fg/90 mb-5 last:mb-0";
                  const showAdAfter =
                    section.key === "short_description" || section.key === "paragraph_two";

                  return (
                    <React.Fragment key={section.key}>
                      {!hasHtml ? (
                        <div
                          className={`blog-plain-text leading-relaxed ${textStyle}`}
                        >
                          {section.html}
                        </div>
                      ) : (
                        <div
                          className={`blog-content leading-relaxed ${textStyle}`}
                          dangerouslySetInnerHTML={{
                            __html: sanitizeHtml(section.html),
                          }}
                        />
                      )}

                      {/* In-article ad after the intro and after paragraph two */}
                      {showAdAfter && (
                        <BlogHorizontalAd slot="2114378043" />
                      )}
                    </React.Fragment>
                  );
                })
              ) : (
                <p className="text-fg-secondary italic py-8 text-center font-mono text-xs">
                  No content available for this post.
                </p>
              )}

              {source && (
                <p className="mt-5 text-base text-fg-secondary">
                  Source:{" "}
                  <a
                    href={source.href}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 text-action underline underline-offset-4 hover:text-action-hover"
                  >
                    {source.host}
                    <FiArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                </p>
              )}

              {/* Secondary / In-Article Image in Frosted Glass Frame */}
              {post.bgImage && (
                <figure className="my-10 rounded-tile overflow-hidden border border-hairline bg-surface/30 backdrop-blur-2xl p-2 relative">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] via-transparent to-transparent pointer-events-none" />
                  <div className="relative aspect-[16/9] w-full rounded-control overflow-hidden bg-canvas/80 border border-hairline z-10">
                    <Image
                      src={getOriginalImageUrl(post.bgImage)}
                      alt={
                        post?.bg_image_alt?.trim() ||
                        post?.title ||
                        "Blog featured visual"
                      }
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 768px"
                    />
                  </div>
                </figure>
              )}

              {/* 3D Models & Textures Featured in this Guide (internal linking) */}
              <LinkedAssetsSection
                assets={post.featured_assets}
                title="3D Models & Textures Featured in this Guide"
                eyebrow="Featured Assets"
                className="my-10"
              />

              {/* Up Next Article (Option B) */}
              <BlogNextArticle article={nextArticle} />

              {/* Similar Articles Grid (3 Cards) */}
              <BlogSimilarArticles articles={similarArticles} />

              {/* Bottom In-Article Horizontal Ad */}
              <BlogHorizontalAd slot="2114378043" className="mt-10 !mb-8" />
            </div>
          </div>

          {/* Right Rail (Vertical Ad Slot 2445550536) */}
          <BlogRightRailAd slot="2445550536" />
        </div>
      </div>
    </article>
  );
};

export default BlogDetailPage;
