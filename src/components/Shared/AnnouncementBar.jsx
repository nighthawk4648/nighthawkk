"use client";

import { useEffect } from "react";
import { FiX } from "react-icons/fi";
import { SiteLink } from "@/components/Shared/RichText";
import { useAuth } from "@/contexts/AuthContext";
import { useHydrated } from "@/hooks/useHydrated";
import { barColors, daysLeft, utcDay } from "@/utils/announcementBar";
import { audienceFits } from "@/utils/popupRules";
import { isLink } from "@/utils/richText";
import { barFor, closeBar, showNewRound } from "@/utils/siteInfo";

// Thin bar above the menu, written in the panel. `today` is the server's, so the first paint and hydration agree.
export default function AnnouncementBar({ bar, today }) {
  const { user, loading } = useAuth();
  const hydrated = useHydrated();
  useEffect(() => {
    if (bar) showNewRound(bar.round);
  }, [bar]);

  const day = hydrated ? utcDay() : today;
  const kind = barFor(bar, { member: !audienceFits("free", user), today: day });
  if (!kind) return null;

  const { bg, text, strong } = barColors(bar);
  const days = bar.show_days ? daysLeft(bar.last_day, day) : "";
  // Until the server says who this is, both texts are there and globals.css shows one of them
  const both = loading && kind === "full" && bar.who === "free" && Boolean(bar.pro_text);
  // For globals.css, which hides these before the first paint
  const hide = `${bar.can_close ? " bar-can-close" : ""}${bar.who === "free" && !bar.pro_text ? " bar-not-for-members" : ""}`;

  return (
    <div
      className={`site-bar relative mb-4 flex min-h-10 flex-wrap items-center justify-center gap-x-3 border-b py-2 text-center text-[13px] sm:text-sm ${bar.can_close ? "px-10 sm:px-12" : "px-4"}${hide}`}
      style={{ background: bg, color: text, borderColor: `color-mix(in srgb, ${text} 16%, ${bg})` }}
    >
      {(kind === "member" || both) && (
        <b className={`font-semibold${both ? " bar-member" : ""}`} style={{ color: strong }}>{bar.pro_text}</b>
      )}
      {kind === "full" && (
        <div className={`contents${both ? " bar-visitor" : ""}`}>
          <span>
            <b className="font-semibold" style={{ color: strong }}>{bar.strong}</b> {bar.text}
          </span>
          {days && <span className="whitespace-nowrap tabular-nums opacity-80">{days}</span>}
          {bar.link_text && isLink(bar.link) && (
            // Stretched over the bar, so all of it is clickable
            <SiteLink href={bar.link} className="whitespace-nowrap font-semibold underline underline-offset-4 after:absolute after:inset-0">
              {bar.link_text}
            </SiteLink>
          )}
          {bar.can_close && (
            <button
              type="button"
              aria-label="Close the announcement"
              onClick={() => closeBar(bar.round)}
              className="absolute right-1 top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-control opacity-75 hover:opacity-100 sm:right-2"
            >
              <FiX aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
