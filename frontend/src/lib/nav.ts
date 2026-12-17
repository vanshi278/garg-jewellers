// Navigation structure (GIVA-style): shared by the desktop mega-menu, the
// mobile drawer, and the /categories Shop hub. (Server-safe: no hooks here.)
import { FACET_BY_KEY, FINISH_SWATCH, PRICE_BANDS, shopHref } from "./taxonomy";
import type { Category } from "./types";

export interface NavLink {
  label: string;
  href: string;
  swatch?: string;
}

export interface NavColumn {
  title: string;
  links: NavLink[];
}

const facetLinks = (facet: "finish" | "occasions" | "styles" | "gift_for"): NavLink[] =>
  FACET_BY_KEY[facet].options.map((o) => ({
    label: o.label,
    href: shopHref({ [facet]: o.key }),
    swatch: facet === "finish" ? FINISH_SWATCH[o.key] : undefined,
  }));

export const AUDIENCE_LINKS: NavLink[] = [
  { label: "Women", href: shopHref({ audience: "women" }) },
  { label: "Men", href: shopHref({ audience: "men" }) },
  { label: "Girls", href: shopHref({ audience: "girls" }) },
  { label: "Kids", href: shopHref({ audience: "kids" }) },
];

export const PRICE_LINKS: NavLink[] = PRICE_BANDS.map((b) => ({
  label: b.label,
  href: shopHref({ price: b.key }),
}));

export function shopColumns(categories: Category[]): NavColumn[] {
  return [
    {
      title: "Shop by category",
      links: [
        ...categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` })),
        { label: "All jewellery", href: "/shop" },
      ],
    },
    { title: "Shop by finish", links: facetLinks("finish") },
    { title: "Shop by occasion", links: facetLinks("occasions") },
    { title: "Shop by style", links: facetLinks("styles") },
    { title: "Shop by price", links: PRICE_LINKS },
  ];
}

export const GIFT_COLUMNS: NavColumn[] = [
  { title: "Gifts for", links: facetLinks("gift_for") },
  { title: "Gifts by budget", links: PRICE_LINKS },
  {
    title: "Curated",
    links: [
      { label: "Bestsellers", href: shopHref({ bestseller: "1" }) },
      { label: "Wedding gifts", href: shopHref({ occasions: "wedding" }) },
      { label: "Festive gifts", href: shopHref({ occasions: "festive" }) },
      { label: "Explore the Gift Store", href: "/gifts" },
    ],
  },
];
