import Link from "next/link";
import { JsonLd, generateBreadcrumbSchema, generateTextureSchema } from "@/utils/schema";
import { formatLabel } from "@/utils/formatAssetSize";
import { categoryPath, subCategoryPath } from "@/utils/paths";
import {
  describeTexture,
  similarTextures,
  texturePath,
  textureSizeText,
  textureThumbnail,
} from "@/utils/polyhaven";
import TextureDownload from "@/components/FreeTextures/TextureDownload";
import TextureCard from "@/components/FreeTextures/TextureCard";
import InFeedAd from "@/components/Shared/GoogleAdsense/InFeedAd";
import ResponsiveBannerAd from "@/components/Shared/GoogleAdsense/ResponsiveBannerAd";

const card =
  "bg-surface/30 backdrop-blur-2xl rounded-panel border border-white/[0.08] p-5 sm:p-7 shadow-2xl shadow-black/40 overflow-hidden relative";
const row =
  "bg-white/[0.03] backdrop-blur-md border border-white/[0.08] py-2.5 px-3.5 rounded-xl flex items-center justify-between";

export default function TexturePage({ texture, category, sub, list }) {
  const { id, name } = texture;
  const path = texturePath(category, sub, texture);
  const image = textureThumbnail(texture, 1024);
  const size = textureSizeText(texture.dimensions);
  const authors = Object.keys(texture.authors ?? {});
  const polyHavenUrl = `https://polyhaven.com/a/${id}`;
  const similar = similarTextures(list, texture);

  return (
    <div className="w-full min-h-screen text-fg font-sans pt-6 sm:pt-10 pb-20 px-4 sm:px-6 md:px-[0.5in] relative overflow-clip bg-transparent">
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: category.name, url: categoryPath(category) },
          { name: sub.name, url: subCategoryPath(category, sub) },
          { name, url: path },
        ])}
      />
      <JsonLd
        data={generateTextureSchema({
          name,
          description: describeTexture(texture),
          pathname: path,
          image,
          authors,
        })}
      />
      <div className="max-w-[1600px] mx-auto space-y-8 sm:space-y-10">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-mono text-fg-secondary pb-1">
          <Link href="/" className="hover:text-action transition-colors">
            Home
          </Link>
          <span className="text-line-control">/</span>
          <Link href={categoryPath(category)} className="hover:text-action transition-colors">
            {category.name}
          </Link>
          <span className="text-line-control">/</span>
          <Link href={subCategoryPath(category, sub)} className="hover:text-action transition-colors">
            {sub.name}
          </Link>
          <span className="text-line-control">/</span>
          <span className="text-fg font-medium truncate max-w-[220px] sm:max-w-none">{name}</span>
        </nav>

        {/* Same ad spots as the own-asset page: top banner, under the card, before similar textures */}
        <ResponsiveBannerAd fixedOnPhone />

        {/* One DOM order (picture, card, info) so phones read in that order; on lg the card sits in the right column */}
        <div className="grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-8 items-start">
          {image && (
            <div className="lg:col-span-8 bg-surface/50 border border-line rounded-2xl overflow-hidden shadow-2xl">
              {/* Plain img: loads straight from the Poly Haven CDN and keeps our image optimizer out of it */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image} width={1024} height={1024} alt={name} className="w-full h-auto max-h-[70vh] object-contain" />
            </div>
          )}

          <div className="lg:col-span-4 lg:col-start-9 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24">
            <div className={card}>
              <h1 className="text-2xl sm:text-3xl font-bold text-fg tracking-tight font-sans">{name}</h1>
              {authors.length > 0 && (
                <p className="mt-2 text-xs text-fg-secondary">Created by {authors.join(", ")}</p>
              )}

              <div className="mt-5 pt-4 border-t border-white/[0.08] space-y-2.5 font-mono text-xs">
                {size && (
                  <div className={row}>
                    <span className="text-fg-secondary">Real size</span>
                    <span className="font-bold text-fg">{size}</span>
                  </div>
                )}
                <div className={row}>
                  <span className="text-fg-secondary">Maps</span>
                  <span className="font-bold text-fg">Up to 4K JPG</span>
                </div>
                <div className={row}>
                  <span className="text-fg-secondary">Format</span>
                  <span className="font-bold text-fg">{formatLabel(category.name)}</span>
                </div>
                <div className={row}>
                  <span className="text-fg-secondary">License</span>
                  <span className="font-bold text-action">CC0</span>
                </div>
              </div>

              <div className="mt-6">
                <TextureDownload id={id} name={name} />
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.08] text-xs text-fg-secondary space-y-1">
                <p>
                  Powered by{" "}
                  <a
                    href={polyHavenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-action hover:underline"
                  >
                    Poly Haven
                  </a>
                </p>
                <p>Sketch shaper is not affiliated with Poly Haven.</p>
              </div>
            </div>

            <InFeedAd className="mt-5" />
          </div>

          <div className="lg:col-span-8 flex flex-col gap-5">
            <div className={`${card} space-y-3.5`}>
              <p className="text-sm text-fg-secondary leading-relaxed">{describeTexture(texture)}</p>
            </div>

            <div className={`${card} space-y-3.5`}>
              <h2 className="text-xs font-mono uppercase tracking-wider text-action font-semibold">
                How to use it in SketchUp
              </h2>
              <ol className="list-decimal pl-5 space-y-2 text-sm text-fg-secondary leading-relaxed">
                <li>Unzip the download.</li>
                <li>
                  In SketchUp, open the Materials panel, create a new material and load the color map (usually
                  with _diff in its name) as its texture.
                </li>
                <li>Set the material width to the real size shown on this page{size ? ` (${size})` : ""}.</li>
                <li>Apply the material to your model.</li>
                <li>
                  For V-Ray, Enscape and other renderers, add the normal (nor_gl), roughness, AO and displacement
                  maps in the material editor.
                </li>
              </ol>
            </div>
          </div>
        </div>

        <ResponsiveBannerAd />

        {similar.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-fg">Similar textures</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              {similar.map((item) => (
                <TextureCard key={item.id} texture={item} href={texturePath(category, sub, item)} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
