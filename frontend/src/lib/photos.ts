import { sized } from "@/lib/images";
import type { Category } from "@/lib/types";

const CATEGORY_PHOTOS = new Set([
  "rings", "earrings", "necklaces", "bracelets", "anklets", "nose-pins", "toe-rings",
]);

/**
 * The owner's own category photo, else a stock one that illustrates the
 * category (see public/photos/SOURCES.md). Undefined: show the drawn icon.
 */
export function categoryPhoto(c: Category, width: number): string | undefined {
  if (c.image_url) return sized(c.image_url, width);
  return CATEGORY_PHOTOS.has(c.slug) ? `/photos/${c.slug}.webp` : undefined;
}
