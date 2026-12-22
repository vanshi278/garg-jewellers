"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

const MIN_LENGTH = 10;

export default function OwnerPasswordPage() {
  const { user, changeOwnerPassword } = useAuth();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (next.length < MIN_LENGTH) {
      setError(`Use at least ${MIN_LENGTH} characters for the new password.`);
      return;
    }
    if (next !== again) {
      setError("The two new passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await changeOwnerPassword(current, next);
      setCurrent("");
      setNext("");
      setAgain("");
      setDone(true);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "Your session has ended. Please sign in again."
          : err instanceof ApiError
            ? err.message
            : "Couldn't reach the server. Your password may not have changed, so please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md">
      <h1 className="font-[family-name:var(--font-fraunces)] text-2xl">Change password</h1>
      <p className="mt-1 text-sm text-[#a98d68]">
        For the owner account {user?.email}. Every other device signed in to this
        dashboard will be signed out.
      </p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        {/* Lets password managers save the new password against the right login. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={user?.email ?? ""}
          readOnly
          hidden
        />
        <PasswordField
          label="Current password"
          value={current}
          onChange={setCurrent}
          show={show}
          autoComplete="current-password"
        />
        <PasswordField
          label={`New password (at least ${MIN_LENGTH} characters)`}
          value={next}
          onChange={setNext}
          show={show}
          autoComplete="new-password"
        />
        <PasswordField
          label="New password again"
          value={again}
          onChange={setAgain}
          show={show}
          autoComplete="new-password"
        />
        <label className="flex items-center gap-2 text-sm text-[#c7b7a2]">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Show passwords
        </label>

        {error && (
          <p role="alert" className="text-sm text-[#e29b84]">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="text-sm text-[#9fc7a8]">
            Password changed. Use the new one next time you sign in.
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="rounded-full bg-[#8a5a34] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#a06a3e] disabled:opacity-50"
        >
          {busy ? "Changing…" : "Change password"}
        </button>
      </form>
    </div>
  );
}

function PasswordField({
  label,
  value,
  onChange,
  show,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  show: boolean;
  autoComplete: string;
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-[#c7b7a2]">{label}</span>
      <input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        autoComplete={autoComplete}
        className="rounded-lg border border-[#3a2b1e] bg-[#2c2015] px-3 py-2.5 text-[#f2e8da] outline-none focus:border-[#8a5a34]"
      />
    </label>
  );
}
