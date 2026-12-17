// URL <-> filter state for the shop listing. Every filter lives in the URL so
// filtered pages are shareable, back/forward works, and the server renders them.
import {
  FACETS,
  PRICE_BANDS,
  SORTS,
  optionLabel,
  type FacetKey,
} from "./taxonomy";

export type MultiParam = "category" | FacetKey;

export interface ShopState {
  category: string[];
  finish: string[];
  audience: string[];
  occasions: string[];
  styles: string[];
  stones: string[];
  gift_for: string[];
  price: string; // PRICE_BANDS key, or ""
  bestseller: boolean;
  sort: string;
  page: number;
  q: string;
}

export const MULTI_PARAMS: MultiParam[] = ["category", ...FACETS.map((f) => f.key)];

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

function list(v: string | string[] | undefined): string[] {
  const parts = (Array.isArray(v) ? v.join(",") : (v ?? "")).split(",");
  return [...new Set(parts.map((s) => s.trim()).filter(Boolean))];
}

export function parseShopParams(sp: RawParams): ShopState {
  const sort = first(sp.sort);
  const price = first(sp.price);
  const page = parseInt(first(sp.page), 10);
  return {
    category: list(sp.category),
    finish: list(sp.finish),
    audience: list(sp.audience),
    occasions: list(sp.occasions),
    styles: list(sp.styles),
    stones: list(sp.stones),
    gift_for: list(sp.gift_for),
    price: PRICE_BANDS.some((b) => b.key === price) ? price : "",
    bestseller: first(sp.bestseller) === "1" || first(sp.bestseller) === "true",
    sort: SORTS.some((s) => s.key === sort) ? sort : "featured",
    page: Number.isFinite(page) && page > 1 ? page : 1,
    q: first(sp.q).slice(0, 80),
  };
}

/** Querystring for the storefront URL (omits defaults). */
export function toQuery(s: ShopState, omitCategory = false): string {
  const qs = new URLSearchParams();
  for (const k of MULTI_PARAMS) {
    if (k === "category" && omitCategory) continue;
    if (s[k].length) qs.set(k, s[k].join(","));
  }
  if (s.price) qs.set("price", s.price);
  if (s.bestseller) qs.set("bestseller", "1");
  if (s.q) qs.set("q", s.q);
  if (s.sort !== "featured") qs.set("sort", s.sort);
  if (s.page > 1) qs.set("page", String(s.page));
  return qs.toString();
}

/** Querystring for the backend /api/products call. */
export function toApiQuery(s: ShopState, pageSize: number): string {
  const qs = new URLSearchParams();
  for (const k of MULTI_PARAMS) if (s[k].length) qs.set(k, s[k].join(","));
  const band = PRICE_BANDS.find((b) => b.key === s.price);
  if (band) {
    qs.set("min_price", String(band.min));
    if (band.max !== null) qs.set("max_price", String(band.max));
  }
  if (s.bestseller) qs.set("bestseller", "true");
  if (s.q) qs.set("q", s.q);
  qs.set("sort", s.sort);
  qs.set("page", String(s.page));
  qs.set("page_size", String(pageSize));
  return qs.toString();
}

export function activeCount(s: ShopState, omitCategory = false): number {
  return (
    MULTI_PARAMS.reduce(
      (n, k) => n + (k === "category" && omitCategory ? 0 : s[k].length),
      0,
    ) +
    (s.price ? 1 : 0) +
    (s.bestseller ? 1 : 0)
  );
}

/** A friendly page title when exactly one filter is applied (GIVA-style landing). */
export function shopTitle(s: ShopState, categoryName?: string): { title: string; eyebrow: string } {
  if (categoryName) return { title: categoryName, eyebrow: "Collection" };
  if (s.q) return { title: `Results for “${s.q}”`, eyebrow: "Search" };
  const picks: [FacetKey | "bestseller" | "price", string][] = [];
  for (const f of FACETS) for (const k of s[f.key]) picks.push([f.key, k]);
  if (s.bestseller) picks.push(["bestseller", "1"]);
  if (s.price) picks.push(["price", s.price]);
  if (picks.length !== 1 || s.category.length > 0)
    return { title: "All jewellery", eyebrow: "Shop" };

  const [facet, key] = picks[0];
  switch (facet) {
    case "bestseller":
      return { title: "Bestsellers", eyebrow: "Most loved" };
    case "price":
      return {
        title: PRICE_BANDS.find((b) => b.key === key)!.label,
        eyebrow: "Shop by budget",
      };
    case "audience":
      return { title: `For ${optionLabel("audience", key)}`, eyebrow: "Shop for" };
    case "gift_for":
      return { title: `Gifts for ${optionLabel("gift_for", key)}`, eyebrow: "Gift store" };
    case "finish":
      return { title: `${optionLabel("finish", key)} jewellery`, eyebrow: "Shop by finish" };
    case "occasions":
      return { title: optionLabel("occasions", key), eyebrow: "Shop by occasion" };
    case "styles":
      return { title: optionLabel("styles", key), eyebrow: "Shop by style" };
    case "stones":
      return { title: optionLabel("stones", key), eyebrow: "Shop by stone" };
  }
}
