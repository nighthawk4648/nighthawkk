"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { WALL_FREE_PATHS } from "@/utils/adBlock";

// Temporary announcement (extension 1.8). A new announcement gets a new key, so everyone sees it once again.
// shortcut: hard-coded image and link; move to the admin panel if announcements become regular.
const KEY = "ss_promo_extension_1_8";
const DELAY_MS = 4000;
const SKIP_PATHS = [...WALL_FREE_PATHS, "/extension", "/account"];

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

  const skipPage = SKIP_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  // Never on top of the sign-in window or the one-time email question
  const otherPopup = authModal.open || (user && user.marketingAsked === false);

  useEffect(() => {
    if (loading || skipPage || otherPopup || seen()) return;
    const timer = setTimeout(() => setOpen(true), DELAY_MS);
    return () => clearTimeout(timer);
  }, [loading, skipPage, otherPopup]);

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

  if (!open || skipPage || otherPopup) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-md" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sketch shaper Extension 1.8"
        className="relative w-full max-w-[480px]"
        onClick={(e) => e.stopPropagation()}
      >
        <Link href="/extension" onClick={close} className="block overflow-hidden rounded-panel border border-line shadow-float">
          <Image
            src="/assets/promo/extension-1.8.webp"
            alt="New: Sketch shaper Extension 1.8. Sign in and download in one click, PRO models right inside SketchUp, automatic updates. Download now."
            width={1080}
            height={1080}
            sizes="(max-width: 520px) 92vw, 480px"
            priority
          />
        </Link>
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
