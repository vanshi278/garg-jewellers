"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, GiftIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { AUDIENCE_LINKS, GIFT_COLUMNS, shopColumns } from "@/lib/nav";
import { useCategories } from "@/lib/useCategories";

/** Hamburger + slide-in drawer for phones and tablets (below lg). */
export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-2 rounded-full p-2 text-ink-soft transition hover:bg-surface-alt lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <MenuIcon className="h-5 w-5" />
      </button>
      {/* Portal: the header's backdrop-filter would otherwise trap position:fixed. */}
      {open && createPortal(<Drawer onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function Drawer({ onClose }: { onClose: () => void }) {
  const categories = useCategories();
  const router = useRouter();
  const [q, setQ] = useState("");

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

  const sections = [...shopColumns(categories), ...GIFT_COLUMNS.slice(0, 1)];

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" aria-label="Close menu" onClick={onClose} className="absolute inset-0 bg-ink/40 animate-[fade_0.2s_ease-out]" />
      <div
        className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm flex-col bg-bg shadow-[var(--shadow-lift)]"
        style={{ animation: "slide-in-left 0.25s ease-out" }}
        onClick={(e) => (e.target as HTMLElement).closest("a") && onClose()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <span className="font-display text-lg text-ink">Garg Jewellers</span>
          <button type="button" onClick={onClose} aria-label="Close menu" className="rounded-full p-1.5 text-ink-soft hover:bg-surface-alt">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-8">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) {
                router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
                onClose();
              }
            }}
            className="mt-4 flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2.5"
          >
            <SearchIcon className="h-4 w-4 text-ink-soft" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search rings, jhumkas, anklets…"
              className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-silver"
              aria-label="Search jewellery"
            />
          </form>

          <p className="eyebrow mt-6 text-[0.6rem] text-gold-deep">Shop for</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {AUDIENCE_LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="rounded-xl border border-line bg-surface py-2.5 text-center text-sm text-ink transition hover:border-brand">
                {l.label}
              </Link>
            ))}
          </div>

          <div className="mt-5 divide-y divide-line border-y border-line">
            {sections.map((col, i) => (
              <details key={col.title} className="group py-3.5" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between text-[0.95rem] font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {col.title}
                  <span className="text-ink-soft transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="flex items-center gap-2 text-sm text-ink-soft">
                        {l.swatch && <span className="h-3.5 w-3.5 flex-shrink-0 rounded-full border border-black/10" style={{ background: l.swatch }} />}
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>

          <Link
            href="/gifts"
            className="mt-5 flex items-center gap-3 rounded-[--radius-card] p-4 text-surface"
            style={{ background: "linear-gradient(135deg, var(--color-brand-deep), var(--color-plum))" }}
          >
            <GiftIcon className="h-8 w-8 text-gold-soft" />
            <span>
              <span className="block font-display text-base">Gift Store</span>
              <span className="block text-xs text-surface/80">Gifts by person, budget &amp; occasion</span>
            </span>
          </Link>

          <nav className="mt-5 flex flex-col gap-3 text-sm text-ink-soft">
            <Link href="/">Home</Link>
            <Link href="/shop?bestseller=1">Bestsellers</Link>
            <Link href="/contact">Contact &amp; showroom</Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
