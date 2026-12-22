"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { PincodeInfo } from "@/lib/types";
import { MapPinIcon, TruckIcon } from "@/components/icons";

const inr = (v: string) => `₹${Number(v).toLocaleString("en-IN")}`;

/** "Check delivery to your pincode" — product page and shipping page. */
export default function PincodeCheck({ className = "" }: { className?: string }) {
  const [pin, setPin] = useState("");
  const [info, setInfo] = useState<PincodeInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!/^[1-9]\d{5}$/.test(pin)) {
      setError("Enter a valid 6-digit pincode.");
      return;
    }
    setBusy(true);
    try {
      const r = await api<PincodeInfo>(`/api/pincode/${pin}`);
      if (!r.valid) setError("We couldn't find that pincode. Please check it.");
      else setInfo(r);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't check right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`rounded-[--radius-card] border border-line bg-surface p-4 ${className}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-ink">
        <MapPinIcon className="h-4 w-4 text-brand" />
        Check delivery to your pincode
      </p>
      <form onSubmit={check} className="mt-3 flex gap-2">
        <input
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          placeholder="e.g. 284003"
          aria-label="Pincode"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />
        <button
          type="submit"
          disabled={busy}
          className="shrink-0 rounded-full border border-brand px-5 py-2 text-sm font-medium text-brand-deep transition hover:bg-brand hover:text-surface disabled:opacity-50"
        >
          {busy ? "Checking…" : "Check"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      {info && (
        <ul className="mt-3 space-y-1.5 text-sm text-ink-soft">
          <li className="flex items-start gap-2">
            <TruckIcon className="mt-0.5 h-4 w-4 shrink-0 text-good" />
            <span>
              Delivers to{" "}
              <span className="font-medium text-ink">
                {info.place ? `${info.place}${info.state ? `, ${info.state}` : ""}` : info.pincode}
              </span>{" "}
              in about <span className="font-medium text-ink">{info.delivery_days}</span>.
            </span>
          </li>
          <li className="pl-6">
            Free delivery on orders of {inr(info.free_shipping_threshold)} and above
            (otherwise {inr(info.shipping_fee)}).
          </li>
          {info.express_available && (
            <li className="pl-6">Need it sooner? Express delivery is available. Message us on WhatsApp.</li>
          )}
        </ul>
      )}
    </div>
  );
}
