"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { SlidersIcon } from "@/components/icons";
import type { ProductCard as ProductCardType } from "@/lib/types";

type SortKey = "featured" | "price_asc" | "price_desc" | "name";

const PRICE_RANGES: { label: string; min: number; max: number }[] = [
  { label: "Under ₹1,500", min: 0, max: 1500 },
  { label: "₹1,500 – ₹3,000", min: 1500, max: 3000 },
  { label: "₹3,000 – ₹5,000", min: 3000, max: 5000 },
  { label: "Above ₹5,000", min: 5000, max: Infinity },
];

const SORTS: { value: SortKey; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "name", label: "Name: A–Z" },
];

export default function CategoryBrowser({
  items,
}: {
  items: ProductCardType[];
}) {
  const [range, setRange] = useState<number | null>(null); // index into PRICE_RANGES
  const [sort, setSort] = useState<SortKey>("featured");

  const shown = useMemo(() => {
    let list = items;
    if (range !== null) {
      const { min, max } = PRICE_RANGES[range];
      list = list.filter((p) => {
        const price = parseFloat(p.base_price);
        return price >= min && price < max;
      });
    }
    const sorted = [...list];
    switch (sort) {
      case "price_asc":
        sorted.sort((a, b) => parseFloat(a.base_price) - parseFloat(b.base_price));
        break;
      case "price_desc":
        sorted.sort((a, b) => parseFloat(b.base_price) - parseFloat(a.base_price));
        break;
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break; // featured = original order
    }
    return sorted;
  }, [items, range, sort]);

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-5 flex flex-col gap-3 border-y border-line py-3 md:flex-row md:items-center md:justify-between">
        {/* Price chips */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
          <span className="hidden items-center gap-1.5 pr-1 text-sm text-ink-soft md:flex">
            <SlidersIcon className="h-4 w-4" /> Price
          </span>
          <button
            type="button"
            onClick={() => setRange(null)}
            className={`flex-shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${
              range === null
                ? "border-brand bg-brand text-surface"
                : "border-line bg-surface text-ink-soft hover:border-brand"
            }`}
          >
            All
          </button>
          {PRICE_RANGES.map((r, i) => (
            <button
              key={r.label}
              type="button"
              onClick={() => setRange(range === i ? null : i)}
              className={`flex-shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${
                range === i
                  ? "border-brand bg-brand text-surface"
                  : "border-line bg-surface text-ink-soft hover:border-brand"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        {/* Sort */}
        <label className="flex flex-shrink-0 items-center gap-2 text-sm text-ink-soft">
          <span className="hidden md:inline">Sort</span>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink outline-none transition focus:border-brand"
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mb-4 text-sm text-ink-soft">
        {shown.length} {shown.length === 1 ? "piece" : "pieces"}
      </p>

      {shown.length === 0 ? (
        <p className="rounded-[--radius-card] border border-line bg-surface p-8 text-center text-ink-soft">
          No pieces in this price range — try another.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {shown.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
