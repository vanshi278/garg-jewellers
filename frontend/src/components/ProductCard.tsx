"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatPrice } from "@/lib/format";
import { realPhotos, sized } from "@/lib/images";
import { HeartIcon } from "./icons";
import { CategoryIcon } from "./jewelryIcons";
import { FINISH_SWATCH, optionLabel } from "@/lib/taxonomy";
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
  // No real photo → a branded card. On phones the photos swipe inside the card;
  // on laptops the second one fades in on hover.
  const photos = realPhotos(product.images).slice(0, 4);
  const image = photos[0];
  const hoverImage = photos[1];
  const [shown, setShown] = useState(0);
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
    <div className="reveal group relative">
      <Link
        href={`/product/${product.slug}`}
        className="flex flex-col overflow-hidden rounded-[--radius-card] border border-line bg-surface transition hover:-translate-y-0.5 hover:shadow-md"
      >
        <div className="relative aspect-square overflow-hidden bg-surface-alt">
          {image ? (
            <>
              <div
                className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [@media(hover:hover)]:overflow-hidden"
                onScroll={(e) =>
                  setShown(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
                }
              >
                {photos.map((url, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={url}
                    src={sized(url, 600)}
                    alt={i === 0 ? product.name : ""}
                    className="h-full w-full flex-shrink-0 snap-center snap-always object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ))}
              </div>
              {photos.length > 1 && (
                <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1 [@media(hover:hover)]:hidden">
                  {photos.map((u, i) => (
                    <span
                      key={u}
                      className={`h-1.5 rounded-full transition-all ${
                        i === shown ? "w-4 bg-brand ring-1 ring-white/70" : "w-1.5 bg-white ring-1 ring-black/25"
                      }`}
                    />
                  ))}
                </div>
              )}
              {hoverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={sized(hoverImage, 600)}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 hidden h-full w-full object-cover opacity-0 transition duration-500 group-hover:opacity-100 [@media(hover:hover)]:block"
                  loading="lazy"
                />
              )}
            </>
          ) : (
            <div
              className="flex h-full w-full flex-col items-center justify-center gap-2"
              style={{
                background:
                  "radial-gradient(circle at 50% 32%, var(--color-surface), var(--color-surface-alt))",
              }}
            >
              <CategoryIcon name={product.name} className="h-14 w-14 text-brand-deep/30 transition duration-500 group-hover:scale-105 group-hover:text-brand-deep/45" />
              <span className="eyebrow text-[0.55rem] text-silver">
                925 Silver
              </span>
            </div>
          )}
          {!product.in_stock ? (
            <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-wide text-surface">
              Sold out
            </span>
          ) : (
            product.is_bestseller && (
              <span
                className="absolute left-3 top-3 rounded-full px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-wide text-brand-deep shadow-sm"
                style={{ background: "linear-gradient(135deg,#fbeecb,#e7c66b)" }}
              >
                ★ Bestseller
              </span>
            )
          )}
        </div>
        <div className="flex flex-1 flex-col gap-1 p-3.5">
          <h3 className="font-display text-[0.95rem] font-medium leading-snug text-ink">
            {product.name}
          </h3>
          <p className="eyebrow flex items-center gap-1.5 text-[0.6rem] text-silver">
            {product.finish && product.finish !== "silver" && (
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/10"
                style={{ background: FINISH_SWATCH[product.finish] }}
                title={optionLabel("finish", product.finish)}
              />
            )}
            {product.finish && product.finish !== "silver"
              ? `${optionLabel("finish", product.finish)} · 925 Silver`
              : product.metal}
          </p>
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
