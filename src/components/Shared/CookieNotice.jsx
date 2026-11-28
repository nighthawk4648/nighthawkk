"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const KEY = "ss_notice_ok";

// Worldwide notice about cookies, data and our Terms. Google's own consent message (AdSense) handles the EU/UK.
// Shown until "OK, got it"; below every popup (z-40) so it never covers the sign-in window or the ad-block wall.
export default function CookieNotice() {
  const [open, setOpen] = useState(false);

  // Only after mounting: the server can't know, and blocked storage just shows it again next time
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) !== "1") setOpen(true); // eslint-disable-line react-hooks/set-state-in-effect
    } catch {
      setOpen(true);
    }
  }, []);

  if (!open) return null;

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* blocked storage: hide for this visit only */
    }
    setOpen(false);
  };

  return (
    <div role="region" aria-label="Cookies and privacy" className="fixed inset-x-0 bottom-0 z-40 p-4 sm:p-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 rounded-xl border border-line bg-surface/95 p-4 text-fg shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:gap-6">
        <p className="text-xs leading-relaxed text-fg-secondary sm:text-sm">
          We use cookies and some personal data to run Sketch shaper, show ads and send you updates you agree to. By using
          this site you agree to our{" "}
          <Link href="/terms-and-conditions" className="text-action hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="text-action hover:underline">Privacy Policy</Link>.
        </p>
        <button
          type="button"
          onClick={close}
          className="shrink-0 cursor-pointer rounded-full bg-action px-5 py-2 text-sm font-semibold text-canvas transition-colors hover:bg-action-hover"
        >
          OK, got it
        </button>
      </div>
    </div>
  );
}
