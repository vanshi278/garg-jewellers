// Original jewellery line-art icons — used on category tiles and as pretty
// fallbacks for products without a photo. Stroke-based, inherit currentColor.
import { createElement, type SVGProps } from "react";

const base: SVGProps<SVGSVGElement> = {
  viewBox: "0 0 48 48",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

export const RingIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <circle cx="24" cy="31" r="11" />
    <path d="M24 6 L29.5 13 L24 19 L18.5 13 Z" />
    <path d="M18.5 13h11M24 6v13" strokeWidth="1" />
  </svg>
);

export const EarringIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <circle cx="24" cy="13" r="6" />
    <path d="M24 19v5" />
    <path d="M24 24 L30 32 L24 42 L18 32 Z" />
  </svg>
);

export const NecklaceIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M9 11 C 15 33, 33 33, 39 11" />
    <path d="M24 30 L28.5 36 L24 43 L19.5 36 Z" />
  </svg>
);

export const BraceletIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <ellipse cx="24" cy="26" rx="15" ry="10" />
    <path d="M20 16 L24 11 L28 16 Z" />
  </svg>
);

export const AnkletIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <ellipse cx="24" cy="22" rx="15" ry="9" />
    <path d="M16 30v4M24 31v5M32 30v4" />
    <circle cx="16" cy="36" r="1.6" />
    <circle cx="24" cy="38" r="1.6" />
    <circle cx="32" cy="36" r="1.6" />
  </svg>
);

export const NosePinIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M30 12 C 18 14, 14 24, 20 34" />
    <path d="M30 8 L34 13 L30 18 L26 13 Z" />
  </svg>
);

export const ToeRingIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <ellipse cx="24" cy="28" rx="10" ry="12" />
    <path d="M20 10 L24 6 L28 10 Z" />
  </svg>
);

export const GemIcon = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base} {...p}>
    <path d="M14 10h20l8 10-18 20L6 20Z" />
    <path d="M6 20h36M14 10 20 20M34 10 28 20M24 40 20 20M24 40 28 20" strokeWidth="1" />
  </svg>
);

// Pick the best icon for a category by its name/slug.
export function categoryIcon(name: string) {
  const n = name.toLowerCase();
  // Match at word starts ("heart" must not match "ear"), most specific type first
  // ("Charm Chain Bracelet" is a bracelet, not a necklace).
  const has = (...stems: string[]) => stems.some((s) => new RegExp(`\\b${s}`).test(n));
  if (has("toe", "bichiya")) return ToeRingIcon;
  if (has("anklet", "payal", "pajeb", "ghungroo")) return AnkletIcon;
  if (has("nose", "nath")) return NosePinIcon;
  if (has("bangle", "bracelet", "kada", "kangan", "cuff")) return BraceletIcon;
  if (has("ear", "jhumk", "stud", "hoop", "bali")) return EarringIcon;
  if (has("neck", "pendant", "chain", "haar", "mangalsutra", "locket")) return NecklaceIcon;
  if (has("ring", "band", "challa")) return RingIcon;
  return GemIcon;
}

// Rotating jewel-tone tints so a row of tiles feels colourful & alive.
export const TILE_TINTS = [
  { from: "#fbeecb", to: "#f4dca0", ink: "var(--color-gold-deep)" }, // gold
  { from: "#d9efe6", to: "#bfe3d6", ink: "var(--color-jewel-deep)" }, // emerald
  { from: "#f6dfe8", to: "#edc3d6", ink: "var(--color-plum)" }, // rose/plum
  { from: "#f1e4d2", to: "#e4cdb0", ink: "var(--color-brand-deep)" }, // warm
  { from: "#e4ecf3", to: "#cdddec", ink: "#3a5a7a" }, // soft sapphire
];

export function tintFor(i: number) {
  return TILE_TINTS[i % TILE_TINTS.length];
}

/** Renders the icon matching a category/product name (stable component lookup). */
export function CategoryIcon({ name, ...props }: { name: string } & SVGProps<SVGSVGElement>) {
  return createElement(categoryIcon(name), props);
}
