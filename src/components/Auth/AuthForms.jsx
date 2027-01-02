"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { useHydrated } from "@/hooks/useHydrated";
import { FcGoogle } from "react-icons/fc";
import { approveExtension, authRequest, googleStartUrl } from "@/utils/authApi";
import { cleanConnectCode, forgetConnect, recallConnectPath, rememberConnect } from "@/utils/extensionConnect";
import { getStore } from "@/utils/freeDownloads";
import { authPath, safeReturnPath } from "@/utils/safeReturnPath";
import { visitPage, visitSource } from "@/utils/visitSource";
import { Field, Message, buttonClass, checkboxClass, linkClass, socialClass, useSubmit } from "./formParts";

// Reasons the backend sends back after a Google sign-in did not finish (/login?error=...)
const PROVIDER_ERRORS = {
  google_denied: "Google sign-in was cancelled.",
  google_failed: "Google sign-in did not work. Please try again.",
  google_email_unverified: "Google could not confirm your email address. Please sign in with your email and password.",
  google_in_use: "That Google account is already connected to a different account.",
  google_no_email: "Google did not share your email address. Please allow email access and try again.",
  google_unavailable: "Google sign-in is not available right now. Please use another option.",
};

// Page layout of the email-link pages
function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 sm:py-16 text-fg">
      <div className="w-full max-w-md rounded-panel bg-surface/80 border border-line p-6 sm:p-10 backdrop-blur-md">
        <Panel title={title} subtitle={subtitle} footer={footer}>{children}</Panel>
      </div>
    </div>
  );
}

// The content of a sign-in box, shared by the pages and the popup
function Panel({ title, subtitle, children, footer, modal = false }) {
  const Heading = modal ? "h2" : "h1";
  return (
    <>
      <Heading id="auth-title" className="mb-2 font-sans text-[28px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">{title}</Heading>
      {subtitle && <p className="mb-7 text-[15px] leading-relaxed text-fg-secondary">{subtitle}</p>}
      {children}
      {footer && <div className="mt-7 text-center text-sm text-fg-secondary">{footer}</div>}
    </>
  );
}

// Google, then "or": the same for signing in and signing up (it creates the account when it is new)
function SocialOptions({ next }) {
  const hydrated = useHydrated(); // the server does not know the source
  const from = hydrated ? visitSource(getStore()) : undefined;
  const page = hydrated ? visitPage(getStore()) : undefined;
  return (
    <>
      <a href={googleStartUrl(next, from, page)} className={socialClass}>
        <FcGoogle className="h-5 w-5" /> Continue with Google
      </a>
      <div className="my-[22px] flex items-center gap-3 text-[13px] text-fg-muted">
        <span className="h-px flex-1 bg-line" /> or use your email <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}

// Moves between sign in and sign up: a button inside the popup, a normal link on the pages
function SwitchLink({ mode, next, team, onSwitch, children }) {
  if (onSwitch) {
    return (
      <button type="button" onClick={() => onSwitch(mode)} className={linkClass}>
        {children}
      </button>
    );
  }
  return (
    <Link href={authPath(mode, next, team)} className={linkClass}>
      {children}
    </Link>
  );
}

export function SignInPanel({ next, team, modal = false, onSwitch, onDone, urlError }) {
  const { setUser } = useAuth();
  const { busy, error, submit } = useSubmit(async (form) => {
    const res = await authRequest("/login", {
      body: { email: form.get("email"), password: form.get("password") },
    });
    if (res.ok) {
      setUser(res.data.user);
      onDone?.();
    }
    return res;
  });

  return (
    <Panel
      modal={modal}
      title="Welcome back"
      subtitle="Sign in to your Sketch shaper account."
      footer={<>New here? <SwitchLink mode="signup" next={next} team={team} onSwitch={onSwitch}>Create a free account</SwitchLink></>}
    >
      {urlError && <div className="mb-4"><Message>{urlError}</Message></div>}
      <SocialOptions next={next} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" id="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        <Field
          label="Password"
          id="password"
          type="password"
          autoComplete="current-password"
          required
          // In the popup, close it so it does not cover the page
          aside={<Link href="/forgot-password" onClick={modal ? onDone : undefined} className={linkClass}>Forgot it?</Link>}
        />
        {error && <Message>{error}</Message>}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </Panel>
  );
}

export function SignUpPanel({ next, team, modal = false, onSwitch }) {
  const { closeAuth } = useAuth();
  const [sentTo, setSentTo] = useState("");
  const [resent, setResent] = useState("");

  const { busy, error, submit } = useSubmit(async (form) => {
    const email = form.get("email");
    const res = await authRequest("/register", {
      body: {
        name: form.get("name"),
        email,
        password: form.get("password"),
        marketingOptIn: form.get("marketingOptIn") === "on",
        source: visitSource(getStore()),
        firstPage: visitPage(getStore()),
      },
    });
    if (res.ok) setSentTo(email);
    return res;
  });

  const resend = async () => {
    const res = await authRequest("/resend-verification", { body: { email: sentTo } });
    setResent(res.ok ? "We sent another link." : res.message);
  };

  if (sentTo) {
    return (
      <Panel modal={modal} title="Check your email" footer={<SwitchLink mode="login" next={next} team={team} onSwitch={onSwitch}>Back to sign in</SwitchLink>}>
        <div className="space-y-4">
          <Message type="success">
            We sent a confirmation link to <strong>{sentTo}</strong>. It works for 10 minutes.
          </Message>
          <p className="text-xs text-fg-secondary leading-relaxed">
            Nothing yet? Look in your spam folder, or{" "}
            <button type="button" onClick={resend} className={linkClass}>send the link again</button>.
          </p>
          {resent && <p className="text-xs text-fg-secondary">{resent}</p>}
        </div>
      </Panel>
    );
  }

  return (
    <Panel
      modal={modal}
      title="Create your account"
      subtitle="Free to join. No card needed."
      footer={<>Already have an account? <SwitchLink mode="login" next={next} team={team} onSwitch={onSwitch}>Sign in</SwitchLink></>}
    >
      <SocialOptions next={next} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          label="Name"
          id="name"
          type="text"
          autoComplete="name"
          maxLength={100}
          aside={<span id="name-note" className="text-fg-secondary">Optional</span>}
          aria-describedby="name-note"
        />
        <Field label="Email" id="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        <Field label="Password" id="password" type="password" autoComplete="new-password" required minLength={8} placeholder="At least 8 characters" />
        <div className="flex items-start gap-2.5 text-[13px] text-fg-secondary">
          <input id="marketingOptIn" name="marketingOptIn" type="checkbox" className={checkboxClass} />
          <label htmlFor="marketingOptIn" className="cursor-pointer">Email me new models, news and offers. You can stop anytime.</label>
        </div>
        {error && <Message>{error}</Message>}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Creating account..." : "Create account"}
        </button>
        <p className="text-center text-[13px] text-fg-secondary">
          By creating an account you agree to our{" "}
          <Link href="/terms-and-conditions" onClick={modal ? closeAuth : undefined} className={linkClass}>Terms</Link> and{" "}
          <Link href="/privacy" onClick={modal ? closeAuth : undefined} className={linkClass}>Privacy Policy</Link>.
        </p>
      </form>
    </Panel>
  );
}

// The box of /extension/connect
function PageShell({ children }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12 sm:py-16 text-fg">
      <div className="w-full max-w-md rounded-panel bg-surface/80 border border-line p-6 sm:p-10 backdrop-blur-md">
        {children}
      </div>
    </div>
  );
}

// /login and /signup: a full page without the site's navbar (see SiteFrame). On wide screens the picture fills the right half.
function AuthPage({ note, children }) {
  return (
    <div className="grid min-h-screen text-fg min-[821px]:grid-cols-2">
      <div className="flex min-w-0 flex-col px-5 py-6 min-[821px]:px-[clamp(20px,4vw,56px)] min-[821px]:py-9">
        <Link href="/" className="flex w-fit items-center gap-2.5 text-lg font-semibold tracking-[-0.02em]">
          <Image src="/assets/brand/logo.svg" alt="" width={34} height={34} />
          <span>Sketch <span className="text-action">shaper</span></span>
        </Link>
        <div className="mx-auto flex w-full max-w-[380px] flex-1 flex-col py-10 min-[821px]:justify-center">
          {note && (
            <p className="mb-6 rounded-tile border border-action-tintLine bg-action-tintBg px-4 py-3 text-sm text-action-tintFg">{note}</p>
          )}
          {children}
        </div>
      </div>
      {/* Lazy, so a phone, where it is hidden, never downloads it. Sticky, so it stays while a long form scrolls. */}
      <div className="sticky top-0 hidden h-screen p-4 min-[821px]:block">
        <div className="relative h-full overflow-hidden rounded-panel border border-hairline shadow-float">
          <Image src="/assets/auth/garden.webp" alt="" fill sizes="50vw" className="object-cover object-[35%_72%]" />
        </div>
      </div>
    </div>
  );
}

// What /login and /signup read from the address. Someone already signed in is sent on.
function useAuthPage() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeReturnPath(params.get("next"));
  const { user } = useAuth();

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  return { router, params, next, team: params.get("team") === "1" };
}

export function LoginForm() {
  const { router, params, next, team } = useAuthPage();
  return (
    <AuthPage note={team && "You were added to a Studio team. Sign in with the email address that got the invitation."}>
      <SignInPanel next={next} team={team} urlError={PROVIDER_ERRORS[params.get("error")]} onDone={() => router.replace(next)} />
    </AuthPage>
  );
}

export function SignUpForm() {
  const { next, team } = useAuthPage();
  return (
    <AuthPage note={team && "You were added to a Studio team. Use the email address that got the invitation, and PRO turns on by itself."}>
      <SignUpPanel next={next} team={team} />
    </AuthPage>
  );
}

export function VerifyEmailForm() {
  const token = useSearchParams().get("token");
  const { setUser } = useAuth();
  const [state, setState] = useState(token ? "ask" : "failed");
  // The link alone is not enough: a stranger may have signed up with this address
  const { busy, error, submit } = useSubmit(async (form) => {
    const res = await authRequest("/verify-email", { body: { token, password: form.get("password") } });
    if (res.ok) {
      setUser(res.data.user);
      setState("done");
    } else if (/expired|invalid/i.test(res.message)) {
      setState("failed");
    }
    return res;
  });

  if (state === "ask") {
    return (
      <AuthCard
        title="Confirm your email"
        subtitle="Enter the password you chose when you signed up."
        footer="Didn't sign up? You can close this page."
      >
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field
            label="Password"
            id="password"
            type="password"
            autoComplete="current-password"
            required
            aside={<Link href="/forgot-password" className={linkClass}>Forgot it?</Link>}
          />
          {error && <Message>{error}</Message>}
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? "Confirming..." : "Confirm email"}
          </button>
        </form>
      </AuthCard>
    );
  }
  if (state === "done") {
    const connectPath = recallConnectPath(); // they came here from the SketchUp extension
    return (
      <AuthCard title="Email confirmed">
        <div className="space-y-4">
          <Message type="success">Thank you. Your email is confirmed and you are signed in.</Message>
          <Link href={connectPath || "/"} className={`${buttonClass} block text-center`}>
            {connectPath ? "Continue to SketchUp" : "Go to the home page"}
          </Link>
        </div>
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title="This link did not work"
      subtitle="The link is missing, already used, or expired."
      footer={<Link href="/login" className={linkClass}>Sign in to request a new one</Link>}
    >
      <p className="text-xs text-fg-secondary">Sign in and we will offer to send a fresh link, or create the account again with the same email.</p>
    </AuthCard>
  );
}

// /extension/connect: the SketchUp extension sends people here to sign in or sign up, then press Connect
export function ExtensionConnectForm() {
  const params = useSearchParams();
  const { user, loading, setUser, signOut } = useAuth();
  const linkCode = cleanConnectCode(params.get("code"));
  const [mode, setMode] = useState(params.get("mode") === "signup" ? "signup" : "login");
  const [connected, setConnected] = useState(false);
  const [resent, setResent] = useState("");
  const code = linkCode;
  const next = `/extension/connect${linkCode ? `?code=${linkCode}` : ""}`;

  useEffect(() => {
    if (linkCode) rememberConnect(linkCode);
  }, [linkCode]);

  // Someone who confirmed their email in another tab comes back here already signed in
  useEffect(() => {
    if (user?.emailVerified) return undefined;
    const recheck = () =>
      authRequest("/me", { method: "GET" }).then((res) => {
        if (res.data?.user) setUser(res.data.user);
      });
    window.addEventListener("focus", recheck);
    return () => window.removeEventListener("focus", recheck);
  }, [user, setUser]);

  const { busy, error, submit } = useSubmit(async () => {
    const res = await approveExtension(code);
    if (res.ok) {
      forgetConnect();
      setConnected(true);
    }
    return res;
  });

  if (loading) return <PageShell><p className="text-sm text-fg-secondary">One moment.</p></PageShell>;

  if (connected) {
    return (
      <PageShell>
        <Panel title="SketchUp is connected">
          <Message type="success">You are all set. Close this page and go back to SketchUp.</Message>
        </Panel>
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell>
        <div className="mb-6"><Message type="success">Sign in or create your account to connect SketchUp.</Message></div>
        {mode === "signup" ? <SignUpPanel next={next} onSwitch={setMode} /> : <SignInPanel next={next} onSwitch={setMode} />}
      </PageShell>
    );
  }

  if (!user.emailVerified) {
    const resend = async () => {
      const res = await authRequest("/resend-verification", { body: { email: user.email } });
      setResent(res.ok ? "We sent another link." : res.message);
    };
    return (
      <PageShell>
        <Panel title="Confirm your email first" subtitle={`Open the link we sent to ${user.email}, then come back to this page.`}>
          <button type="button" onClick={resend} className={buttonClass}>Send the link again</button>
          {resent && <p className="mt-3 text-xs text-fg-secondary">{resent}</p>}
        </Panel>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Panel
        title="Connect to SketchUp"
        subtitle={`Signed in as ${user.name || user.email}.`}
        footer={<button type="button" onClick={signOut} className={linkClass}>Use a different account</button>}
      >
        {code ? (
          // The code travels in the link from SketchUp; people never need to see or type it
          <form onSubmit={submit} className="space-y-4" noValidate>
            <p className="text-sm leading-relaxed text-fg-secondary">
              Connect the Sketch shaper extension in SketchUp to this account?
            </p>
            <p className="text-xs leading-relaxed text-fg-secondary">
              Only press Connect if you just pressed Sign in or Sign up in your own SketchUp.
            </p>
            {error && <Message>{error}</Message>}
            <button type="submit" disabled={busy} className={buttonClass}>
              {busy ? "Connecting..." : "Connect"}
            </button>
          </form>
        ) : (
          <Message>Open this page with the Sign in button in the Sketch shaper extension in SketchUp.</Message>
        )}
      </Panel>
    </PageShell>
  );
}

export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useSubmit(async (form) => {
    const res = await authRequest("/forgot-password", { body: { email: form.get("email") } });
    if (res.ok) setSent(true);
    return res;
  });

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email and we will send you a link to choose a new one."
      footer={<Link href="/login" className={linkClass}>Back to sign in</Link>}
    >
      {sent ? (
        <Message type="success">If an account exists for that email, a reset link is on its way. It works for 1 hour.</Message>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" id="email" type="email" autoComplete="email" required placeholder="you@example.com" />
          {error && <Message>{error}</Message>}
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}

export function ResetPasswordForm() {
  const token = useSearchParams().get("token");
  const [done, setDone] = useState(false);
  const { busy, error, submit } = useSubmit(async (form) => {
    if (form.get("password") !== form.get("confirm")) {
      return { ok: false, message: "The two passwords do not match." };
    }
    const res = await authRequest("/reset-password", { body: { token, password: form.get("password") } });
    if (res.ok) setDone(true);
    return res;
  });

  if (!token) {
    return (
      <AuthCard title="This link did not work" footer={<Link href="/forgot-password" className={linkClass}>Request a new link</Link>}>
        <p className="text-sm text-fg-secondary">The reset link is missing or incomplete.</p>
      </AuthCard>
    );
  }
  if (done) {
    return (
      <AuthCard title="Password updated">
        <div className="space-y-4">
          <Message type="success">Your password was changed. Please sign in with the new one.</Message>
          <Link href="/login" className={`${buttonClass} block text-center`}>Sign in</Link>
        </div>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Choose a new password" subtitle="Use at least 8 characters.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="New password" id="password" type="password" autoComplete="new-password" required minLength={8} />
        <Field label="Repeat the password" id="confirm" type="password" autoComplete="new-password" required />
        {error && (
          <Message>
            {error}{" "}
            {/expired|invalid/i.test(error) && <Link href="/forgot-password" className="underline">Request a new link</Link>}
          </Message>
        )}
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? "Saving..." : "Save password"}
        </button>
      </form>
    </AuthCard>
  );
}
