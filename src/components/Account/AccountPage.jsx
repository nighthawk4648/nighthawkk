"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { authRequest } from "@/utils/authApi";
import {
  accountStatus,
  accountTab,
  accountTabs,
  hasLivePolar,
  includedList,
  membershipFacts,
  membershipKind,
  polarProblem,
  teamName,
} from "@/utils/membership";
import { planName } from "@/utils/pricing";
import ManageBillingButton from "@/components/Pricing/ManageBillingButton";
import {
  Chip,
  Field,
  Message,
  checkboxClass,
  inputClass,
  linkClass,
  primaryBtn,
  secondaryBtn,
  useSubmit,
} from "@/components/Auth/formParts";
import TeamPanel from "./TeamPanel";

const cardClass = "rounded-panel border border-line bg-surface p-[22px] min-[821px]:p-7";
const TAB_LABELS = { overview: "Overview", team: "Team", profile: "Profile", security: "Security" };
const GO_TO = [
  ["/all-assets", "All models and textures"],
  ["/extension", "SketchUp extension"],
  ["/contact?type=support", "Contact support"],
];
const navItem = "shrink-0 whitespace-nowrap rounded-control px-3 py-[9px] text-left text-[15px] transition-colors";

const watchHash = (onChange) => {
  // The Next router ("My account" in the navbar) changes the address without a hashchange event.
  // Deferred, because the router writes the address in the middle of a React update.
  const later = () => queueMicrotask(onChange);
  window.addEventListener("hashchange", onChange);
  window.navigation?.addEventListener("currententrychange", later);
  return () => {
    window.removeEventListener("hashchange", onChange);
    window.navigation?.removeEventListener("currententrychange", later);
  };
};

function Heading({ title, lead }) {
  return (
    <>
      <h1 className="break-words text-[28px] font-semibold leading-tight tracking-[-0.03em]">{title}</h1>
      <p className="mb-7 mt-1.5 text-fg-secondary">{lead}</p>
    </>
  );
}

function Overview({ user }) {
  const kind = membershipKind(user);
  const blocked = kind === "blocked";
  const problem = polarProblem(user);
  const status = accountStatus(user);
  const facts = membershipFacts(user);
  const included = includedList(user);
  const owner = user.team?.role === "owner";
  const firstName = user.name?.trim().split(/\s+/)[0];

  return (
    <>
      <Heading title={firstName ? `Hi, ${firstName}` : "Your account"} lead="Your plan and everything in it." />
      <div className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[13px] text-fg-secondary">Your plan</p>
            <p className="mt-1 text-[34px] font-semibold leading-tight tracking-[-0.03em]">
              {blocked ? "Membership paused" : user.plan ? planName(user.plan) : "Free plan"}
            </p>
          </div>
          {status && <Chip tone={status.tone}>{status.label}</Chip>}
        </div>
        {blocked ? (
          <div className="mt-6">
            <Message>Your PRO access is paused. Please <Link href="/contact" className="underline">contact us</Link>.</Message>
          </div>
        ) : (
          <>
            {kind === "free" && !problem && (
              <p className="mt-3 max-w-[44ch] text-fg-secondary">
                Upgrade to open every PRO model, on the website and in SketchUp, and browse without ads.
              </p>
            )}
            {problem && (
              <div className="mt-6">
                <Message>Your last payment failed. Update your card in Manage billing to get access back.</Message>
              </div>
            )}
            {facts.length > 0 && (
              <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-5">
                {facts.map(({ label, value }) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-[13px] text-fg-secondary">{label}</dt>
                    <dd className="mt-0.5 break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {user.team?.role === "member" && hasLivePolar(user) && (
              <p className="mt-5 break-words text-sm text-fg-secondary">
                You also have PRO through {teamName(user)}. You can cancel your own plan in Manage billing if you don&apos;t need both.
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-2.5 empty:hidden">
              {owner && <a href="#team" className={primaryBtn}>Manage team</a>}
              {kind === "free" && !problem && <Link href="/pricing" className={primaryBtn}>See the plans</Link>}
              {kind === "adfree" && <Link href="/pricing" className={primaryBtn}>Upgrade for PRO models</Link>}
              {user.polar && <ManageBillingButton className={secondaryBtn} />}
            </div>
          </>
        )}
      </div>
      <div className="mt-9 grid gap-7 min-[821px]:grid-cols-2 min-[821px]:gap-10">
        {included.length > 0 && (
          <div>
            <h2 className="text-base font-semibold">What you have</h2>
            <ul className="mt-3 grid gap-[9px]">
              {included.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden="true" className="text-action">✓</span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <h2 className="mb-1 text-base font-semibold">Go to</h2>
          {GO_TO.map(([href, label]) => (
            <Link key={href} href={href} className="flex justify-between border-b border-line py-3 transition-colors hover:text-action">
              {label}
              <span aria-hidden="true" className="text-fg-secondary">→</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}

// A settings row: label on the left, the control on the right
function Row({ label, children }) {
  return (
    <div className="grid gap-2.5 border-b border-line py-[22px] min-[821px]:grid-cols-[200px_minmax(0,1fr)] min-[821px]:gap-6">
      <h2 className="text-base font-semibold">{label}</h2>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Profile({ user, setUser }) {
  const [saved, setSaved] = useState(false);
  const [resent, setResent] = useState("");
  const [mailBusy, setMailBusy] = useState(false);
  const [mailError, setMailError] = useState("");
  const { busy, error, submit } = useSubmit(async (form) => {
    setSaved(false);
    const res = await authRequest("/profile", { body: { name: form.get("name") } });
    if (res.ok) {
      setUser(res.data.user);
      setSaved(true);
    }
    return res;
  });

  const resend = async () => {
    const res = await authRequest("/resend-verification", { body: { email: user.email } });
    setResent(res.ok ? "We sent another link." : res.message);
  };

  // The box follows user.marketingOptIn, so a failed save leaves it unchanged
  const setMarketing = async (optIn) => {
    setMailBusy(true);
    setMailError("");
    const res = await authRequest("/marketing", { body: { optIn } });
    if (res.ok) setUser(res.data.user);
    else setMailError(res.message || "Something went wrong. Please try again.");
    setMailBusy(false);
  };

  return (
    <>
      <Heading title="Profile" lead="Your name, email and what we send you." />
      <div className="border-t border-line">
        <Row label="Name">
          <form onSubmit={submit} className="max-w-[440px]" noValidate>
            <div className="flex gap-2.5">
              <input
                name="name"
                aria-label="Name"
                type="text"
                autoComplete="name"
                maxLength={100}
                defaultValue={user.name || ""}
                className={`${inputClass} min-w-0`}
              />
              <button type="submit" disabled={busy} className={secondaryBtn}>{busy ? "Saving..." : "Save"}</button>
            </div>
            {(error || saved) && (
              <div className="mt-3">{error ? <Message>{error}</Message> : <Message type="success">Saved.</Message>}</div>
            )}
          </form>
        </Row>
        <Row label="Email">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="break-all">{user.email}</span>
            {user.emailVerified ? <Chip tone="ok">Confirmed</Chip> : <Chip tone="warn">Not confirmed</Chip>}
            {!user.emailVerified && (
              <button type="button" onClick={resend} className={`${linkClass} cursor-pointer text-sm`}>Send the link again</button>
            )}
          </div>
          {resent && <p className="mt-2 text-[13px] text-fg-secondary">{resent}</p>}
        </Row>
        <Row label="Emails from us">
          <label className="flex cursor-pointer items-start gap-2.5 text-fg-secondary">
            <input
              type="checkbox"
              className={checkboxClass}
              checked={!!user.marketingOptIn}
              disabled={mailBusy}
              onChange={(e) => setMarketing(e.target.checked)}
            />
            New models, news and offers
          </label>
          {user.marketingOptIn && !user.emailVerified && (
            <p className="mt-2 text-[13px] text-fg-secondary">We&apos;ll start once your email is confirmed.</p>
          )}
          {mailError && <div className="mt-3"><Message>{mailError}</Message></div>}
        </Row>
      </div>
    </>
  );
}

// Mounted only while open, so closing it also clears what was typed and any error
function PasswordForm({ setUser, onDone, onCancel }) {
  const { busy, error, submit } = useSubmit(async (form) => {
    const res = await authRequest("/change-password", {
      body: { currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") },
    });
    if (res.ok) {
      setUser(res.data.user);
      onDone();
    }
    return res;
  });
  return (
    <form onSubmit={submit} className="max-w-[440px] space-y-4" noValidate>
      <Field label="Current password" id="currentPassword" type="password" autoComplete="current-password" required />
      <Field label="New password" id="newPassword" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" />
      {error && <Message>{error}</Message>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={primaryBtn}>{busy ? "Saving..." : "Update password"}</button>
        <button type="button" onClick={onCancel} className={secondaryBtn}>Cancel</button>
      </div>
    </form>
  );
}

function Security({ user, setUser }) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const link = useSubmit(async () => {
    const res = await authRequest("/forgot-password", { body: { email: user.email } });
    if (res.ok) setLinkSent(true);
    return res;
  });

  return (
    <>
      <Heading title="Security" lead="How you sign in." />
      <div className="border-t border-line">
        <Row label="Password">
          {user.hasPassword ? (
            open ? (
              <PasswordForm
                setUser={setUser}
                onDone={() => {
                  setOpen(false);
                  setDone(true);
                }}
                onCancel={() => setOpen(false)}
              />
            ) : (
              <div className="space-y-3">
                {done && <Message type="success">Password changed. Other devices were signed out.</Message>}
                <button
                  type="button"
                  onClick={() => {
                    setDone(false);
                    setOpen(true);
                  }}
                  className={secondaryBtn}
                >
                  Change password
                </button>
              </div>
            )
          ) : (
            <form onSubmit={link.submit} className="space-y-3">
              <p className="text-sm text-fg-secondary">You have not set a password yet.</p>
              {link.error && <Message>{link.error}</Message>}
              {linkSent ? (
                <Message type="success">Check your email for the link.</Message>
              ) : (
                <button type="submit" disabled={link.busy} className={secondaryBtn}>
                  {link.busy ? "Sending..." : "Email me a link to set one"}
                </button>
              )}
            </form>
          )}
        </Row>
      </div>
    </>
  );
}

// Signed out, or not known yet
function Notice({ children }) {
  return (
    <div className="mx-auto w-full max-w-xl px-6 pb-16 pt-10 text-fg">
      <h1 className="mb-6 text-[28px] font-semibold tracking-[-0.03em]">Your account</h1>
      {children}
    </div>
  );
}

// "Sign out?" with Cancel. The browser's own dialog keeps the keyboard inside and closes on Escape.
function SignOutDialog({ dialogRef, onConfirm }) {
  const close = () => dialogRef.current.close();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sign-out-title"
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto w-[calc(100%-32px)] max-w-sm rounded-panel border border-line bg-surface text-fg shadow-float backdrop:bg-canvas/80 backdrop:backdrop-blur-md"
    >
      <div className="p-6 sm:p-7">
        <h2 id="sign-out-title" className="text-xl font-semibold tracking-[-0.02em]">Sign out?</h2>
        <p className="mt-2 text-[15px] text-fg-secondary">You can sign back in any time.</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" onClick={close} className={secondaryBtn}>Cancel</button>
          <button
            type="button"
            onClick={() => {
              close();
              onConfirm();
            }}
            className={primaryBtn}
          >
            Sign out
          </button>
        </div>
      </div>
    </dialog>
  );
}

export default function AccountPage() {
  const { user, loading, setUser, signOut, openAuth } = useAuth();
  const signOutRef = useRef(null);
  const hash = useSyncExternalStore(watchHash, () => window.location.hash.slice(1), () => "");

  if (loading) return <Notice><p className="text-sm text-fg-secondary">One moment.</p></Notice>;

  if (!user) {
    return (
      <Notice>
        <div className={cardClass}>
          <p className="text-sm text-fg-secondary">Sign in to see your membership, profile and password.</p>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => openAuth("login", "/account")} className={primaryBtn}>Sign in</button>
            <Link href="/login?next=/account" className={`${linkClass} text-sm`}>Open the sign-in page</Link>
          </div>
        </div>
      </Notice>
    );
  }

  const tab = accountTab(hash, user);
  return (
    <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[minmax(0,1fr)] gap-6 px-6 pb-20 pt-6 text-fg min-[821px]:grid-cols-[220px_minmax(0,1fr)] min-[821px]:items-start min-[821px]:gap-14 min-[821px]:pt-10">
      <aside className="min-w-0">
        <div className="mb-4 flex items-center gap-3 min-[821px]:mb-6">
          <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-action/15 font-semibold text-action">
            {(user.name || user.email).charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name || user.email.split("@")[0]}</p>
            <p className="truncate text-[13px] text-fg-secondary">{user.email}</p>
          </div>
        </div>
        <nav
          aria-label="Account sections"
          className="no-scrollbar -mx-6 flex overflow-x-auto px-6 py-1 min-[821px]:mx-0 min-[821px]:grid min-[821px]:gap-0.5 min-[821px]:overflow-visible min-[821px]:p-0"
        >
          {accountTabs(user).map((id) => (
            <a
              key={id}
              href={`#${id}`}
              aria-current={id === tab ? "page" : undefined}
              className={`${navItem} ${id === tab ? "bg-surface-raised font-medium text-fg" : "text-fg-secondary hover:text-fg"}`}
            >
              {TAB_LABELS[id]}
            </a>
          ))}
          <button
            type="button"
            onClick={() => signOutRef.current.showModal()}
            className={`${navItem} cursor-pointer text-fg-secondary hover:text-fg min-[821px]:mt-3.5 min-[821px]:rounded-none min-[821px]:border-t min-[821px]:border-line min-[821px]:pt-4`}
          >
            Sign out
          </button>
        </nav>
      </aside>
      <div className="min-w-0">
        {tab === "overview" && <Overview user={user} />}
        {tab === "team" && <TeamPanel user={user} />}
        {tab === "profile" && <Profile user={user} setUser={setUser} />}
        {tab === "security" && <Security user={user} setUser={setUser} />}
      </div>
      <SignOutDialog dialogRef={signOutRef} onConfirm={signOut} />
    </div>
  );
}
