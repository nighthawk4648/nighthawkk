"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import useSWR from "swr";
import RichText, { SiteLink } from "@/components/Shared/RichText";
import TestBar from "@/components/Shared/TestBar";
import { useAuth } from "@/contexts/AuthContext";
import { fetcher, once, url } from "@/hooks/useLiveNumbers";
import { useTryDraft } from "@/hooks/useTryDraft";
import { pictureSrc } from "@/utils/imageUrl";
import { popupColors } from "@/utils/popupColors";
import { audienceFits, openNow, pageFits, remember } from "@/utils/popupRules";
import { isLink, plainText, richParagraphs } from "@/utils/richText";
import { sendEvent } from "@/utils/siteEvents";
import { tryKind } from "@/utils/tryDraft";

const POPUP_URL = url("popup");

// Widths, title sizes and text sizes for small, medium, large
const SIZE_STEP = { small: 0, medium: 1, large: 2 };
const WIDTHS = {
  middle: { top: [380, 480, 580], side: [600, 720, 840], only: [380, 520, 680] },
  corner: { top: [280, 340, 400], side: [440, 520, 600], only: [280, 360, 440] },
};
const TITLE_SIZES = {
  middle: { top: [30, 40, 48], side: [28, 36, 42] },
  corner: { top: [22, 26, 32], side: [22, 26, 30] },
};
const TEXT_SIZES = { middle: [14, 14, 16], corner: [13, 14, 14] };

// The advert set up in the panel, asked fresh once per page load. utils/popupRules.js says when it may open.
export default function PromoPopup() {
  const { user, loading, authModal } = useAuth();
  const pathname = usePathname();
  const popup = useSWR(POPUP_URL, fetcher, once).data?.data;
  const draft = useTryDraft("popup"); // in the panel's test window: its unsaved pop-up
  const [open, setOpen] = useState(null); // null until it has opened on this page load
  const [closedDraft, setClosedDraft] = useState(null);

  // Never on top of the sign-in window or the one-time email question
  const otherPopup = authModal.open || (user && user.marketingAsked === false);
  const allowed =
    Boolean(popup) && !loading && !otherPopup && audienceFits(popup.audience, user) && pageFits(popup.pages, pathname);

  useEffect(() => {
    // A test window shows only what the panel sends, and writes nothing down
    if (!allowed || open !== null || tryKind(window.location.search, window.opener)) return;
    const timer = setTimeout(() => {
      if (!openNow(popup)) return;
      setOpen(true);
      sendEvent({ type: "popup", what: "shown", round: popup.round });
    }, popup.delay * 1000);
    return () => clearTimeout(timer);
  }, [allowed, open, popup]);

  if (draft) {
    return (
      <>
        {draft !== closedDraft && <PopupWindow popup={draft} onClose={() => setClosedDraft(draft)} />}
        <TestBar />
      </>
    );
  }

  if (!open || !allowed) return null;

  // what: "closed" (the x, Escape, the background) or "clicked" (any link in it)
  const close = (what) => {
    setOpen(false);
    if (what === "clicked") remember({ round: popup.round, at: Date.now(), clicked: true });
    sendEvent({ type: "popup", what, round: popup.round });
  };

  return <PopupWindow popup={popup} onClose={close} />;
}

// The pop-up as drawn: in the middle over a dimmed page, or small in the corner of a page that stays usable
function PopupWindow({ popup, onClose }) {
  const card = useRef(null);
  const [drawn, setDrawn] = useState(false);
  const corner = popup.place === "corner";
  const place = corner ? "corner" : "middle";
  const step = SIZE_STEP[popup.size] ?? 1;
  const picture = popup.image ? pictureSrc(popup.image) : null;
  const only = popup.layout === "only";
  const side = popup.layout === "side" && Boolean(picture); // without a picture it looks like "top"
  const layout = only ? "only" : side ? "side" : "top";
  const width = WIDTHS[place][layout][step];
  const colors = popupColors(popup);
  const link = isLink(popup.button_link) ? popup.button_link : null;
  const title = !only && plainText(popup.title) ? richParagraphs(popup.title, colors.bg)[0] : null;
  const text = !only && plainText(popup.text) ? richParagraphs(popup.text, colors.bg) : null;
  const clicked = () => onClose("clicked");

  // The middle one takes the focus and gives it back; the corner one leaves it where it is
  useEffect(() => {
    if (corner) return;
    const before = document.activeElement;
    card.current.focus();
    return () => before?.focus?.({ preventScroll: true });
  }, [corner]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose("closed");
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const image = picture && {
    src: picture,
    unoptimized: picture.startsWith("blob:"),
    loading: "eager",
    sizes: `(max-width: 639px) 100vw, ${width}px`,
  };

  let pictureBox = null;
  if (image && only) {
    // Its own shape, known once loaded: the card stays unseen until then, so it does not jump
    const whole = (
      <Image
        {...image}
        alt={popup.alt || ""}
        width={width}
        height={Math.round((width * 580) / 960)}
        style={{ width: "100%", height: "auto" }}
        onLoad={() => setDrawn(true)}
        onError={() => setDrawn(true)}
      />
    );
    pictureBox = link ? (
      <SiteLink href={link} onClick={clicked} aria-label={popup.alt ? undefined : "Offer"} className="block focus-visible:-outline-offset-2">
        {whole}
      </SiteLink>
    ) : (
      whole
    );
  } else if (image) {
    const shape = side
      ? `${corner ? "aspect-[960/420]" : "aspect-[960/580]"} sm:aspect-auto sm:h-full sm:min-h-[calc(var(--w)*0.5)]`
      : corner
        ? "aspect-[960/420] sm:aspect-[960/580]"
        : "aspect-[960/580]";
    pictureBox = (
      <div className={`relative w-full ${shape}`}>
        <Image {...image} alt={popup.alt || ""} fill className="object-cover" />
      </div>
    );
  }

  const padding = !picture
    ? `px-6 pb-6 pt-12 ${corner ? "sm:px-5 sm:pb-5" : "sm:px-7 sm:pb-7"}` // the x sits above the words
    : side
      ? `p-6 sm:self-center ${corner ? "sm:px-5 sm:pb-5 sm:pt-11" : "sm:px-8 sm:pb-8 sm:pt-10"}`
      : `px-6 pb-6 pt-5 ${corner ? "sm:p-5" : "sm:px-7 sm:pb-7 sm:pt-6"}`;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${corner ? "pointer-events-none items-end justify-end p-3 sm:p-6" : "items-center justify-center bg-canvas/80 p-4 backdrop-blur-md"}`}
      onClick={(e) => e.target === e.currentTarget && onClose("closed")}
    >
      <div
        ref={card}
        role="dialog"
        aria-modal={!corner}
        aria-label={(!only && plainText(popup.title)) || popup.alt || "Offer"}
        tabIndex={-1}
        className={`pointer-events-auto relative flex max-h-full flex-col overflow-hidden rounded-panel border bg-[color:var(--bg)] text-center text-[color:var(--tx)] shadow-float !outline-none ${image && only && !drawn ? "opacity-0" : ""}`}
        style={{
          "--w": `${width}px`,
          "--bg": colors.bg,
          "--tx": colors.text,
          "--soft": colors.soft,
          "--bn": colors.btn,
          "--bt": colors.buttonText,
          borderColor: colors.edge,
          width: `min(${width}px, 100%)`,
        }}
      >
        {/* What is too tall for a low screen scrolls in here, under the x */}
        <div className="min-h-0 overflow-y-auto overscroll-contain">
          <div className={side ? "sm:grid sm:grid-cols-[1fr_1.1fr] sm:text-left" : undefined}>
            {pictureBox}
            {!only && (
              <div className={padding}>
                {popup.small_line && <p className="text-sm leading-5 text-[color:var(--soft)]">{popup.small_line}</p>}
                {title && (
                  <h2
                    className="mt-1 font-semibold leading-[1.15] tracking-[-0.025em] text-balance [overflow-wrap:anywhere]"
                    style={{ fontSize: TITLE_SIZES[place][layout][step] }}
                  >
                    <RichText pieces={title} onLink={clicked} />
                  </h2>
                )}
                {text && (
                  <div
                    className="mt-3 leading-relaxed text-pretty text-[color:var(--soft)] [overflow-wrap:anywhere] [&_a]:text-[color:var(--tx)] [&_a]:underline [&_a]:underline-offset-[3px] [&_p+p]:mt-2 [&_strong]:font-semibold [&_strong]:text-[color:var(--tx)]"
                    style={{ fontSize: TEXT_SIZES[place][step] }}
                  >
                    {text.map((pieces, i) => (
                      <p key={i}>
                        <RichText pieces={pieces} onLink={clicked} />
                      </p>
                    ))}
                  </div>
                )}
                {popup.button_text && link && (
                  <SiteLink
                    href={link}
                    onClick={clicked}
                    className="mt-5 block rounded-full bg-[color:var(--bn)] px-4 py-3 text-center text-[15px] font-semibold text-[color:var(--bt)] transition hover:brightness-[1.08]"
                  >
                    {popup.button_text}
                  </SiteLink>
                )}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onClose("closed")}
          aria-label="Close"
          className="absolute right-2 top-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-canvas/80 text-lg text-fg transition-colors hover:bg-canvas"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
