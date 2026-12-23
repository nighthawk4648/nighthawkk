"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { teamRequest } from "@/utils/authApi";
import { emailProblem, freePlaces, placesUsed, rowActions } from "@/utils/team";
import { Chip, Message, inputClass, linkClass, primaryBtn, secondaryBtn } from "@/components/Auth/formParts";

const FAILED = "Something went wrong. Please try again.";
const rowClass = "flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line py-3.5";
const actionsClass = "flex w-full items-center gap-4 pl-[50px] text-sm min-[821px]:w-auto min-[821px]:pl-0";
const textBtn = "cursor-pointer text-fg-secondary transition-colors hover:text-danger disabled:cursor-not-allowed disabled:opacity-60";

const Avatar = ({ empty, children }) => (
  <span
    aria-hidden="true"
    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
      empty ? "border border-dashed border-line-strong text-fg-muted" : "bg-action/15 text-action"
    }`}
  >
    {children}
  </span>
);

// The Team section of /account, only for a Studio owner
export default function TeamPanel({ user }) {
  const [team, setTeam] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [email, setEmail] = useState("");
  const [confirming, setConfirming] = useState(""); // the email waiting for "Yes, add them"
  const [removing, setRemoving] = useState(null); // id of the row asking "Remove?"
  const [refocus, setRefocus] = useState(null); // id of the row whose Remove button gets the focus back
  const [sent, setSent] = useState([]);
  const headingRef = useRef(null);
  const inputRef = useRef(null);

  const load = useCallback(
    () =>
      teamRequest("", { method: "GET" }).then((res) => {
        if (res.ok && res.data) setTeam(res.data);
        else setLoadError(res.message || FAILED);
      }),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const retry = () => {
    setLoadError("");
    load();
  };

  // Every change answers with the whole team; null when it did not work
  const change = async (path, options) => {
    setBusy(true);
    setError("");
    setNotice("");
    const res = await teamRequest(path, options);
    setBusy(false);
    if (res.ok && res.data) {
      setTeam(res.data);
      return res.data;
    }
    setError(res.message || FAILED);
    return null;
  };

  const ask = (event) => {
    event.preventDefault();
    const problem = emailProblem(email);
    setError(problem);
    setConfirming(problem ? "" : email.trim());
    if (problem) inputRef.current.focus();
  };

  const add = async () => {
    const next = await change("", { body: { email: confirming } });
    setConfirming("");
    if (next) {
      setEmail("");
      setNotice(`Added ${confirming}.`);
    }
    // The form goes once every place is taken, but is still on screen at this moment
    (next && !freePlaces(next) ? headingRef : inputRef).current?.focus();
  };

  const cancelAdd = () => {
    setConfirming("");
    inputRef.current.focus();
  };

  const resend = async (member) => {
    if (busy || sent.includes(member.id)) return;
    if (await change(`/${member.id}/resend`)) {
      setSent((ids) => [...ids, member.id]);
      setNotice(`Email sent again to ${member.email}.`);
    }
  };

  const remove = async (member) => {
    const res = await change(`/${member.id}`, { method: "DELETE" });
    setRemoving(null);
    if (res) {
      setNotice(`Removed ${member.email}.`);
      headingRef.current?.focus();
    } else setRefocus(member.id);
  };

  const heading = (
    <h1 ref={headingRef} tabIndex={-1} className="text-[28px] font-semibold leading-tight tracking-[-0.03em] outline-none">
      Your team
    </h1>
  );

  if (!team) {
    return (
      <>
        {heading}
        {loadError ? (
          <div className="mt-6 max-w-[520px] space-y-3">
            <Message>{loadError}</Message>
            <button type="button" onClick={retry} className={secondaryBtn}>Try again</button>
          </div>
        ) : (
          <p role="status" className="mt-1.5 text-fg-secondary">Loading your team…</p>
        )}
      </>
    );
  }

  const free = freePlaces(team);
  return (
    <>
      {heading}
      <p className="mb-7 mt-1.5 text-fg-secondary">
        {placesUsed(team)} of {team.seats} places used. Everyone here has PRO on the website and in SketchUp.
      </p>

      {free > 0 ? (
        <>
          <form onSubmit={ask} noValidate className="mb-2 flex max-w-[520px] gap-2.5">
            <input
              ref={inputRef}
              type="email"
              aria-label="Teammate's email"
              placeholder="Teammate's email"
              autoComplete="off"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setConfirming("");
              }}
              className={`${inputClass} min-w-0`}
            />
            <button type="submit" disabled={busy} className={primaryBtn}>Add</button>
          </form>
          {confirming ? (
            <div role="group" aria-labelledby="add-question" className="mb-5 mt-3 max-w-[520px] rounded-tile border border-line-strong bg-surface px-[18px] py-4">
              <p id="add-question">
                Add <b className="break-all font-semibold">{confirming}</b>? Once they join, you can&apos;t change this person for 12 days.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={add} disabled={busy} className={primaryBtn}>Yes, add them</button>
                {/* Cancel has the focus, so a second Enter adds nobody by accident */}
                <button type="button" onClick={cancelAdd} disabled={busy} autoFocus className={secondaryBtn}>Cancel</button>
              </div>
            </div>
          ) : (
            <p className="mb-6 text-[13px] text-fg-secondary">
              They need a free Sketch shaper account with this same email. We send them a link.
            </p>
          )}
        </>
      ) : (
        <p className="mb-6 text-fg-secondary">All {team.seats} places are used.</p>
      )}

      {error && (
        <div className="mb-4 max-w-[520px]">
          <Message>{error}</Message>
        </div>
      )}
      <p role="status" className="sr-only">{notice}</p>

      <ul className="border-t border-line">
        <li className={rowClass}>
          <Avatar>{user.email.charAt(0).toUpperCase()}</Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate" title={user.email}>{user.email}</p>
            <p className="text-[13px] text-fg-secondary">You, the owner</p>
          </div>
        </li>
        {team.members.map((member) => {
          const actions = rowActions(member);
          return (
            <li key={member.id} className={rowClass}>
              <Avatar>{member.email.charAt(0).toUpperCase()}</Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate" title={member.email}>{member.email}</p>
                <p>
                  {member.status === "active" ? <Chip tone="ok">Has PRO</Chip> : <Chip tone="warn">Waiting for them to sign up</Chip>}
                </p>
              </div>
              {removing === member.id ? (
                <div role="group" aria-labelledby={`remove-${member.id}`} className="w-full pl-[50px] text-sm">
                  <p id={`remove-${member.id}`}>
                    Remove <span className="break-all">{member.email}</span>?{member.status === "active" && " They lose PRO straight away."}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button type="button" onClick={() => remove(member)} disabled={busy} className={secondaryBtn}>Yes, remove</button>
                    <button
                      type="button"
                      onClick={() => {
                        setRemoving(null);
                        setRefocus(member.id);
                      }}
                      disabled={busy}
                      autoFocus
                      className={secondaryBtn}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className={actionsClass}>
                  {actions.resend && (
                    // aria-disabled, not disabled: the keyboard keeps its place while sending and after
                    <button
                      type="button"
                      onClick={() => resend(member)}
                      aria-disabled={busy || sent.includes(member.id)}
                      aria-label={`${sent.includes(member.id) ? "Sent to" : "Send again to"} ${member.email}`}
                      className={
                        sent.includes(member.id)
                          ? "cursor-default text-fg-secondary"
                          : `${linkClass} cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-60`
                      }
                    >
                      {sent.includes(member.id) ? "Sent" : "Send again"}
                    </button>
                  )}
                  {actions.lockedUntil && <span className="text-[13px] text-fg-secondary">Can be changed from {actions.lockedUntil}</span>}
                  {actions.remove && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefocus(null);
                        setRemoving(member.id);
                      }}
                      disabled={busy}
                      autoFocus={refocus === member.id}
                      aria-label={`Remove ${member.email}`}
                      className={textBtn}
                    >
                      Remove
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
        {Array.from({ length: free }, (_, i) => (
          <li key={`free-${i}`} className={rowClass}>
            <Avatar empty>+</Avatar>
            <p className="text-fg-secondary">Free place</p>
          </li>
        ))}
      </ul>
    </>
  );
}
