"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SlidersIcon } from "@/components/icons";
import {
  FACETS,
  FINISH_SWATCH,
  PRICE_BANDS,
  SORTS,
  optionLabel,
  type FacetKey,
} from "@/lib/taxonomy";
import { activeCount, toQuery, type MultiParam, type ShopState } from "@/lib/shop";
import type { Category } from "@/lib/types";

type Counts = Record<string, Record<string, number>>;

interface Props {
  state: ShopState;
  facets: Counts;
  categories: Category[];
  basePath: string;
  /** On /category/[slug] the category is fixed by the path. */
  lockedCategory?: boolean;
  total: number;
  children: React.ReactNode;
}

/** Shop layout: filter sidebar (desktop) / sheet (mobile), chips, sort, results. */
export default function ShopControls({
  state,
  facets,
  categories,
  basePath,
  lockedCategory = false,
  total,
  children,
}: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [sheet, setSheet] = useState<null | "filter" | "sort">(null);

  function go(next: ShopState) {
    const qs = toQuery({ ...next, page: 1 }, lockedCategory);
    startTransition(() => router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false }));
  }

  const nActive = activeCount(state, lockedCategory);

  return (
    <div className="md:grid md:grid-cols-[230px_1fr] md:gap-8">
      {/* ---- Desktop sidebar ---- */}
      <aside className="hidden md:block">
        <div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-medium text-ink">
              <SlidersIcon className="h-4 w-4" /> Filters
            </span>
            {nActive > 0 && (
              <button
                type="button"
                onClick={() => go(clearAll(state, lockedCategory))}
                className="text-xs text-brand-deep underline-offset-2 hover:underline"
              >
                Clear all
              </button>
            )}
          </div>
          <FilterGroups
            state={state}
            facets={facets}
            categories={categories}
            lockedCategory={lockedCategory}
            onChange={go}
          />
        </div>
      </aside>

      <div>
        {/* ---- Toolbar: count, chips, sort ---- */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <p className="text-sm text-ink-soft">
            {total} {total === 1 ? "piece" : "pieces"}
          </p>
          <label className="hidden items-center gap-2 text-sm text-ink-soft md:flex">
            Sort
            <select
              value={state.sort}
              onChange={(e) => go({ ...state, sort: e.target.value })}
              className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-ink outline-none transition focus:border-brand"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <ActiveChips
          state={state}
          categories={categories}
          lockedCategory={lockedCategory}
          onChange={go}
        />

        <div className={`transition-opacity ${pending ? "opacity-50" : ""}`} aria-busy={pending}>
          {children}
        </div>
      </div>

      {/* ---- Mobile: sticky Filter / Sort bar ---- */}
      <div
        className="fixed inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:hidden"
        style={{ bottom: "calc(62px + env(safe-area-inset-bottom))" }}
      >
        <div className="grid grid-cols-2 divide-x divide-line">
          <button
            type="button"
            onClick={() => setSheet("filter")}
            className="flex items-center justify-center gap-2 py-3 text-sm font-medium text-ink"
          >
            <SlidersIcon className="h-4 w-4" /> Filter
            {nActive > 0 && (
              <span className="rounded-full bg-brand px-1.5 text-[0.65rem] text-surface">
                {nActive}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSheet("sort")}
            className="py-3 text-sm font-medium text-ink"
          >
            Sort: {SORTS.find((s) => s.key === state.sort)?.label}
          </button>
        </div>
      </div>

      {sheet && (
        <MobileSheet
          kind={sheet}
          state={state}
          facets={facets}
          categories={categories}
          lockedCategory={lockedCategory}
          onClose={() => setSheet(null)}
          onApply={(next) => {
            setSheet(null);
            go(next);
          }}
        />
      )}
    </div>
  );
}

function clearAll(s: ShopState, keepCategory: boolean): ShopState {
  return {
    ...s,
    category: keepCategory ? s.category : [],
    finish: [],
    audience: [],
    occasions: [],
    styles: [],
    stones: [],
    gift_for: [],
    price: "",
    bestseller: false,
    q: s.q,
  };
}

function toggle(s: ShopState, key: MultiParam, value: string): ShopState {
  const cur = s[key];
  return { ...s, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value] };
}

/* ------------------------------------------------------------------ */

function FilterGroups({
  state,
  facets,
  categories,
  lockedCategory,
  onChange,
}: {
  state: ShopState;
  facets: Counts;
  categories: Category[];
  lockedCategory: boolean;
  onChange: (s: ShopState) => void;
}) {
  const catCounts = facets.category ?? {};
  const shownCats = categories.filter(
    (c) => (catCounts[c.slug] ?? 0) > 0 || state.category.includes(c.slug),
  );

  return (
    <div className="divide-y divide-line border-y border-line">
      {!lockedCategory && shownCats.length > 0 && (
        <Group title="Category" defaultOpen>
          {shownCats.map((c) => (
            <Check
              key={c.slug}
              label={c.name}
              count={catCounts[c.slug]}
              checked={state.category.includes(c.slug)}
              onChange={() => onChange(toggle(state, "category", c.slug))}
            />
          ))}
        </Group>
      )}

      <Group title="Price" defaultOpen>
        {PRICE_BANDS.map((b) => (
          <Check
            key={b.key}
            radio
            label={b.label}
            checked={state.price === b.key}
            onChange={() => onChange({ ...state, price: state.price === b.key ? "" : b.key })}
          />
        ))}
      </Group>

      {FACETS.map((f) => {
        const counts = facets[f.key] ?? {};
        const opts = f.options.filter(
          (o) => (counts[o.key] ?? 0) > 0 || state[f.key].includes(o.key),
        );
        if (opts.length === 0) return null;
        return (
          <Group key={f.key} title={f.label} defaultOpen={f.key === "finish" || f.key === "audience"}>
            {opts.map((o) => (
              <Check
                key={o.key}
                label={o.label}
                count={counts[o.key]}
                swatch={f.key === "finish" ? FINISH_SWATCH[o.key] : undefined}
                checked={state[f.key].includes(o.key)}
                onChange={() => onChange(toggle(state, f.key, o.key))}
              />
            ))}
          </Group>
        );
      })}

      {(facets.bestseller?.yes ?? 0) > 0 && (
        <Group title="Collections" defaultOpen>
          <Check
            label="Bestsellers"
            count={facets.bestseller?.yes}
            checked={state.bestseller}
            onChange={() => onChange({ ...state, bestseller: !state.bestseller })}
          />
        </Group>
      )}
    </div>
  );
}

function Group({
  title,
  defaultOpen = false,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="group py-3">
      <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <span className="text-ink-soft transition group-open:rotate-45" aria-hidden>
          +
        </span>
      </summary>
      <div className="mt-2.5 flex flex-col gap-1.5">{children}</div>
    </details>
  );
}

function Check({
  label,
  count,
  checked,
  onChange,
  swatch,
  radio = false,
}: {
  label: string;
  count?: number;
  checked: boolean;
  onChange: () => void;
  swatch?: string;
  radio?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1 text-sm text-ink-soft transition hover:text-ink">
      <input
        type={radio ? "radio" : "checkbox"}
        checked={checked}
        onChange={onChange}
        onClick={radio && checked ? onChange : undefined}
        className="h-4 w-4 accent-[var(--color-brand)]"
      />
      {swatch && (
        <span
          className="h-4 w-4 flex-shrink-0 rounded-full border border-black/10 shadow-inner"
          style={{ background: swatch }}
        />
      )}
      <span className={checked ? "font-medium text-ink" : ""}>{label}</span>
      {count !== undefined && <span className="ml-auto text-xs text-silver">{count}</span>}
    </label>
  );
}

function ActiveChips({
  state,
  categories,
  lockedCategory,
  onChange,
}: {
  state: ShopState;
  categories: Category[];
  lockedCategory: boolean;
  onChange: (s: ShopState) => void;
}) {
  const chips: { label: string; next: ShopState }[] = [];
  if (!lockedCategory)
    for (const slug of state.category)
      chips.push({
        label: categories.find((c) => c.slug === slug)?.name ?? slug,
        next: toggle(state, "category", slug),
      });
  if (state.price)
    chips.push({
      label: PRICE_BANDS.find((b) => b.key === state.price)?.label ?? state.price,
      next: { ...state, price: "" },
    });
  for (const f of FACETS)
    for (const k of state[f.key])
      chips.push({ label: optionLabel(f.key as FacetKey, k), next: toggle(state, f.key, k) });
  if (state.bestseller) chips.push({ label: "Bestsellers", next: { ...state, bestseller: false } });
  if (state.q) chips.push({ label: `“${state.q}”`, next: { ...state, q: "" } });

  if (chips.length === 0) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <button
          key={c.label}
          type="button"
          onClick={() => onChange(c.next)}
          className="flex items-center gap-1.5 rounded-full border border-brand/40 bg-surface-alt px-3 py-1 text-xs text-ink transition hover:border-brand"
          aria-label={`Remove filter ${c.label}`}
        >
          {c.label} <span aria-hidden className="text-ink-soft">×</span>
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={() => onChange(clearAll(state, lockedCategory))}
          className="px-1 text-xs text-brand-deep underline-offset-2 hover:underline"
        >
          Clear all
        </button>
      )}
    </div>
  );
}

function MobileSheet({
  kind,
  state,
  facets,
  categories,
  lockedCategory,
  onClose,
  onApply,
}: {
  kind: "filter" | "sort";
  state: ShopState;
  facets: Counts;
  categories: Category[];
  lockedCategory: boolean;
  onClose: () => void;
  onApply: (s: ShopState) => void;
}) {
  // Filters are drafted in the sheet and applied together ("Show results").
  const [draft, setDraft] = useState(state);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute inset-0 bg-ink/40 animate-[fade_0.2s_ease-out]"
      />
      <div className="absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-2xl bg-bg shadow-[var(--shadow-lift)] animate-[rise_0.25s_ease-out]">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <span className="font-display text-lg text-ink">
            {kind === "filter" ? "Filter" : "Sort by"}
          </span>
          <button type="button" onClick={onClose} className="text-sm text-ink-soft">
            Close
          </button>
        </div>

        {kind === "sort" ? (
          <div className="flex flex-col p-3">
            {SORTS.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => onApply({ ...state, sort: s.key })}
                className={`rounded-lg px-3 py-3 text-left text-sm ${
                  state.sort === s.key ? "bg-surface-alt font-medium text-brand-deep" : "text-ink"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              <FilterGroups
                state={draft}
                facets={facets}
                categories={categories}
                lockedCategory={lockedCategory}
                onChange={setDraft}
              />
            </div>
            <div className="grid grid-cols-2 gap-3 border-t border-line p-4">
              <button
                type="button"
                onClick={() => setDraft(clearAll(draft, lockedCategory))}
                className="rounded-full border border-line py-2.5 text-sm text-ink"
              >
                Clear all
              </button>
              <button
                type="button"
                onClick={() => onApply(draft)}
                className="rounded-full bg-brand py-2.5 text-sm font-medium text-surface"
              >
                Show results
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
