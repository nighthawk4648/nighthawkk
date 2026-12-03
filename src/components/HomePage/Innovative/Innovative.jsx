import Image from "next/image";
import React from "react";
import { getOriginalImageUrl } from "@/utils/imageUrl";

// Admin content often holds just "-" or "--" as a placeholder; treat it as empty.
const clean = (s) => (/^[\s\-–—]*$/.test(s ?? "") ? "" : s);

const Innovative = ({ innovatives = [] }) => {
  if (!innovatives || innovatives.length === 0) {
    return null;
  }

  return (
    <section className="w-full px-4 md:px-[0.5in] py-4 sm:py-8 lg:py-12 space-y-4 sm:space-y-8">
      {innovatives.map((innovative, index) => {
        const bgUrl = innovative?.bgImg
          ? getOriginalImageUrl(innovative.bgImg)
          : null;

        const blurb = clean(innovative?.short_description) || clean(innovative?.description);

        return (
          <div
            key={innovative?.id ?? index}
            className="relative w-full min-h-[160px] sm:min-h-[300px] lg:min-h-[360px] rounded-panel overflow-hidden border border-line bg-surface flex flex-col justify-center items-center text-center p-4 sm:p-8 lg:p-12 group"
          >
            {/* Background Image */}
            {bgUrl && (
              <Image
                src={bgUrl}
                alt={innovative?.title || "Sketch shaper Highlight"}
                fill
                sizes="100vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                priority={index === 0}
              />
            )}

            {/* Dark CAD Viewport Gradient Wash */}
            <div className="absolute inset-0 bg-gradient-to-t from-canvas/95 via-canvas/60 to-canvas/30 z-10" />

            {/* Centered Content */}
            <div className="relative z-20 max-w-2xl mx-auto flex flex-col items-center">
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-fg font-sans mb-1.5 sm:mb-3">
                {innovative?.title || "Sketch shaper"}
              </h2>

              {blurb && (
                <p className="text-xs sm:text-sm lg:text-base text-fg-secondary leading-relaxed font-sans max-w-xl line-clamp-3 sm:line-clamp-none">
                  {blurb}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
};

export default Innovative;
