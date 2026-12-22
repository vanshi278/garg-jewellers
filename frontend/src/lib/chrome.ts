/** Routes that render without the shop's header, footer and nav bars. */
export function isBareRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  return pathname.startsWith("/admin") || pathname.startsWith("/owner-sign-in");
}
