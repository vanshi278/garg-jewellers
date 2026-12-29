/** A soft fade when moving between pages. Opacity only: a transform here would
 *  break the fixed-position menus and filter drawers inside pages. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div style={{ animation: "appear 0.35s ease-out" }}>{children}</div>;
}
