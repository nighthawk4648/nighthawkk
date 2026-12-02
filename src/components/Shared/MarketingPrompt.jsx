"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { authRequest } from "@/utils/authApi";
import { WALL_FREE_PATHS } from "@/utils/adBlock";

// One-time email question for signed-in visitors who were never asked. They must pick an answer: no close, Escape or backdrop click.
// Sits at z-50, below the ad-block wall (z-60) and the sign-in popup.
export default function MarketingPrompt() {
  const { user, loading, setUser, authModal } = useAuth();
  const pathname = usePathname();
  const [saving, setSaving] = useState(false);
  const [skipped, setSkipped] = useState(false); // after an error: hidden for this page view only

  const onFreePath = WALL_FREE_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (loading || !user || user.marketingAsked !== false || onFreePath || authModal.open || skipped) return null;

  const answer = async (optIn) => {
    setSaving(true);
    const res = await authRequest("/marketing", { body: { optIn } });
    if (res.ok && res.data?.user) setUser(res.data.user);
    else setSkipped(true);
    setSaving(false);
  };

  const button = "cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-canvas/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="marketing-title"
        className="my-auto w-full max-w-md rounded-panel border border-line bg-surface/95 p-6 text-fg shadow-float backdrop-blur-2xl sm:p-10"
      >
        <h2 id="marketing-title" className="text-xl font-bold">Stay in the loop?</h2>
        <p className="mt-3 text-sm leading-relaxed text-fg-secondary">
          Get new models, news and offers by email. You can unsubscribe anytime.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            disabled={saving}
            onClick={() => answer(true)}
            className={`${button} bg-action text-canvas hover:bg-action-hover`}
          >
            Yes, send me updates
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => answer(false)}
            className={`${button} border border-line bg-surface-raised text-fg-secondary hover:text-fg`}
          >
            No thanks
          </button>
        </div>
      </div>
    </div>
  );
}
