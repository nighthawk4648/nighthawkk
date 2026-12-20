"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useOffer } from "@/hooks/useOffer";
import { WALL_FREE_PATHS } from "@/utils/adBlock";
import { isAdFree, polarProblem } from "@/utils/membership";
import { OFFER_MONTHS, PLANS, halfPrice, yearlyPrice } from "@/utils/pricing";

// The new year sale, shown once to each person while the server says the sale is on.
// The next promotion gets a new key, so everyone sees it once again.
const KEY = "ss_promo_new_year_2027";
const PRO = PLANS.find((p) => p.id === "pro").monthly;
const DELAY_MS = 4000;
const SKIP_PATHS = [...WALL_FREE_PATHS, "/account"];

const seen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true; // blocked storage: we couldn't remember the close, so don't show it on every page
  }
};

export default function PromoPopup() {
  const { user, loading, authModal } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const offer = useOffer() && !isAdFree(user) && !polarProblem(user); // members already have a plan

  const skipPage = SKIP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  // Never on top of the sign-in window or the one-time email question
  const otherPopup = authModal.open || (user && user.marketingAsked === false);

  useEffect(() => {
    if (!offer || loading || skipPage || otherPopup || seen()) return;
    const timer = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [offer, loading, skipPage, otherPopup]);

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* blocked storage: closes for this page only */
    }
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !offer || skipPage || otherPopup) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-md" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-title"
        className="relative w-full max-w-[480px] overflow-hidden rounded-panel border border-line bg-surface text-center text-fg shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <Image src="/assets/promo/new-year.webp" alt="" width={960} height={580} sizes="(max-width: 520px) 92vw, 480px" priority />
        <div className="p-6 sm:p-7">
          <p className="text-sm text-fg-secondary">New year offer</p>
          <h2 id="promo-title" className="mt-1.5 whitespace-nowrap text-[clamp(1.6rem,8.6vw,2.5rem)] font-semibold leading-tight tracking-[-0.03em]">
            <span className="text-pro">50% off</span> every plan
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-fg-secondary">
            Get every PRO model for <s>${PRO}</s> <b className="text-fg">${halfPrice(PRO)} a month</b> for your first{" "}
            {OFFER_MONTHS} months, or <s>${yearlyPrice(PRO)}</s> <b className="text-fg">${halfPrice(yearlyPrice(PRO))}</b> for your
            first year.
          </p>
          <Link
            href="/pricing"
            onClick={close}
            className="mt-5 block rounded-full bg-action px-4 py-3 text-[15px] font-semibold text-canvas transition-colors hover:bg-action-hover"
          >
            See the plans
          </Link>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-2 top-2 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-canvas/80 text-lg text-fg transition-colors hover:bg-canvas"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
