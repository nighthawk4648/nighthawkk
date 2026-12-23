"use client";

import { useState } from "react";

// The pieces the sign-in forms and the account page share
export const inputClass =
  "w-full rounded-control border border-line bg-surface-raised/50 hover:border-line-strong px-3.5 py-[11px] text-[15px] text-fg placeholder:text-fg-muted outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/10";
export const buttonClass =
  "w-full rounded-full bg-action px-6 py-3 text-sm font-semibold text-canvas transition-colors hover:bg-action-hover active:bg-action-pressed disabled:cursor-not-allowed disabled:opacity-60";
export const socialClass =
  "flex w-full items-center justify-center gap-2.5 rounded-full border border-line-strong bg-surface-raised px-6 py-3 text-[15px] font-medium text-fg transition-colors hover:border-action";
export const primaryBtn =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full bg-action px-[18px] py-[9px] text-sm font-semibold text-canvas transition-colors hover:bg-action-hover cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";
export const secondaryBtn =
  "inline-flex items-center justify-center whitespace-nowrap rounded-full border border-line-strong px-[18px] py-[9px] text-sm font-medium text-fg transition-colors hover:border-action hover:text-action cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";
export const linkClass = "text-action hover:underline";
export const checkboxClass = "mt-0.5 h-4 w-4 cursor-pointer accent-action disabled:cursor-not-allowed";

// `aside` sits at the right of the label row ("Optional", "Forgot it?"); password fields get Show / Hide
export function Field({ label, id, aside, type, ...props }) {
  const [shown, setShown] = useState(false);
  const password = type === "password";
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative">
        <input id={id} name={id} type={password && shown ? "text" : type} className={`${inputClass} ${password ? "pr-[4.5rem]" : ""}`} {...props} />
        {password && (
          <button
            type="button"
            onClick={() => setShown(!shown)}
            aria-label={shown ? "Hide password" : "Show password"}
            className="absolute inset-y-1.5 right-1.5 cursor-pointer rounded-control px-2.5 text-[13px] text-fg-secondary hover:text-fg"
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}

export const Message = ({ type = "error", children }) => (
  <p
    role={type === "error" ? "alert" : "status"}
    className={`rounded-tile border px-3.5 py-2.5 text-xs leading-relaxed ${
      type === "error"
        ? "border-danger/30 bg-danger/10 text-danger"
        : "border-action-tintLine bg-action-tintBg text-action-tintFg"
    }`}
  >
    {children}
  </p>
);

// Shared submit handling: busy flag, one error message, success callback
export function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    const res = await action(new FormData(event.currentTarget));
    if (res && !res.ok) setError(res.message || "Something went wrong. Please try again.");
    setBusy(false);
  };
  return { busy, error, submit };
}

const TONES = { ok: "text-action", warn: "text-pro", danger: "text-danger" };

// A status: coloured dot and words
export function Chip({ tone, children }) {
  return (
    <span className={`inline-flex items-center gap-[7px] text-[13px] ${TONES[tone]}`}>
      <span aria-hidden="true" className="h-[7px] w-[7px] shrink-0 rounded-full bg-current" />
      {children}
    </span>
  );
}
