"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, GiftIcon } from "@/components/icons";
import { AUDIENCE_LINKS, GIFT_COLUMNS, shopColumns, type NavColumn } from "@/lib/nav";
import { useCategories } from "@/lib/useCategories";

type Panel = "shop" | "gifts" | null;

/** GIVA-style desktop nav: Home · Shop ▾ · Women · Men · Kids · Gift Store ▾ · Contact. */
export default function DesktopNav() {
  const pathname = usePathname();
  const categories = useCategories();
  const [open, setOpen] = useState<Panel>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Close on navigation and on Escape.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(null);
  }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hover = (p: Panel) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(p);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  };

  const shopActive =
    pathname.startsWith("/shop") || pathname.startsWith("/categor") || pathname.startsWith("/product");

  const linkCls = (active: boolean) =>
    `relative py-2 transition hover:text-brand-deep ${active ? "font-medium text-brand-deep" : ""}`;

  return (
    <div className="hidden lg:block" onMouseLeave={leave}>
      <nav className="flex items-center gap-6 text-sm text-ink-soft" aria-label="Main">
        <Link href="/" className={linkCls(pathname === "/")} aria-current={pathname === "/" ? "page" : undefined}>
          Home
        </Link>

        <MenuTrigger label="Shop" active={shopActive} isOpen={open === "shop"} onHover={() => hover("shop")} onToggle={() => setOpen(open === "shop" ? null : "shop")} />

        {AUDIENCE_LINKS.filter((l) => l.label !== "Girls").map((l) => (
          <Link key={l.label} href={l.href} className={linkCls(false)} onMouseEnter={() => hover(null)}>
            {l.label}
          </Link>
        ))}

        <MenuTrigger label="Gift Store" active={pathname.startsWith("/gifts")} isOpen={open === "gifts"} onHover={() => hover("gifts")} onToggle={() => setOpen(open === "gifts" ? null : "gifts")} />

        <Link href="/contact" className={linkCls(pathname.startsWith("/contact"))} onMouseEnter={() => hover(null)}>
          Contact
        </Link>
      </nav>

      {open && (
        <div
          className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-[var(--shadow-lift)] animate-[fade_0.15s_ease-out]"
          onMouseEnter={() => hover(open)}
        >
          <div className="mx-auto max-w-6xl px-6 py-7" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(null)}>
            {open === "shop" ? (
              <div className="grid grid-cols-5 gap-8">
                {shopColumns(categories).map((col) => (
                  <Column key={col.title} col={col} />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_1fr_1fr_1.2fr] gap-8">
                {GIFT_COLUMNS.map((col) => (
                  <Column key={col.title} col={col} />
                ))}
                <Link
                  href="/gifts"
                  className="group relative flex flex-col justify-end overflow-hidden rounded-[--radius-card] p-5 text-surface"
                  style={{ background: "linear-gradient(135deg, var(--color-brand-deep), var(--color-plum))" }}
                >
                  <GiftIcon className="absolute right-4 top-4 h-16 w-16 text-gold-soft/30 transition group-hover:scale-110" />
                  <span className="eyebrow text-[0.6rem] text-gold-soft">Gift Store</span>
                  <span className="mt-1 font-display text-xl leading-snug">
                    Silver that says it for you
                  </span>
                  <span className="mt-2 text-xs text-surface/80">Explore gifts →</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MenuTrigger({
  label,
  active,
  isOpen,
  onHover,
  onToggle,
}: {
  label: string;
  active: boolean;
  isOpen: boolean;
  onHover: () => void;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={isOpen}
      aria-haspopup="true"
      onMouseEnter={onHover}
      onClick={onToggle}
      className={`flex items-center gap-1 py-2 transition hover:text-brand-deep ${
        active || isOpen ? "font-medium text-brand-deep" : ""
      }`}
    >
      {label}
      <ChevronDownIcon className={`h-3.5 w-3.5 transition ${isOpen ? "rotate-180" : ""}`} />
    </button>
  );
}

function Column({ col }: { col: NavColumn }) {
  return (
    <div>
      <p className="eyebrow mb-3 text-[0.62rem] text-gold-deep">{col.title}</p>
      <ul className="flex flex-col gap-2">
        {col.links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="flex items-center gap-2 text-sm text-ink-soft transition hover:text-brand-deep">
              {l.swatch && (
                <span className="h-3.5 w-3.5 rounded-full border border-black/10" style={{ background: l.swatch }} />
              )}
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
