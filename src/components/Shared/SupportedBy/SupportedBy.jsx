import React from "react";
import Image from "next/image";
import MovingRow from "./MovingRow";
import { SiteLink } from "@/components/Shared/RichText";
import { getOriginalImageUrl } from "@/utils/imageUrl";
import { isLink } from "@/utils/richText";
import { cardOf, movingRow } from "@/utils/supportedLook";

const CARDS = {
  dark: "border-line/60 bg-surface/25 backdrop-blur-md hover:bg-surface/60 hover:border-action/50 hover:shadow-glow",
  light: "border-fg bg-fg hover:bg-white",
  none: "border-transparent",
};
const CORNERS = ["top-2.5 left-2.5", "top-2.5 right-2.5", "bottom-2.5 left-2.5", "bottom-2.5 right-2.5"];

// `copy`: a repeat in the moving row, for the mouse only
const LogoCard = ({ logo, look, copy }) => {
  const card = cardOf(logo, look);
  const Tag = logo.url ? "a" : "div";
  const src = getOriginalImageUrl(logo.image);

  return (
    <Tag
      {...(logo.url && { href: logo.url, target: "_blank", rel: "noopener sponsored" })}
      title={logo.name}
      aria-hidden={copy || undefined}
      tabIndex={copy ? -1 : undefined}
      style={{ "--sup-zoom": logo.zoom / 100 }}
      className={`group/card sup-card relative flex items-center justify-center p-2 sm:px-6 sm:py-5 rounded-tile border transition-all duration-300 ${CARDS[card]}`}
    >
      {/* Blueprint CAD corner ticks (desktop only to keep mobile logo area clean) */}
      {look.ticks &&
        card !== "none" &&
        CORNERS.map((corner) => (
          <span
            key={corner}
            aria-hidden="true"
            className={`hidden sm:inline absolute ${corner} text-[11px] font-mono leading-none transition-colors pointer-events-none select-none ${
              card === "light" ? "text-fg-secondary" : "text-line group-hover/card:text-action/50"
            }`}
          >
            +
          </span>
        ))}

      <Image
        src={src}
        alt={logo.name}
        width={340}
        height={192}
        sizes="(min-width: 640px) 340px, 45vw"
        unoptimized={/\.svg$/i.test(src)}
        className={`sup-logo object-contain group-hover/card:scale-105 transition-all duration-300 ${
          card === "light" ? "" : "opacity-80 group-hover/card:opacity-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
        } ${look.colour === "grey" ? "grayscale group-hover/card:grayscale-0 group-focus-visible/card:grayscale-0" : ""}`}
      />
    </Tag>
  );
};

const SupportedBy = ({ section }) => {
  if (!section?.is_on) return null;
  const { title, text, button, look, logos = [] } = section;
  if (!title && !logos.length) return null;

  const left = look.align === "left";
  const moving = look.layout === "moving" && logos.length > 0;
  const action = button?.text && isLink(button.link) ? button : null;
  const { copies, seconds } = movingRow(logos.length, look);
  // Moving: two equal sets; only the first run of logos is read and reached
  const cards = (moving ? Array(copies * 2).fill(logos).flat() : logos).map((logo, i) => (
    <LogoCard key={i} logo={logo} look={look} copy={i >= logos.length} />
  ));

  return (
    <section
      id="community-partners"
      style={{ "--sup-cols": look.cols, "--sup-phone": look.phone }}
      // On phones the stop button needs its own room under the row
      className={`sup sup-${look.size} ${left ? "sup-left" : ""} w-full py-8 sm:py-20 lg:py-24 border-t border-line/60 bg-transparent text-fg relative overflow-hidden ${
        moving ? "max-sm:motion-safe:pb-14" : ""
      }`}
    >
      {/* Ambient soft radial glow to accentuate the background CAD grid lines and color gradient */}
      {look.glow && (
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[450px] bg-action/5 rounded-full blur-[140px] pointer-events-none -z-10"
          aria-hidden="true"
        />
      )}

      <div className="w-full max-w-7xl mx-auto px-4 md:px-[0.5in]">
        {/* Section Header */}
        {(title || text) && (
          <div
            className={`max-w-3xl [overflow-wrap:anywhere] ${left ? "text-left" : "mx-auto text-center"} ${
              logos.length || action ? "mb-6 sm:mb-12 lg:mb-16" : ""
            }`}
          >
            {title && (
              <h2 className="text-xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-fg font-sans">
                {title}
              </h2>
            )}

            {text && (
              <p
                className={`text-xs sm:text-base text-fg-secondary max-w-xl leading-relaxed font-sans ${left ? "" : "mx-auto"} ${
                  title ? "mt-2 sm:mt-3" : ""
                }`}
              >
                {text}
              </p>
            )}
          </div>
        )}

        {moving ? (
          <MovingRow seconds={seconds}>{cards}</MovingRow>
        ) : (
          logos.length > 0 && (
            <div className={`flex flex-wrap gap-[var(--sup-g)] w-full ${left ? "justify-start" : "justify-center"}`}>
              {cards}
            </div>
          )
        )}

        {action && (
          <div className={`flex mt-7 sm:mt-12 ${left ? "justify-start" : "justify-center"}`}>
            <SiteLink
              href={action.link}
              className="rounded-full border border-line bg-surface px-6 py-3 text-[15px] leading-5 font-medium text-fg hover:border-action"
            >
              {action.text}
            </SiteLink>
          </div>
        )}
      </div>
    </section>
  );
};

export default SupportedBy;
