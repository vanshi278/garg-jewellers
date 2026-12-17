import Link from "next/link";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { ChatIcon, GiftIcon } from "@/components/icons";
import { BraceletIcon, EarringIcon, GemIcon, NecklaceIcon, RingIcon, AnkletIcon } from "@/components/jewelryIcons";
import { BudgetTiles, SectionHead } from "@/components/shop/Discover";
import { FACET_BY_KEY, shopHref } from "@/lib/taxonomy";
import type { ProductList } from "@/lib/types";

export const metadata = { title: "Gift Store · Silver gifts for everyone | Garg Jewellers" };

const RECIPIENT = {
  partner: { Icon: RingIcon, line: "Rings, pendants & hearts", from: "#f7e3ea", to: "#e7bccd", ink: "#8a2f55" },
  mother: { Icon: NecklaceIcon, line: "Timeless, graceful pieces", from: "#fbeedd", to: "#efcf9f", ink: "#8a5a1d" },
  sister: { Icon: EarringIcon, line: "Studs, jhumkas, rakhi gifts", from: "#efe6f7", to: "#d5c2ea", ink: "#5b3a8a" },
  friend: { Icon: GemIcon, line: "Dainty & everyday", from: "#dff1ea", to: "#bfe3d6", ink: "#1f6f5c" },
  him: { Icon: BraceletIcon, line: "Kadas, rings & chains", from: "#e3e8f2", to: "#c4cfe3", ink: "#2f4a7a" },
  kids: { Icon: AnkletIcon, line: "Light, safe silver", from: "#fdf3d6", to: "#f3dc94", ink: "#7a5a12" },
} as const;

export default async function GiftsPage() {
  const best = await api<ProductList>("/api/products?bestseller=true&page_size=8").catch(() => null);
  const picks =
    best && best.items.length > 0
      ? { title: "Bestselling gifts", items: best.items }
      : await api<ProductList>("/api/products?sort=newest&page_size=8")
          .then((d) => ({ title: "Fresh picks", items: d.items }))
          .catch(() => ({ title: "", items: [] }));

  return (
    <div className="pb-16">
      {/* Hero */}
      <section
        className="relative overflow-hidden text-surface"
        style={{ background: "linear-gradient(120deg, var(--color-brand-deep) 0%, var(--color-plum) 60%, #3d1c2d 100%)" }}
      >
        <GiftIcon aria-hidden className="absolute -right-6 -top-6 h-56 w-56 text-gold-soft/15 md:right-10 md:h-72 md:w-72" />
        <GemIcon aria-hidden className="absolute bottom-6 left-[55%] hidden h-16 w-16 text-gold-soft/20 md:block" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
          <p className="eyebrow text-[0.65rem] text-gold-soft">The Gift Store</p>
          <h1 className="mt-2 max-w-xl font-display text-4xl leading-tight md:text-5xl">
            Silver that says it <em className="gold-foil not-italic">for you.</em>
          </h1>
          <p className="mt-3 max-w-md text-surface/80">
            Hallmarked 925 gifts for every person and every budget — chosen with care in Jhansi.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href={shopHref({ bestseller: "1" })} className="rounded-full bg-surface px-5 py-2.5 text-sm font-medium text-brand-deep shadow-[var(--shadow-soft)]">
              Shop bestsellers
            </Link>
            <Link href="#for-whom" className="rounded-full border border-gold-soft/60 px-5 py-2.5 text-sm font-medium text-gold-soft">
              Find a gift by person
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* By recipient */}
        <section id="for-whom" className="mt-12 scroll-mt-24">
          <SectionHead eyebrow="Thoughtful picks" title="Gifts for" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
            {FACET_BY_KEY.gift_for.options.map((o) => {
              const r = RECIPIENT[o.key as keyof typeof RECIPIENT];
              return (
                <Link
                  key={o.key}
                  href={shopHref({ gift_for: o.key })}
                  className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[--radius-card] p-4 shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] md:aspect-[16/9] md:p-5"
                  style={{ background: `radial-gradient(120% 120% at 90% 0%, ${r.from}, ${r.to})` }}
                >
                  <r.Icon aria-hidden className="absolute -right-2 -top-2 h-24 w-24 opacity-30 transition duration-500 group-hover:rotate-6 group-hover:scale-110 md:h-28 md:w-28" style={{ color: r.ink }} />
                  <span className="relative font-display text-xl text-ink md:text-2xl">{o.label}</span>
                  <span className="relative mt-0.5 text-xs md:text-sm" style={{ color: r.ink }}>{r.line}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* By budget */}
        <section className="mt-14">
          <SectionHead eyebrow="Every budget" title="Gifts by price" />
          <BudgetTiles />
        </section>

        {/* By occasion */}
        <section className="mt-14">
          <SectionHead eyebrow="Celebrate" title="Gifts for the occasion" />
          <div className="grid gap-3 md:grid-cols-3 md:gap-4">
            {[
              { label: "Wedding & shagun", line: "Bridal silver, payals & sets", href: shopHref({ occasions: "wedding" }), bg: "linear-gradient(135deg,#6d2f4d,#3d1c2d)", dark: true },
              { label: "Festive & rakhi", line: "Diwali, Teej, Raksha Bandhan", href: shopHref({ occasions: "festive" }), bg: "linear-gradient(135deg,#fbe9cf,#e9b97a)", dark: false },
              { label: "Just because", line: "Everyday pieces they'll wear daily", href: shopHref({ occasions: "everyday" }), bg: "linear-gradient(135deg,#eef1f5,#d6dde7)", dark: false },
            ].map((c) => (
              <Link
                key={c.label}
                href={c.href}
                className="group flex min-h-32 flex-col justify-end rounded-[--radius-card] p-5 shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
                style={{ background: c.bg }}
              >
                <span className={`font-display text-xl ${c.dark ? "text-surface" : "text-ink"}`}>{c.label}</span>
                <span className={`mt-1 text-sm ${c.dark ? "text-gold-soft" : "text-ink-soft"}`}>{c.line} →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Picks */}
        {picks.items.length > 0 && (
          <section className="mt-14">
            <SectionHead eyebrow="Loved by Jhansi" title={picks.title} href={shopHref({ bestseller: best?.items.length ? "1" : undefined }) } />
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
              {picks.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Help */}
        <section className="mt-14 flex flex-col items-start gap-4 rounded-[--radius-card] border border-gold/30 bg-surface p-6 shadow-[var(--shadow-soft)] md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <p className="eyebrow text-[0.62rem] text-gold-deep">Need help choosing?</p>
            <p className="mt-1 font-display text-xl text-ink md:text-2xl">Tell us who it&apos;s for — we&apos;ll suggest the perfect piece.</p>
          </div>
          <Link href="/contact" className="flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-surface">
            <ChatIcon className="h-4 w-4" /> Ask the showroom
          </Link>
        </section>
      </div>
    </div>
  );
}
