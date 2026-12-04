"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const card = "border border-cocoa/25 bg-paper p-6 sm:p-8";
const heading = "font-script text-4xl text-denim";
const labelClass = "text-[0.65rem] uppercase tracking-[0.25em] text-cocoa";
const inputClass =
  "mt-2 w-full border border-cocoa/30 bg-cream px-4 py-3 font-serif text-lg text-cocoa outline-none focus:border-denim";
const primaryBtn =
  "bg-cocoa px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-periwinkle transition hover:bg-cocoa-deep disabled:opacity-60";
const outlineBtn =
  "border border-cocoa px-6 py-3 text-[0.7rem] uppercase tracking-[0.25em] text-cocoa transition hover:bg-rose/40 disabled:opacity-60";

type Note = { kind: "ok" | "error"; text: string } | null;

function Message({ note }: { note: Note }) {
  if (!note) return null;
  return (
    <p role="status" className={`font-serif text-lg ${note.kind === "error" ? "text-red-800" : "text-denim"}`}>
      {note.text}
    </p>
  );
}

// Friendlier wording for the errors people are most likely to see
function friendly(message: string) {
  const m = message.toLowerCase();
  if (m.includes("different from the old")) return "Your new password needs to be different from your current one.";
  if (m.includes("already been registered") || m.includes("already registered"))
    return "That email already has a Socials Bestie account.";
  if (m.includes("rate limit") || m.includes("security purposes"))
    return "Too many tries in a short time. Please wait a few minutes and try again.";
  if (m.includes("weak") || m.includes("at least")) return "Please choose a stronger password (at least 8 characters).";
  return message;
}

export default function AccountSettings({ email, pendingEmail }: { email: string; pendingEmail: string | null }) {
  const router = useRouter();
  const params = useSearchParams();

  const [currentEmail, setCurrentEmail] = useState(email);
  const [pending, setPending] = useState(pendingEmail);

  // Coming back from a confirmation link in an email
  const linkError = params.get("error_description");
  const linkMessage = params.get("message");
  const banner: Note = linkError
    ? { kind: "error", text: `${linkError} Please try again.` }
    : linkMessage
      ? { kind: "ok", text: linkMessage }
      : params.get("email") === "changed"
        ? { kind: "ok", text: "Thanks, your link was accepted." }
        : null;

  // The confirmation link signs the change in on this page: show the latest email
  useEffect(() => {
    const supabase = createClient();
    const refresh = () =>
      supabase.auth.getUser().then(({ data }) => {
        if (!data.user) return;
        setCurrentEmail(data.user.email ?? "");
        setPending(data.user.new_email ?? null);
      });
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "USER_UPDATED" || event === "SIGNED_IN") refresh();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // ---- Email
  const [newEmail, setNewEmail] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailNote, setEmailNote] = useState<Note>(null);

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    setEmailNote(null);
    const next = newEmail.trim().toLowerCase();
    if (next === currentEmail.toLowerCase()) {
      setEmailNote({ kind: "error", text: "That's already your email." });
      return;
    }
    setEmailBusy(true);
    const { error } = await createClient().auth.updateUser(
      { email: next },
      { emailRedirectTo: `${window.location.origin}/account/settings?email=changed` },
    );
    setEmailBusy(false);
    if (error) {
      setEmailNote({ kind: "error", text: friendly(error.message) });
      return;
    }
    setPending(next);
    setNewEmail("");
    setEmailNote({
      kind: "ok",
      text: `Almost done! We've sent a confirmation link to ${next}, and one to ${currentEmail}. Click the link in both emails and your new email will be active.`,
    });
  }

  // ---- Password
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNote, setPwNote] = useState<Note>(null);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwNote(null);
    if (password !== confirm) {
      setPwNote({ kind: "error", text: "The new passwords don't match." });
      return;
    }
    setPwBusy(true);
    const supabase = createClient();
    // Check the current password first, so nobody can change it from an unattended laptop
    const { error: wrong } = await supabase.auth.signInWithPassword({ email: currentEmail, password: current });
    if (wrong) {
      setPwBusy(false);
      setPwNote({ kind: "error", text: "Your current password isn't right." });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password });
    setPwBusy(false);
    if (error) {
      setPwNote({ kind: "error", text: friendly(error.message) });
      return;
    }
    setCurrent("");
    setPassword("");
    setConfirm("");
    setPwNote({ kind: "ok", text: "Your password has been changed." });
  }

  // ---- Sign out everywhere
  const [outBusy, setOutBusy] = useState(false);
  async function signOutEverywhere() {
    if (!window.confirm("Log out of Socials Bestie on all your devices, including this one?")) return;
    setOutBusy(true);
    await createClient().auth.signOut({ scope: "global" });
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <Message note={banner} />

      {/* Email */}
      <section className={card} aria-labelledby="email-heading">
        <h2 id="email-heading" className={heading}>
          Email
        </h2>
        <p className="mt-3 font-serif text-lg text-ink/80">
          You log in with <span className="font-semibold text-ink">{currentEmail}</span>.
        </p>
        {pending && (
          <p className="mt-2 font-serif text-base text-cocoa/80">
            Waiting for you to confirm <span className="font-semibold">{pending}</span>. Check both inboxes for the links.
          </p>
        )}
        <form onSubmit={changeEmail} className="mt-6 space-y-5">
          <div>
            <label htmlFor="new-email" className={labelClass}>
              New email
            </label>
            <input
              id="new-email"
              type="email"
              required
              autoComplete="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className={inputClass}
            />
          </div>
          <Message note={emailNote} />
          <button type="submit" disabled={emailBusy} className={primaryBtn}>
            {emailBusy ? "Sending..." : "Change email"}
          </button>
        </form>
      </section>

      {/* Password */}
      <section className={card} aria-labelledby="password-heading">
        <h2 id="password-heading" className={heading}>
          Password
        </h2>
        <form onSubmit={changePassword} className="mt-6 space-y-5">
          {/* Lets password managers know which account this is */}
          <input type="email" autoComplete="username" value={currentEmail} readOnly hidden />
          <div>
            <label htmlFor="current-password" className={labelClass}>
              Current password
            </label>
            <input
              id="current-password"
              type="password"
              required
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              className={inputClass}
            />
            <Link href="/forgot-password" className="mt-2 inline-block font-serif text-base text-denim underline">
              Forgot it?
            </Link>
          </div>
          <div>
            <label htmlFor="new-password" className={labelClass}>
              New password (min. 8 characters)
            </label>
            <input
              id="new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className={labelClass}>
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputClass}
            />
          </div>
          <Message note={pwNote} />
          <button type="submit" disabled={pwBusy} className={primaryBtn}>
            {pwBusy ? "Saving..." : "Change password"}
          </button>
        </form>
      </section>

      {/* Membership */}
      <section className={card} aria-labelledby="membership-heading">
        <h2 id="membership-heading" className={heading}>
          Membership & billing
        </h2>
        <p className="mt-3 font-serif text-lg text-ink/80">
          See your plan, change it, update your card or cancel from your account page.
        </p>
        <Link href="/account" className={`${outlineBtn} mt-5 inline-block`}>
          Go to my membership
        </Link>
      </section>

      {/* Devices */}
      <section className={card} aria-labelledby="devices-heading">
        <h2 id="devices-heading" className={heading}>
          Devices
        </h2>
        <p className="mt-3 font-serif text-lg text-ink/80">
          Logged in on a shared or old computer? Log out everywhere and log back in only where you need it.
        </p>
        <button type="button" onClick={signOutEverywhere} disabled={outBusy} className={`${outlineBtn} mt-5`}>
          {outBusy ? "Logging out..." : "Log out of all devices"}
        </button>
      </section>

      {/* Delete */}
      <section className={card} aria-labelledby="delete-heading">
        <h2 id="delete-heading" className={heading}>
          Delete account
        </h2>
        <p className="mt-3 font-serif text-lg text-ink/80">
          Want your account and everything in it deleted? Send us a message from your login email and we&apos;ll take care
          of it, including cancelling any membership.
        </p>
        <Link href="/contact" className="mt-4 inline-block font-serif text-lg text-red-800 underline">
          Ask us to delete my account
        </Link>
      </section>
    </div>
  );
}
