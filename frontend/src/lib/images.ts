/**
 * A resized, modern-format copy of a Cloudinary photo (never larger than the
 * original). The stored AI photos are up to 2 MB; at 1200px this is ~40 KB.
 * Any other URL is returned unchanged.
 */
export function sized(url: string, width: number): string {
  const marker = "/image/upload/";
  const at = url.indexOf(marker);
  if (at < 0 || !url.includes("res.cloudinary.com")) return url;
  const cut = at + marker.length;
  // Already transformed? Leave it alone.
  if (/^[a-z]{1,2}_/.test(url.slice(cut))) return url;
  return `${url.slice(0, cut)}f_auto,q_auto,c_limit,w_${width}/${url.slice(cut)}`;
}

/** Seeded placehold.co stand-ins count as "no photo". */
export function realPhotos(images: string[]): string[] {
  return images.filter((u) => u && !u.includes("placehold.co"));
}
