"use client";

import { useState } from "react";
import type { ConfirmationResult } from "firebase/auth";
import { useAuth } from "@/lib/auth-context";
import { useConfig } from "@/lib/config-context";
import { PhoneIcon } from "@/components/icons";

function GoogleLogo({ className = "" }: { className?: string }) {
  // Google's multi-colour "G" (brand mark, used as Google requires).
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2.5 outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

/**
 * "Continue with Google" and "Continue with mobile number" (SMS OTP).
 * Both create the account automatically on first use. Renders nothing until
 * the store has switched these on (backend /api/config → firebase).
 */
export default function QuickSignIn({ onDone }: { onDone: () => void }) {
  const config = useConfig();
  const { firebaseLogin } = useAuth();
  const fb = config?.firebase ?? null;

  const [mode, setMode] = useState<"choose" | "phone" | "otp">("choose");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!fb) return null;
  const cfg = fb;

  async function friendly(err: unknown): Promise<string> {
    const { firebaseErrorMessage } = await import("@/lib/firebase");
    return firebaseErrorMessage(err);
  }

  async function google() {
    setError(null);
    setBusy("google");
    try {
      const { googleIdToken } = await import("@/lib/firebase");
      const idToken = await googleIdToken(cfg);
      await firebaseLogin(idToken);
      onDone();
    } catch (err) {
      const msg =
        (err as { code?: string })?.code !== undefined
          ? await friendly(err)
          : err instanceof Error
            ? err.message
            : "Sign-in didn't complete. Please try again.";
      if (msg) setError(msg);
    } finally {
      setBusy(null);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter your 10-digit Indian mobile number.");
      return;
    }
    setBusy("send");
    try {
      const { sendOtp } = await import("@/lib/firebase");
      setConfirm(await sendOtp(cfg, `+91${digits}`, "otp-send-button"));
      setMode("otp");
    } catch (err) {
      setError((await friendly(err)) || "Couldn't send the code. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm) return;
    setError(null);
    setBusy("verify");
    try {
      const cred = await confirm.confirm(code.trim());
      const idToken = await cred.user.getIdToken();
      await firebaseLogin(idToken, name.trim() || undefined);
      onDone();
    } catch (err) {
      const msg =
        (err as { code?: string })?.code !== undefined
          ? await friendly(err)
          : err instanceof Error
            ? err.message
            : "";
      setError(msg || "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {mode === "choose" && (
        <>
          <button
            type="button"
            onClick={google}
            disabled={busy !== null}
            className="flex items-center justify-center gap-3 rounded-full border border-line bg-surface px-6 py-3 text-sm font-medium text-ink transition hover:border-brand hover:bg-surface-alt disabled:opacity-60"
          >
            <GoogleLogo className="h-5 w-5" />
            {busy === "google" ? "Opening Google…" : "Continue with Google"}
          </button>
          {cfg.phone && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("phone");
              }}
              disabled={busy !== null}
              className="flex items-center justify-center gap-3 rounded-full border border-line bg-surface px-6 py-3 text-sm font-medium text-ink transition hover:border-brand hover:bg-surface-alt disabled:opacity-60"
            >
              <PhoneIcon className="h-5 w-5 text-brand" />
              Continue with mobile number
            </button>
          )}
        </>
      )}

      {mode === "phone" && (
        <form onSubmit={send} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-alt/60 p-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">Mobile number</span>
            <div className="flex items-stretch overflow-hidden rounded-lg border border-line bg-surface focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
              <span className="flex items-center border-r border-line px-3 text-ink-soft">+91</span>
              <input
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={14}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98765 43210"
                required
                autoFocus
                className="w-full bg-transparent px-3 py-2.5 outline-none"
              />
            </div>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-ink-soft">
              Your name <span className="text-silver">(for new accounts)</span>
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              maxLength={120}
              className={inputCls}
            />
          </label>
          <button
            id="otp-send-button"
            type="submit"
            disabled={busy !== null}
            className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-surface transition hover:bg-brand-deep disabled:opacity-50"
          >
            {busy === "send" ? "Sending code…" : "Send OTP"}
          </button>
          <button
            type="button"
            onClick={() => setMode("choose")}
            className="text-xs text-ink-soft underline"
          >
            Back
          </button>
        </form>
      )}

      {mode === "otp" && (
        <form onSubmit={verify} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface-alt/60 p-4">
          <p className="text-sm text-ink-soft">
            We sent a 6-digit code to <span className="font-medium text-ink">+91 {phone.replace(/\D/g, "").slice(-10)}</span>.
          </p>
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="••••••"
            required
            autoFocus
            className={`${inputCls} text-center text-lg tracking-[0.5em]`}
          />
          <button
            type="submit"
            disabled={busy !== null || code.length !== 6}
            className="rounded-full bg-brand px-6 py-3 text-sm font-medium text-surface transition hover:bg-brand-deep disabled:opacity-50"
          >
            {busy === "verify" ? "Verifying…" : "Verify & continue"}
          </button>
          <button
            type="button"
            onClick={() => {
              setCode("");
              setMode("phone");
            }}
            className="text-xs text-ink-soft underline"
          >
            Change number or resend code
          </button>
        </form>
      )}

      {error && <p className="text-sm text-danger">{error}</p>}

      <div className="my-3 flex items-center gap-4 text-xs text-silver">
        <span className="h-px flex-1 bg-line" />
        or use email
        <span className="h-px flex-1 bg-line" />
      </div>
    </div>
  );
}
