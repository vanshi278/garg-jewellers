// Product attribute taxonomy — the storefront's filter facets.
// KEEP IN SYNC with backend/app/taxonomy.py (the backend validates against it).
// Labels live here so the header mega-menu renders instantly, with no API wait.

export type FacetKey =
  | "finish"
  | "audience"
  | "occasions"
  | "styles"
  | "stones"
  | "gift_for";

export interface FacetOption {
  key: string;
  label: string;
}

export interface FacetDef {
  key: FacetKey;
  /** Heading in the filter sidebar / admin form. */
  label: string;
  /** Admin hint. */
  hint: string;
  multi: boolean;
  options: FacetOption[];
}

export const FINISHES: FacetOption[] = [
  { key: "silver", label: "Silver" },
  { key: "oxidised", label: "Oxidised" },
  { key: "gold_tone", label: "Gold-tone" },
  { key: "rose_gold_tone", label: "Rose gold-tone" },
  { key: "dual_tone", label: "Dual-tone" },
];

export const FACETS: FacetDef[] = [
  {
    key: "finish",
    label: "Finish",
    hint: "Colour of the piece — pick one.",
    multi: false,
    options: FINISHES,
  },
  {
    key: "audience",
    label: "Shop for",
    hint: "Who it's for — pick all that fit (tick Women + Men for unisex).",
    multi: true,
    options: [
      { key: "women", label: "Women" },
      { key: "men", label: "Men" },
      { key: "girls", label: "Girls" },
      { key: "kids", label: "Kids" },
    ],
  },
  {
    key: "occasions",
    label: "Occasion",
    hint: "When to wear it.",
    multi: true,
    options: [
      { key: "everyday", label: "Everyday & casual" },
      { key: "office", label: "Office wear" },
      { key: "party", label: "Party" },
      { key: "wedding", label: "Wedding" },
      { key: "festive", label: "Festive & traditional" },
    ],
  },
  {
    key: "styles",
    label: "Style",
    hint: "Look and theme.",
    multi: true,
    options: [
      { key: "minimal", label: "Minimal & dainty" },
      { key: "statement", label: "Statement" },
      { key: "traditional", label: "Traditional & ethnic" },
      { key: "spiritual", label: "Spiritual" },
      { key: "evil_eye", label: "Evil eye" },
      { key: "nature", label: "Floral & nature" },
      { key: "hearts", label: "Hearts & romance" },
      { key: "personalised", label: "Initials & personalised" },
    ],
  },
  {
    key: "stones",
    label: "Stone",
    hint: "Stones or work on the piece.",
    multi: true,
    options: [
      { key: "plain", label: "Plain silver" },
      { key: "zircon", label: "Zircon / CZ" },
      { key: "pearl", label: "Pearl" },
      { key: "coloured", label: "Coloured stones" },
      { key: "meenakari", label: "Meenakari / enamel" },
    ],
  },
  {
    key: "gift_for",
    label: "Gift for",
    hint: "Good gift for… (powers the Gift Store).",
    multi: true,
    options: [
      { key: "partner", label: "Wife / partner" },
      { key: "mother", label: "Mother" },
      { key: "sister", label: "Sister" },
      { key: "friend", label: "Friend" },
      { key: "him", label: "Him" },
      { key: "kids", label: "Kids" },
    ],
  },
];

export const FACET_BY_KEY: Record<FacetKey, FacetDef> = Object.fromEntries(
  FACETS.map((f) => [f.key, f]),
) as Record<FacetKey, FacetDef>;

export function optionLabel(facet: FacetKey, key: string): string {
  return FACET_BY_KEY[facet].options.find((o) => o.key === key)?.label ?? key;
}

/** Price bands (GIVA-style), in rupees. max is exclusive; null = no cap. */
export const PRICE_BANDS: { key: string; label: string; min: number; max: number | null }[] = [
  { key: "0-1500", label: "Under ₹1,500", min: 0, max: 1500 },
  { key: "1500-3000", label: "₹1,500 – ₹3,000", min: 1500, max: 3000 },
  { key: "3000-5000", label: "₹3,000 – ₹5,000", min: 3000, max: 5000 },
  { key: "5000-", label: "Above ₹5,000", min: 5000, max: null },
];

export const SORTS: { key: string; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Price: Low to High" },
  { key: "price_desc", label: "Price: High to Low" },
  { key: "name", label: "Name: A–Z" },
];

/** Metallic swatch backgrounds for each finish (used in nav, home, filters). */
export const FINISH_SWATCH: Record<string, string> = {
  silver: "linear-gradient(135deg,#f4f5f7 0%,#c9ccd2 45%,#eef0f3 60%,#a9adb5 100%)",
  oxidised: "linear-gradient(135deg,#6b6762 0%,#2f2c29 50%,#55514c 70%,#1d1b19 100%)",
  gold_tone: "linear-gradient(135deg,#f8e6a8 0%,#d4a93c 45%,#f3d77f 62%,#a87a1d 100%)",
  rose_gold_tone: "linear-gradient(135deg,#f7d9cf 0%,#d39a86 45%,#f0c4b4 62%,#a86852 100%)",
  dual_tone: "linear-gradient(135deg,#eef0f3 0%,#c9ccd2 48%,#d4a93c 52%,#f3d77f 100%)",
};

/** Build a /shop URL from a partial filter set, e.g. shopHref({ audience: "men" }). */
export function shopHref(params: Record<string, string | undefined>, base = "/shop"): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) qs.set(k, v);
  const s = qs.toString();
  return s ? `${base}?${s}` : base;
}
