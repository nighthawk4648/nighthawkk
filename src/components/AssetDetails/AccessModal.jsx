"use client";

import Link from "next/link";
import { patreonStartUrl, PATREON_MANAGE_URL } from "@/utils/authApi";
import ManageBillingButton from "@/components/Pricing/ManageBillingButton";

export default function AccessModal({ access, onClose }) {
  const { user, signOut, openAuth, isAuthenticated, isBlocked, isAdFreeOnly, upgradesOnPatreon, paymentProblem, freeLimit } = access;
  // Where to come back to after signing in
  const here = typeof window !== "undefined" ? window.location.pathname + window.location.search : "/";

  return (
    <div
      className="fixed inset-0 bg-canvas/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-surface/95 backdrop-blur-2xl border border-line rounded-panel p-6 sm:p-8 max-w-md w-full mx-4 shadow-float relative text-fg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-surface-raised hover:bg-surface text-fg-secondary hover:text-fg border border-line flex items-center justify-center transition-colors cursor-pointer text-sm font-mono z-10"
          aria-label="Close modal"
        >
          ✕
        </button>

        <div className="relative z-10 space-y-4">
          {!freeLimit && (
          <div className="inline-flex items-center gap-2 rounded-full border border-pro bg-pro px-3 py-1 font-mono text-xs text-canvas">
            <span>PRO Asset</span>
          </div>
          )}

          <h2 className="text-2xl font-semibold tracking-tight-h2 font-sans text-fg">
            {freeLimit ? "Sign in to keep downloading" : isBlocked ? "PRO access is paused" : isAdFreeOnly ? "Upgrade for PRO models" : paymentProblem ? "Payment problem" : isAuthenticated ? "Become a member" : "Sign in to download"}
          </h2>

          <p className="text-xs sm:text-sm text-fg-secondary leading-relaxed">
            {freeLimit
              ? "You've used your free download. Create a free Sketch shaper account or sign in to download more models. It's free."
              : isBlocked
              ? "PRO downloads are paused for your account. Please contact us and we will sort it out."
              : isAdFreeOnly
              ? `Your ${user.membershipTier || "Early Access"} plan removes ads. PRO models need the Sketch shaper PRO plan or higher.`
              : paymentProblem
              ? "Your last payment didn't go through. Update your card in Manage billing and PRO models unlock again."
              : isAuthenticated
              ? "Your account doesn't have PRO access yet. Choose a plan to unlock this model and every PRO model."
              : "PRO models are for our members. Sign in or create a free account, then choose a plan."}
          </p>

          {!isBlocked && !freeLimit && (
          <div className="rounded-tile border border-line bg-canvas/50 p-4 space-y-2.5">
            <h3 className="font-mono text-xs uppercase tracking-wide text-action font-semibold">
              What PRO Members Receive:
            </h3>
            <ul className="text-xs font-mono text-fg-secondary space-y-2">
              <li className="flex items-center gap-2">
                <span className="text-action font-bold">✓</span> Direct .SKP download for all PRO models
              </li>
              <li className="flex items-center gap-2">
                <span className="text-action font-bold">✓</span> PRO models directly in the SketchUp extension
              </li>
              <li className="flex items-center gap-2">
                <span className="text-action font-bold">✓</span> Ad-free browsing across Sketch shaper
              </li>
              <li className="flex items-center gap-2">
                <span className="text-action font-bold">✓</span> One model request per month for our library
              </li>
            </ul>
          </div>
          )}

          <div className="pt-2 flex flex-col space-y-2.5">
            {isBlocked ? (
              <Link
                href="/contact"
                onClick={onClose}
                className="w-full bg-action hover:bg-action-hover text-canvas font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all"
              >
                <span>Contact us</span>
              </Link>
            ) : isAuthenticated ? (
              <>
                {upgradesOnPatreon ? (
                  <a
                    href={PATREON_MANAGE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-member hover:bg-member-hover text-white font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all"
                  >
                    <span>Upgrade on Patreon</span>
                  </a>
                ) : paymentProblem ? (
                  <ManageBillingButton className="w-full bg-action hover:bg-action-hover text-canvas font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer" />
                ) : (
                  <Link
                    href="/pricing"
                    onClick={onClose}
                    className="w-full bg-action hover:bg-action-hover text-canvas font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all"
                  >
                    <span>See plans</span>
                  </Link>
                )}
                {/* Patreon only for patrons: someone who pays on our site never needs it */}
                {(user.patreonLinked || (!isAdFreeOnly && !user.polar)) && (
                  <a
                    href={patreonStartUrl(here)}
                    className="text-center text-xs font-mono text-action hover:underline py-1"
                  >
                    {user.patreonLinked
                      ? `Just ${isAdFreeOnly ? "upgraded" : "joined"} on Patreon? Refresh my Patreon status`
                      : "Already a patron? Connect your Patreon"}
                  </a>
                )}
              </>
            ) : (
              <>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openAuth("login", here);
                }}
                className="w-full bg-action hover:bg-action-hover text-canvas font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <span>{freeLimit ? "Sign in" : "Sign in or create an account"}</span>
              </button>
              {freeLimit && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuth("signup", here);
                  }}
                  className="w-full bg-surface-raised hover:bg-surface border border-line text-fg font-mono text-xs uppercase tracking-wide font-semibold py-3.5 px-6 rounded-full flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Create free account</span>
                </button>
              )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="text-fg-secondary hover:text-fg text-xs font-mono py-2 transition-colors cursor-pointer text-center"
            >
              Close
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  signOut();
                }}
                className="text-fg-muted hover:text-danger text-xs font-mono transition-colors cursor-pointer text-center"
              >
                Log out / Switch account
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
