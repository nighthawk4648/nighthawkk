"use client";

import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import AccessBadge from "@/components/Shared/AccessBadge";
import { formatAssetSize } from "@/utils/formatAssetSize";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { keepCardImage } from "@/utils/cardImage";

export default function AssetCard({ asset, href, index }) {
  // Poly Haven textures carry their own size text, address and CDN thumbnail
  const formattedSize = asset.source ? asset.size : formatAssetSize(asset);

  return (
    // The canvas/40 layer over the card colour is the dark look the picture area used to have, now on the whole card
    <article
      onClickCapture={(e) => keepCardImage(asset.id, e.currentTarget.querySelector("img")?.currentSrc)}
      className="bg-surface/30 hover:bg-surface/50 bg-[linear-gradient(rgb(7_11_20/0.4),rgb(7_11_20/0.4))] border border-hairline hover:border-hairline-strong rounded-tile overflow-hidden flex flex-col group transition-[background-color,border-color,box-shadow,transform] duration-300 hover:shadow-raise hover:-translate-y-0.5 relative"
    >
      {/* Top 4:3 Image Stage */}
      <Link
        href={href}
        prefetch={asset.source ? false : undefined}
        className="aspect-[4/3] flex-1 w-full overflow-hidden relative flex items-center justify-center"
      >
        {asset.thumbnail ? (
          <ViewTransition name={`asset-img-${asset.id}`} share="morph" default="none">
            {/* Plain img: loads straight from the Poly Haven CDN and keeps our image optimizer out of it */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={asset.thumbnail}
              width={384}
              height={384}
              alt={asset.name}
              loading={index === 0 ? "eager" : "lazy"}
              className="absolute inset-0 w-full h-full object-contain p-3 group-hover:scale-[1.18] transition-transform duration-500 ease-out drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
            />
          </ViewTransition>
        ) : asset.cover ? (
          <ViewTransition name={`asset-img-${asset.id}`} share="morph" default="none">
            <div className="absolute inset-0">
              <Image
                src={getOriginalImageUrl(asset.cover)}
                alt={asset.cover_alt?.trim() || asset.name}
                fill
                priority={index === 0}
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 25vw"
                className="object-contain p-3 group-hover:scale-[1.18] transition-transform duration-500 ease-out drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)]"
              />
            </div>
          </ViewTransition>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-fg-muted font-mono text-xs">
            .SKP
          </div>
        )}

        <div className="absolute top-2 right-2 z-10 pointer-events-none">
          <AccessBadge accessType={asset.access_type} />
        </div>
      </Link>

      {/* Name (two lines kept, so every card is the same height), then subcategory and size */}
      <Link
        href={href}
        prefetch={asset.source ? false : undefined}
        className="block px-3 pb-3"
      >
        <h3
          className="text-xs leading-4 min-h-8 font-medium text-fg line-clamp-2 font-sans"
          title={asset.name}
        >
          {asset.name}
        </h3>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-fg-secondary">
          <span className="truncate">{asset.sub_category_name || "SketchUp Model"}</span>
          <span className="font-mono tabular-nums shrink-0">{formattedSize}</span>
        </div>
      </Link>
    </article>
  );
}
