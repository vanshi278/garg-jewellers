"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { parseAmount } from "@/lib/format";
import type { AdminProduct, Category } from "@/lib/types";

const input =
  "w-full rounded-lg border border-[#3a2b1e] bg-[#2c2015] px-3 py-2 text-sm text-[#f2e8da] outline-none focus:border-[#8a5a34]";
const label = "flex flex-col gap-1 text-xs text-[#a98d68]";

/** Name, category, shop price, real size, and whether customers can see it. */
export default function ProductDetailsEditor({
  detail,
  categories,
  token,
  onChange,
}: {
  detail: AdminProduct;
  categories: Category[];
  token: string | null;
  onChange: (d: AdminProduct) => void;
}) {
  const start = {
    name: detail.name,
    category_id: String(detail.category.id),
    base_price: String(Number(detail.base_price)),
    tryon_size_mm: detail.tryon_size_mm === null ? "" : String(Number(detail.tryon_size_mm)),
  };
  const [f, setF] = useState(start);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = JSON.stringify(f) !== JSON.stringify(start);

  async function patch(body: object) {
    setBusy(true);
    setError(null);
    try {
      onChange(
        await api<AdminProduct>(`/api/admin/products/${detail.id}`, {
          method: "PATCH",
          token,
          body: JSON.stringify(body),
        }),
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const price = parseAmount(f.base_price);
    const size = f.tryon_size_mm.trim() ? parseAmount(f.tryon_size_mm) : null;
    if (!f.name.trim()) return setError("The product needs a name.");
    if (!(price > 0)) return setError("Please enter the price as a number, for example 8800.");
    if (size !== null && !(size > 0 && size <= 500)) return setError("The size must be between 1 and 500 mm.");
    const ok = await patch({
      name: f.name.trim(),
      category_id: Number(f.category_id),
      base_price: price,
      tryon_size_mm: size,
    });
    if (ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  return (
    <div className="mt-4 rounded-lg border border-[#3a2b1e] bg-[#1b130d] p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[0.7rem] uppercase tracking-wide text-[#d9a968]">Product details</p>
        <div className="flex items-center gap-3 text-xs">
          <span className={detail.is_active ? "text-[#9cc9a8]" : "text-[#f0b98f]"}>
            {detail.is_active ? "● In the shop" : "○ Hidden from customers"}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ is_active: !detail.is_active })}
            className="rounded-full border border-[#5a4326] px-3 py-1.5 text-[#e9d8bf] hover:border-[#8a5a34] disabled:opacity-50"
          >
            {detail.is_active ? "Hide from shop" : "Show in shop"}
          </button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className={label}>
          Name
          <input className={input} value={f.name} maxLength={200} onChange={set("name")} />
        </label>
        <label className={label}>
          Category
          <select className={input} value={f.category_id} onChange={set("category_id")}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className={label}>
          Price shown in the shop list (₹)
          <input className={input} inputMode="decimal" value={f.base_price} onChange={set("base_price")} />
        </label>
        <label className={label}>
          Real size of the piece (mm, optional)
          <input className={input} inputMode="decimal" value={f.tryon_size_mm} placeholder="e.g. 35" onChange={set("tryon_size_mm")} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={save}
          disabled={!dirty || busy}
          className="rounded-full bg-[#8a5a34] px-5 py-2 text-sm font-medium text-white hover:bg-[#a06a3e] disabled:opacity-40"
        >
          {saved && !dirty ? "Saved ✓" : busy ? "Saving…" : "Save details"}
        </button>
        {dirty && !busy && <span className="text-xs text-[#d9a968]">Not saved yet</span>}
        {error && <span className="text-sm text-[#e29b84]">{error}</span>}
      </div>
    </div>
  );
}
