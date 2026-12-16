"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { HeartIcon } from "./icons";
import type { ProductCard as ProductCardType } from "@/lib/types";

const WISHLIST_KEY = "garg_wishlist";

function readWishlist(): string[] {
  try {
    return JSON.parse(localStorage.getItem(WISHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

export default function ProductCard({ product }: { product: ProductCardType }) {
  const image = product.images[0];
  const hoverImage = product.images[1];
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    // Read per-viewer wishlist after mount (localStorage is client-only).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(readWishlist().includes(product.slug));
  }, [product.slug]);

  function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    try {
      const list = readWishlist();
      const next = list.includes(product.slug)
        ? list.filter((s) => s !== product.slug)
        : [...list, product.slug];
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      setSaved(next.includes(product.slug));
    } catch {
      /* storage unavailable — leave UI as-is */
    }
  }

  return (
    <div className="group relative">
      <Link
        href={`/product/${product.slug}`}
        className="flex flex-col overflow-hidden rounded-[--radius-card] border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative aspect-square overflow-hidden bg-surface-alt">
          {image ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt={product.name}
                className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                  hoverImage ? "group-hover:opacity-0" : ""
                }`}
                loading="lazy"
              />
              {hoverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={hoverImage}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100"
                  loading="lazy"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center text-silver">
              925 Silver
            </div>
          )}
          {!product.in_stock && (
            <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-wide text-surface">
              Sold out
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3.5">
          <h3 className="font-display text-[0.95rem] font-medium leading-snug text-ink">
            {product.name}
          </h3>
          <p className="eyebrow text-[0.6rem] text-silver">{product.metal}</p>
          <div className="mt-auto flex items-baseline gap-1.5 pt-2">
            <span className="text-[0.7rem] text-ink-soft">from</span>
            <span className="font-medium text-brand-deep">
              {formatPrice(product.base_price)}
            </span>
          </div>
        </div>
      </Link>

      {/* Wishlist — sibling of the Link to avoid nested interactive elements. */}
      <button
        type="button"
        onClick={toggleWishlist}
        aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
        aria-pressed={saved}
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-surface/90 text-ink-soft shadow-sm backdrop-blur transition hover:text-brand-deep"
      >
        <HeartIcon
          className="h-[18px] w-[18px]"
          fill={saved ? "currentColor" : "none"}
          style={saved ? { color: "var(--color-brand)" } : undefined}
        />
      </button>
    </div>
  );
}
