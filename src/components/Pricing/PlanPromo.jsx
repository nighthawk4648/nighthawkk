"use client";

import { useState } from "react";
import { FiCheck } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext";
import { useOffer } from "@/hooks/useOffer";
import { startCheckout } from "@/utils/authApi";
import { isAdFree, polarProblem } from "@/utils/membership";
import { OFFER_MONTHS, PLANS, halfPrice } from "@/utils/pricing";
import ManageBillingButton from "./ManageBillingButton";

// Download-page plan box next to the top ad. Same plans and checkout as the Pricing page; hidden for members, like ads.
const btn =
  "w-full rounded-full bg-action px-4 py-2 text-sm font-semibold text-canvas transition-colors hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-60";

export default function PlanPromo() {
  const { user, loading, openAuth } = useAuth();
  const [planId, setPlanId] = useState("pro");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const plan = PLANS.find((p) => p.id === planId);
  const offer = useOffer() && !polarProblem(user);

  if (isAdFree(user)) return null;

  const subscribe = async () => {
    if (!user) return openAuth("signup"); // an account first, then the payment
    setError("");
    setBusy(true);
    const res = await startCheckout(plan.id, "monthly");
    if (res.ok && res.data?.url) return window.location.assign(res.data.url);
    setBusy(false);
    setError(res.message || "Could not start the payment. Please try again.");
  };

  return (
    <section
      aria-label="Sketch shaper plans"
      className="ad-slot flex flex-col rounded-tile border border-hairline bg-black/20 p-5 backdrop-blur-md text-fg"
    >
      <h2 className="text-base font-semibold text-center">
        {offer ? <>New year offer: <span className="text-pro">50% off</span></> : "Sketch shaper plans"}
      </h2>
      <div className="mt-4 grid grid-cols-3 gap-1 rounded-full border border-line bg-surface p-1">
        {PLANS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === planId}
            onClick={() => setPlanId(p.id)}
            className={`rounded-full py-1.5 text-sm font-semibold transition-colors ${
              p.id === planId ? "bg-action text-canvas" : "text-fg-secondary hover:text-fg"
            }`}
          >
            {`$${offer ? halfPrice(p.monthly) : p.monthly}`}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-xs text-fg-secondary">
        {plan.name} &middot; {offer ? `first ${OFFER_MONTHS} months, then $${plan.monthly} / month` : "per month"}
      </p>
      {/* Every list sits in the same cell, only the chosen one visible: the box keeps the tallest height at any width */}
      <div className="mt-4 grid">
        {PLANS.map((p) => (
          <ul key={p.id} className={`[grid-area:1/1] space-y-2 text-sm ${p.id === planId ? "" : "invisible"}`}>
            {p.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <FiCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-action" />
                {f}
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className="mt-auto pt-4">
        {polarProblem(user) ? (
          <ManageBillingButton className={btn}>Manage billing</ManageBillingButton>
        ) : (
          <button type="button" onClick={subscribe} disabled={loading || busy} className={btn}>
            {busy ? "Opening payment…" : "Subscribe"}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-center text-xs text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
