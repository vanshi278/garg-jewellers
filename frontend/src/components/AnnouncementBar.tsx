"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { isBareRoute } from "@/lib/chrome";

// Slim top strip of genuine store benefits — no fabricated discounts.
const MESSAGES = [
  "Hallmarked 925 sterling silver",
  "Free delivery across India above ₹1,999",
  "Easy returns with unboxing video",
  "Secure checkout · UPI, cards & netbanking",
  "Visit our Jhansi showroom",
];

function Sparkle() {
  return <span className="text-gold-soft">✦</span>;
}

export default function AnnouncementBar() {
  const [i, setI] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    // Gentle, unhurried rotation (no harsh flashing).
    const id = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 4800);
    return () => clearInterval(id);
  }, []);

  if (isBareRoute(pathname)) return null;

  return (
    <div
      className="text-surface"
      style={{
        background:
          "linear-gradient(90deg, var(--color-brand-deep), var(--color-plum) 55%, var(--color-brand-deep))",
      }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-2 md:px-6">
        {/* Mobile: one gently cross-fading line. */}
        <p
          key={i}
          className="flex animate-[fade_0.7s_ease] items-center gap-2 text-center text-[0.72rem] font-medium tracking-wide md:hidden"
        >
          <Sparkle /> {MESSAGES[i]}
        </p>
        {/* Desktop: the full set, gold-dotted. */}
        <div className="hidden w-full items-center justify-center gap-6 text-[0.72rem] font-medium tracking-wide md:flex">
          {MESSAGES.map((m, idx) => (
            <span key={m} className="flex items-center gap-6">
              {idx > 0 && <Sparkle />}
              <span>{m}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
