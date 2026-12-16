"use client";

import { useState } from "react";
import { categoryIcon } from "./jewelryIcons";

export default function ProductGallery({
  images,
  name,
}: {
  images: string[];
  name: string;
}) {
  // Seeded placehold.co stand-ins count as "no photo".
  const real = images.filter((u) => u && !u.includes("placehold.co"));
  const [active, setActive] = useState(0);
  const current = real[active];
  const Icon = categoryIcon(name);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface-alt shadow-[var(--shadow-soft)]">
        <div className="aspect-square">
          {current ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={current}
              alt={name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full flex-col items-center justify-center gap-3"
              style={{
                background:
                  "radial-gradient(circle at 50% 32%, var(--color-surface), var(--color-surface-alt))",
              }}
            >
              <Icon className="h-24 w-24 text-brand-deep/30" />
              <span className="eyebrow text-silver">925 Sterling Silver</span>
            </div>
          )}
        </div>
      </div>

      {real.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {real.map((url, i) => (
            <button
              key={url}
              onClick={() => setActive(i)}
              className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 transition ${
                i === active ? "border-brand" : "border-line hover:border-brand/50"
              }`}
              aria-label={`View image ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
