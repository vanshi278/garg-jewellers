"use client";

import { FACETS, FINISH_SWATCH, type FacetKey } from "@/lib/taxonomy";

/** Tag values the owner sets on a product (mirrors the backend facets). */
export interface FacetValues {
  finish: string;
  audience: string[];
  occasions: string[];
  styles: string[];
  stones: string[];
  gift_for: string[];
  is_bestseller: boolean;
}

export const EMPTY_FACETS: FacetValues = {
  finish: "", // no default: a wrong colour here makes wrong AI photos
  audience: [],
  occasions: [],
  styles: [],
  stones: [],
  gift_for: [],
  is_bestseller: false,
};

type MultiKey = Exclude<FacetKey, "finish">;

/** Tap-to-toggle chips for every filter facet (big touch targets for phone use). */
export default function FacetPicker({
  value,
  onChange,
}: {
  value: FacetValues;
  onChange: (next: FacetValues) => void;
}) {
  function toggle(facet: MultiKey, key: string) {
    const cur = value[facet];
    onChange({
      ...value,
      [facet]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key],
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {FACETS.map((f) => (
        <div key={f.key}>
          <p className="text-[0.65rem] uppercase tracking-wide text-[#a98d68]">
            {f.label}
            <span className="ml-2 normal-case tracking-normal text-[#7d6648]">{f.hint}</span>
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {f.options.map((o) => {
              const on =
                f.key === "finish"
                  ? value.finish === o.key
                  : value[f.key as MultiKey].includes(o.key);
              return (
                <button
                  key={o.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    f.key === "finish"
                      ? onChange({ ...value, finish: o.key })
                      : toggle(f.key as MultiKey, o.key)
                  }
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition ${
                    on
                      ? "border-[#d9a968] bg-[#8a5a34] text-white"
                      : "border-[#3a2b1e] bg-[#2c2015] text-[#cbb592] hover:border-[#8a5a34]"
                  }`}
                >
                  {f.key === "finish" && (
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/20"
                      style={{ background: FINISH_SWATCH[o.key] }}
                    />
                  )}
                  {on && f.key !== "finish" && <span aria-hidden>✓</span>}
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <label className="flex cursor-pointer items-center gap-2 text-sm text-[#f2e8da]">
        <input
          type="checkbox"
          checked={value.is_bestseller}
          onChange={(e) => onChange({ ...value, is_bestseller: e.target.checked })}
          className="h-4 w-4 accent-[#8a5a34]"
        />
        Mark as <b className="font-medium text-[#d9a968]">Bestseller</b>
        <span className="text-[0.7rem] text-[#a98d68]">
          — shows a badge and appears in Bestsellers
        </span>
      </label>
    </div>
  );
}
