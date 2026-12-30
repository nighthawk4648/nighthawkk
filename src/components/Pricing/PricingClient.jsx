"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiCheck } from "react-icons/fi";
import { useAuth } from "@/contexts/AuthContext";
import { useHydrated } from "@/hooks/useHydrated";
import { useOffer } from "@/hooks/useOffer";
import { authRequest, startCheckout } from "@/utils/authApi";
import { hasLivePolar, isAdFree, polarProblem } from "@/utils/membership";
import { PLANS, halfPrice, nextCheckDelay, yearlyPrice, yearlyFullPrice } from "@/utils/pricing";
import { sendEvent } from "@/utils/siteEvents";
import ManageBillingButton from "./ManageBillingButton";

const planButton = (popular) =>
  `mt-6 w-full rounded-full px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
    popular ? "bg-action text-canvas hover:bg-action-hover" : "bg-tint-3 text-fg hover:bg-tint-4"
  }`;

export default function PricingClient() {
  const { user, loading, setUser, openAuth } = useAuth();
  const hydrated = useHydrated();
  const [yearly, setYearly] = useState(false);
  const [busyPlan, setBusyPlan] = useState(null);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false); // still not active after the whole waiting time
  const [round, setRound] = useState(0); // "Check again" starts a new round of asking
  const paid = hydrated && new URLSearchParams(window.location.search).get("checkout") === "success"; // Polar sent the visitor back here after paying
  const period = yearly ? "yearly" : "monthly";
  const live = hasLivePolar(user);
  const problem = polarProblem(user); // a failed payment is fixed in billing, never by paying a second time
  const offer = useOffer() && !live && !problem; // only for someone who can subscribe here
  const toggle = (active) =>
    `px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
      active ? "bg-action text-canvas" : "text-fg-secondary hover:text-fg"
    }`;

  // A signed-in member saw the prices: once per visit to the page
  const sentPrices = useRef(false);
  useEffect(() => {
    if (loading || !user || sentPrices.current) return;
    sentPrices.current = true;
    sendEvent({ type: "prices" });
  }, [loading, user]);

  // Polar tells our server about the payment a moment after the visitor returns, so ask again until it shows
  useEffect(() => {
    if (!paid || live) return;
    const started = Date.now();
    let stopped = false;
    let timer;
    const check = async () => {
      const res = await authRequest("/me", { method: "GET" });
      if (stopped) return;
      if (res.data?.user) setUser(res.data.user);
      const delay = nextCheckDelay(Date.now() - started);
      if (delay === null) setSlow(true);
      else timer = setTimeout(check, delay);
    };
    timer = setTimeout(check, nextCheckDelay(0));
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [paid, live, round, setUser]);

  const checkAgain = () => {
    setSlow(false);
    setRound((r) => r + 1);
  };

  const subscribe = async (plan) => {
    if (!user) return openAuth("signup"); // an account first, then the payment
    setError("");
    setBusyPlan(plan.id);
    const res = await startCheckout(plan.id, period);
    if (res.ok && res.data?.url) return window.location.assign(res.data.url);
    setBusyPlan(null);
    setError(res.message || "Could not start the payment. Please try again.");
  };

  return (
    <div className="relative min-h-screen w-full text-fg">
      <div className="w-full px-4 md:px-[0.5in] py-8 sm:py-12">
        <nav className="mb-6 flex items-center gap-2 font-mono text-xs text-fg-secondary">
          <Link href="/" className="hover:text-action transition-colors">
            Home
          </Link>
          <span>/</span>
          <span className="text-fg">Pricing</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-[-0.03em] font-sans text-center">
          Unlock Sketch shaper with these plans.
        </h1>
        {offer && <p className="mt-4 text-center text-base font-semibold text-pro">New year offer: 50% off every plan.</p>}

        {paid && (
          <div role="status" className="mx-auto mt-6 max-w-xl rounded-tile border border-action bg-black/20 px-4 py-3 text-center text-sm">
            {live ? (
              <>
                You&apos;re all set. Your membership is active.
                {user.team?.role === "owner" && (
                  <>
                    {" "}
                    <Link href="/account#team" className="text-action hover:underline">Add your team</Link>
                  </>
                )}
              </>
            ) : slow ? (
              <>
                This is taking longer than usual. Your payment is safe and your membership will appear shortly. You
                can check again, or contact us if it doesn&apos;t show within a few minutes.
                <button
                  type="button"
                  onClick={checkAgain}
                  className="mx-auto mt-3 block rounded-full bg-action px-4 py-1.5 text-xs font-semibold text-canvas hover:bg-action-hover"
                >
                  Check again
                </button>
              </>
            ) : (
              "Payment received. Activating your membership…"
            )}
          </div>
        )}
        {problem && !paid && (
          <p role="alert" className="mx-auto mt-6 max-w-xl text-center text-sm text-fg-secondary">
            Your last payment didn&apos;t go through. Update your card in Manage billing and your plan continues.
          </p>
        )}
        {user && isAdFree(user) && !live && !paid && (
          <p className="mx-auto mt-6 max-w-xl text-center text-sm text-fg-secondary">
            You already have access through{" "}
            {user.proSource === "manual" ? "a membership set by us" : "your membership"}. Subscribing
            here as well would charge you twice.
          </p>
        )}

        <div className="mx-auto mt-6 flex w-fit items-center gap-1 rounded-full border border-line bg-surface p-1">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)} className={toggle(!yearly)}>
            Monthly
          </button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)} className={toggle(yearly)}>
            Yearly &middot; 2 months free
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
          {PLANS.map((plan) => {
            const popular = plan.popular;
            const samePlan = live && user.polar.plan === plan.id;
            const price = yearly ? yearlyPrice(plan.monthly) : plan.monthly;
            const oldPrice = offer ? price : yearly && yearlyFullPrice(plan.monthly);
            const current = samePlan && user.polar.period === period;
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-tile border bg-black/20 p-6 backdrop-blur-md transition-all ${
                  popular
                    ? "border-action shadow-glow md:-translate-y-2"
                    : "border-hairline"
                }`}
              >
                {popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-action px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-canvas">
                    Most popular
                  </span>
                )}
                <h2 className="text-lg font-semibold">{plan.name}</h2>
                <div className="mt-4 flex items-baseline gap-2">
                  {oldPrice && (
                    <s className="text-sm text-fg-secondary" aria-label={`Regular price $${oldPrice}`}>
                      ${oldPrice}
                    </s>
                  )}
                  <span className="text-4xl font-semibold tracking-tight">
                    ${offer ? halfPrice(price) : price}
                  </span>
                  <span className="text-sm text-fg-secondary">/ {yearly ? "year" : "month"}</span>
                </div>
                <ul className="mt-5 flex-1 space-y-2 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <FiCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-action" />
                      {feature}
                    </li>
                  ))}
                </ul>
                {live && current ? (
                  <button type="button" disabled className={planButton(popular)}>
                    Current plan
                  </button>
                ) : live || problem ? (
                  <ManageBillingButton className={planButton(popular)}>
                    {samePlan ? `Switch to ${period}` : "Manage billing"}
                  </ManageBillingButton>
                ) : (
                  <button
                    type="button"
                    onClick={() => subscribe(plan)}
                    disabled={loading || busyPlan !== null}
                    className={planButton(popular)}
                  >
                    {busyPlan === plan.id ? "Opening payment…" : "Subscribe"}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="mt-6 text-center text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
