"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import RichText, { SiteLink } from "@/components/Shared/RichText";
import { pictureSrc } from "@/utils/imageUrl";
import { isLink, plainText, richParagraphs } from "@/utils/richText";
import { sendEvent } from "@/utils/siteEvents";

// The darkening under the words: light, medium, strong
const SHADES = {
  light: "from-canvas/[0.62] via-canvas/[0.08] to-transparent",
  medium: "from-canvas/90 via-canvas/25 to-transparent",
  strong: "from-canvas/95 via-canvas/[0.55] to-canvas/30",
};
const BUTTON_COLORS = { green: "#4fdb86", white: "#f7faf4", gold: "#e8c96a" };
const ARROWS = [
  { dir: -1, label: "Previous photo", Icon: FiChevronLeft, side: "left-2 sm:left-5" },
  { dir: 1, label: "Next photo", Icon: FiChevronRight, side: "right-2 sm:right-5" },
];

const watch = (target, type) => (onChange) => {
  target().addEventListener(type, onChange);
  return () => target().removeEventListener(type, onChange);
};
const watchLoad = watch(() => window, "load");
const watchTab = watch(() => document, "visibilitychange");

const hasButton = (slide) => Boolean(slide.button_text) && isLink(slide.button_link);

// The homepage photos, one at a time. `test`: the panel's unsaved draft, which counts nothing
export default function HeroSlider({ settings, slides, test }) {
  const count = slides.length;
  const seconds = settings.seconds || 6;
  // dir says which way the photos move: 1 forward, -1 back
  const [view, setView] = useState({ at: 0, from: null, dir: 1 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const hidden = useSyncExternalStore(watchTab, () => document.hidden, () => false);
  const loaded = useSyncExternalStore(watchLoad, () => document.readyState === "complete", () => false);
  const startX = useRef(null);
  const at = Math.min(view.at, count - 1);

  const go = (to, dir) => setView((v) => (to === v.at ? v : { at: to, from: v.at, dir }));
  const step = (dir) => go((at + dir + count) % count, dir);

  // Every change starts the time again
  useEffect(() => {
    if (count < 2 || hovered || focused || hidden) return;
    const timer = setTimeout(() => setView((v) => ({ at: (v.at + 1) % count, from: v.at, dir: 1 })), seconds * 1000);
    return () => clearTimeout(timer);
  }, [view.at, count, hovered, focused, hidden, seconds]);

  // In the DOM: this photo, the one leaving, and after the page has loaded the next one, so it does not come in empty.
  // Kept in the slides' order, because a moved element would start its animation again
  const next = loaded && count > 1 ? (at + 1) % count : null;
  const layers = [...new Set([at, view.from, next])].filter((i) => i !== null && i < count).sort((a, b) => a - b);
  const fade = settings.movement === "fade";
  const layerClass = (i) => {
    if (i === at) return `z-[2] ${view.from === null ? "" : fade ? "hero-fade" : "hero-in"}`;
    if (i === view.from) return `z-[1] ${fade ? "" : "hero-out"}`;
    return "invisible";
  };

  const current = slides[at];
  // On phones the dots move up when the words sit where they would be
  const dotsUp = current.place !== "middle" && Boolean(plainText(current.title) || current.logo || hasButton(current));

  return (
    <div
      className="aspect-[16/10] sm:aspect-[16/9] lg:aspect-[16/10] min-h-[220px] sm:min-h-[440px] lg:min-h-[490px] w-full rounded-panel overflow-hidden border border-line bg-surface relative isolate group touch-pan-y"
      style={{ "--shift": `${view.dir * 100}%` }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHovered(false)}
      // Keyboard focus only: a clicked dot keeps the focus, and must not stop the slider for good
      onFocus={(e) => e.target.matches(":focus-visible") && setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}
      onTouchStart={(e) => (startX.current = e.targetTouches[0].clientX)}
      onTouchEnd={(e) => {
        const distance = startX.current === null ? 0 : startX.current - e.changedTouches[0].clientX;
        startX.current = null;
        if (count > 1 && Math.abs(distance) > 45) step(distance > 0 ? 1 : -1);
      }}
    >
      {layers.map((i) => (
        <div
          key={i}
          className={`absolute inset-0 overflow-hidden ${layerClass(i)}`}
          inert={i !== at}
          onAnimationEnd={i === at ? (e) => e.target === e.currentTarget && setView((v) => ({ ...v, from: null })) : undefined}
        >
          <Slide slide={slides[i]} shade={settings.shade} first={i === 0} test={test} />
        </div>
      ))}

      {count > 1 &&
        settings.arrows &&
        ARROWS.map(({ dir, label, Icon, side }) => (
          <button
            key={dir}
            type="button"
            onClick={() => step(dir)}
            aria-label={label}
            className={`absolute top-1/2 -translate-y-1/2 z-10 ${side} flex h-8 w-8 sm:h-11 sm:w-11 items-center justify-center rounded-full bg-surface/[0.72] hover:bg-surface/95 border border-hairline text-fg cursor-pointer`}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
          </button>
        ))}

      {/* Carousel Pagination Indicator Dots (Thumb accessible) */}
      {count > 1 && (
        <div className={`absolute right-4 sm:top-6 sm:right-6 sm:bottom-auto flex max-w-[calc(100%-2rem)] flex-wrap justify-end items-center gap-2 glass-panel px-3 py-1.5 rounded-full z-10 ${dotsUp ? "top-3.5" : "bottom-4"}`}>
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => go(idx, idx > at ? 1 : -1)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`rounded-full transition-all cursor-pointer ${
                idx === at ? "w-4 h-2 bg-action" : "w-2 h-2 bg-fg-secondary/50 hover:bg-fg-secondary"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// One photo with its darkening and, over it, logo, title and button: in the middle or at the bottom left
function Slide({ slide, shade, first, test }) {
  const src = pictureSrc(slide.image);
  const logo = slide.logo ? pictureSrc(slide.logo) : null;
  const title = plainText(slide.title) ? richParagraphs(slide.title)[0] : null;
  const button = hasButton(slide);
  const middle = slide.place === "middle";

  return (
    <>
      <Image
        src={src}
        alt={slide.name || "Curated scene"}
        fill
        priority={first}
        fetchPriority={first ? "high" : undefined}
        loading="eager"
        unoptimized={src.startsWith("blob:")}
        sizes="(max-width: 1024px) 100vw, 60vw"
        style={{ objectPosition: `${slide.focus_x ?? 50}% ${slide.focus_y ?? 50}%` }}
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />

      <div className={`absolute inset-0 bg-gradient-to-t pointer-events-none ${SHADES[shade] || SHADES.medium}`} />

      {(logo || title || button) && (
        <div
          className={
            middle
              ? "absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-6 text-center"
              : "absolute inset-x-4 bottom-4 sm:inset-x-8 sm:bottom-8 flex flex-col items-start gap-2.5 sm:gap-4"
          }
        >
          {logo && (
            <div className={middle ? "mb-2 sm:mb-3 drop-shadow-[0_8px_24px_rgba(0,0,0,0.85)]" : "drop-shadow-[0_4px_12px_rgba(0,0,0,0.7)]"}>
              <Image
                src={logo}
                alt={slide.name ? `${slide.name} logo` : "Collection logo"}
                width={320}
                height={80}
                unoptimized={logo.startsWith("blob:")}
                className={`w-auto object-contain max-w-[220px] sm:max-w-[340px] ${middle ? "h-12 sm:h-20 lg:h-24" : "h-8 sm:h-14"}`}
              />
            </div>
          )}
          {title && (
            <h3
              className={`font-sans font-semibold tracking-tight text-white text-balance [overflow-wrap:anywhere] drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] ${
                middle ? "max-w-[80%] text-lg sm:text-2xl lg:text-3xl" : "pr-2 sm:pr-0 text-lg sm:text-3xl leading-[1.15] sm:leading-[1.15]"
              }`}
            >
              <RichText pieces={title} />
            </h3>
          )}
          {button && (
            <SiteLink
              href={slide.button_link}
              onClick={() => !test && slide.id != null && sendEvent({ type: "slide", id: slide.id })}
              style={{ backgroundColor: BUTTON_COLORS[slide.button_color] || BUTTON_COLORS.green }}
              className={`inline-flex h-9 sm:h-11 items-center rounded-full px-4 sm:px-[22px] text-[13px] sm:text-[15px] font-semibold text-canvas hover:brightness-[1.08] ${middle ? "mt-3 sm:mt-5" : ""}`}
            >
              {slide.button_text}
            </SiteLink>
          )}
        </div>
      )}
    </>
  );
}
