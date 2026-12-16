"use client";

import { useEffect, useState } from "react";

// Slim top strip of genuine store benefits — no fabricated discounts.
const MESSAGES = [
  "✦ Hallmarked 925 sterling silver",
  "✦ Free shipping on orders over ₹2,000",
  "✦ Secure checkout · UPI, cards & netbanking",
  "✦ Visit our Jhansi showroom",
];

export default function AnnouncementBar() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % MESSAGES.length), 3500);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="bg-brand-deep text-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-center px-4 py-2 md:px-6">
        {/* Mobile: one rotating line. Desktop: the full set, evenly spread. */}
        <p
          key={i}
          className="animate-[fade_0.5s_ease] text-center text-[0.72rem] font-medium tracking-wide md:hidden"
        >
          {MESSAGES[i]}
        </p>
        <div className="hidden w-full items-center justify-between text-[0.72rem] font-medium tracking-wide md:flex">
          {MESSAGES.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
