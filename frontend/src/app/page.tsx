import Link from "next/link";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import MetalPrices from "@/components/MetalPrices";
import TrustBadges from "@/components/TrustBadges";
import { categoryIcon, tintFor, GemIcon, RingIcon } from "@/components/jewelryIcons";
import { GiftIcon, ShieldCheckIcon, MapPinIcon } from "@/components/icons";
import {
  FinishSwatches,
  OccasionCards,
  SectionHead,
  ShopForTiles,
} from "@/components/shop/Discover";
import { categoryPhoto } from "@/lib/photos";
import { shopHref } from "@/lib/taxonomy";
// import { TryOnIcon } from "@/components/icons"; // Try-On temporarily disabled — needs refining.
import type { Category, ProductList } from "@/lib/types";

export default async function HomePage() {
  const empty = { items: [], total: 0, page: 1, page_size: 8 } as ProductList;
  const [categories, products, bestsellers] = await Promise.all([
    api<Category[]>("/api/categories").catch(() => [] as Category[]),
    api<ProductList>("/api/products?sort=newest&page_size=8").catch(() => empty),
    api<ProductList>("/api/products?bestseller=true&page_size=4").catch(() => empty),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(760px 420px at 8% -12%, rgba(231,198,107,0.30), transparent 60%), radial-gradient(680px 420px at 102% -5%, rgba(31,111,92,0.10), transparent 55%), linear-gradient(180deg, var(--color-surface), var(--color-bg))",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-2 md:items-center md:px-6 md:py-20">
          <div className="animate-[rise_0.6s_ease-out_both]">
            <p className="eyebrow gold-foil">Garg Jewellers · Jhansi</p>
            <h1 className="mt-3 font-display text-4xl leading-[1.05] tracking-tight text-ink md:text-[3.3rem]">
              Everyday silver,{" "}
              <em className="gold-foil">quietly precious.</em>
            </h1>
            <p className="mt-4 max-w-md text-ink-soft">
              Hallmarked 925 sterling silver jewellery, handpicked at our Jhansi
              showroom. See how a piece looks on you before you buy.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/categories"
                className="rounded-full px-6 py-3 text-sm font-semibold text-surface shadow-[var(--shadow-soft)] transition hover:brightness-110"
                style={{
                  background:
                    "linear-gradient(135deg, var(--color-brand), var(--color-brand-deep))",
                }}
              >
                Shop the collection
              </Link>
              <Link
                href="/contact"
                className="rounded-full border border-gold/50 bg-surface px-6 py-3 text-sm font-medium text-brand-deep transition hover:border-gold hover:bg-surface-alt"
              >
                Visit showroom
              </Link>
              {/* Try-On temporarily disabled — needs refining; re-enable once basic features are live.
              <Link
                href="/tryon"
                className="flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-sm font-medium text-brand-deep transition hover:border-brand"
              >
                <TryOnIcon className="h-4 w-4" />
                Try it on
              </Link>
              */}
            </div>
          </div>

          {/* Hallmark medallion — a reliably elegant, asset-free hero motif. */}
          <div className="relative hidden aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-line md:flex">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(120% 120% at 50% 0%, var(--color-surface) 0%, var(--color-surface-alt) 70%, #e7d8c0 100%)",
              }}
            />
            {/* Concentric gold rings */}
            <div className="relative flex h-60 w-60 items-center justify-center rounded-full border border-gold/30 shadow-[inset_0_1px_24px_rgba(198,151,47,0.18)]">
              <div className="flex h-44 w-44 items-center justify-center rounded-full border border-gold/45">
                <div
                  className="flex h-32 w-32 flex-col items-center justify-center rounded-full border border-gold/60 text-center shadow-[0_10px_34px_-10px_rgba(198,151,47,0.6)]"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 35%, #fffaf0, var(--color-surface-alt))",
                  }}
                >
                  <span className="gold-foil font-display text-4xl leading-none">
                    925
                  </span>
                  <span className="eyebrow mt-1 text-[0.55rem] text-gold-deep">
                    Sterling
                  </span>
                </div>
              </div>
            </div>
            <span className="eyebrow pointer-events-none absolute bottom-4 left-0 right-0 text-center text-gold-deep">
              Hallmarked · Jhansi
            </span>
          </div>
        </div>
      </section>

      {/* Live gold & silver prices */}
      <MetalPrices />

      {/* Trust badges */}
      <TrustBadges className="mx-auto max-w-6xl px-4 pt-10 md:px-6" />

      {/* Category rail */}
      <section className="mx-auto max-w-6xl px-4 py-10 md:px-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="eyebrow gold-foil">Find your piece</p>
            <h2 className="mt-1 font-display text-2xl text-ink md:text-3xl">
              Shop by category
            </h2>
          </div>
          <Link
            href="/categories"
            className="whitespace-nowrap text-sm font-medium text-brand-deep transition hover:text-gold-deep"
          >
            View all →
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 md:mx-0 md:gap-7 md:px-0">
          {categories.map((c, i) => {
            const Icon = categoryIcon(c.name);
            const tint = tintFor(i);
            const photo = categoryPhoto(c, 400);
            return (
              <Link
                key={c.id}
                href={`/category/${c.slug}`}
                className="group flex min-w-24 flex-shrink-0 flex-col items-center gap-3 md:min-w-28"
              >
                <span
                  className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)] md:h-28 md:w-28"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${tint.from}, ${tint.to})`,
                  }}
                >
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo}
                      alt=""
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                  ) : (
                    <Icon
                      className="h-11 w-11 transition duration-300 group-hover:scale-110 md:h-12 md:w-12"
                      style={{ color: tint.ink }}
                    />
                  )}
                </span>
                <span className="text-center font-display text-sm text-ink md:text-[0.95rem]">
                  {c.name}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Shop for Women / Men / Girls / Kids */}
      <section className="reveal mx-auto max-w-6xl px-4 pb-14 md:px-6">
        <SectionHead eyebrow="Made for" title="Shop for" href="/shop" linkLabel="Shop all" />
        <ShopForTiles />
      </section>

      {/* The Garg promise — craftsmanship band */}
      <section className="border-y border-line bg-surface-alt/50">
        <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-14">
          <div className="gold-divider mb-2 text-[0.7rem]">✦</div>
          <h2 className="text-center font-display text-2xl text-ink md:text-3xl">
            The Garg promise
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                Icon: ShieldCheckIcon,
                title: "Hallmarked 925",
                body: "Genuine sterling silver — bright rhodium-white, never plated brass.",
              },
              {
                Icon: GemIcon,
                title: "Handpicked in Jhansi",
                body: "Every design chosen at our showroom for finish, weight and feel.",
              },
              {
                Icon: MapPinIcon,
                title: "See it in person",
                body: "Visit us in Jhansi to try pieces on before you decide.",
              },
            ].map(({ Icon, title, body }) => (
              <div
                key={title}
                className="flex flex-col items-center gap-3 rounded-[--radius-card] border border-line bg-surface px-6 py-8 text-center shadow-[var(--shadow-soft)]"
              >
                <span
                  className="flex h-14 w-14 items-center justify-center rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 50% 30%, #fbeecb, #f4dca0)",
                    color: "var(--color-gold-deep)",
                  }}
                >
                  <Icon className="h-7 w-7" />
                </span>
                <h3 className="font-display text-lg text-ink">{title}</h3>
                <p className="text-sm leading-relaxed text-ink-soft">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-6xl px-4 py-14 md:px-6">
        <div className="mb-5 flex items-end justify-between">
          <div>
            <p className="eyebrow gold-foil">Just arrived</p>
            <h2 className="mt-1 font-display text-2xl text-ink md:text-3xl">
              New in
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="whitespace-nowrap text-sm font-medium text-brand-deep transition hover:text-gold-deep"
          >
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {products.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Shop by finish */}
      <section className="reveal mx-auto max-w-6xl px-4 pb-14 md:px-6">
        <SectionHead eyebrow="Colour & tone" title="Shop by finish" />
        <FinishSwatches />
      </section>

      {/* Bestsellers (only once the owner has marked some) */}
      {bestsellers.items.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-14 md:px-6">
          <SectionHead eyebrow="Most loved" title="Bestsellers" href="/shop?bestseller=1" />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {bestsellers.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Shop by occasion */}
      <section className="reveal mx-auto max-w-6xl px-4 pb-14 md:px-6">
        <SectionHead eyebrow="Dress the moment" title="Shop by occasion" />
        <OccasionCards />
      </section>

      {/* Gift store band */}
      <section className="reveal mx-auto max-w-6xl px-4 pb-14 md:px-6">
        <div className="grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <Link
            href="/gifts"
            className="group relative flex min-h-56 flex-col justify-end overflow-hidden rounded-[--radius-card] p-6 text-surface shadow-[var(--shadow-lift)] md:p-8"
            style={{ background: "linear-gradient(130deg, var(--color-brand-deep), var(--color-plum))" }}
          >
            <GiftIcon aria-hidden className="absolute -right-4 -top-4 h-40 w-40 text-gold-soft/20 transition duration-700 group-hover:rotate-6 group-hover:scale-110" />
            <span className="eyebrow relative text-[0.62rem] text-gold-soft">The Gift Store</span>
            <span className="relative mt-1 font-display text-3xl leading-tight">
              Silver that says it <em className="gold-foil not-italic">for you.</em>
            </span>
            <span className="relative mt-2 text-sm text-surface/80">Gifts by person, budget &amp; occasion →</span>
          </Link>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "For her", href: shopHref({ gift_for: "partner" }) },
              { label: "For mum", href: shopHref({ gift_for: "mother" }) },
              { label: "For sister", href: shopHref({ gift_for: "sister" }) },
              { label: "For him", href: shopHref({ gift_for: "him" }) },
            ].map((g) => (
              <Link
                key={g.label}
                href={g.href}
                className="flex flex-col justify-end rounded-[--radius-card] border border-gold/30 bg-surface p-4 shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:border-gold"
              >
                <span className="eyebrow text-[0.58rem] text-gold-deep">Gifts</span>
                <span className="mt-0.5 font-display text-lg text-ink">{g.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Visit-the-showroom CTA band */}
      <section className="reveal px-4 pb-16 md:px-6">
        <div
          className="relative mx-auto max-w-6xl overflow-hidden rounded-2xl px-6 py-14 text-center shadow-[var(--shadow-lift)] md:px-10 md:py-20"
          style={{
            background:
              "linear-gradient(135deg, var(--color-brand-deep), var(--color-plum) 70%, var(--color-brand-deep))",
          }}
        >
          <RingIcon
            aria-hidden
            className="pointer-events-none absolute -left-6 -top-6 h-40 w-40 text-gold-soft/10"
          />
          <GemIcon
            aria-hidden
            className="pointer-events-none absolute -bottom-8 -right-6 h-44 w-44 text-gold-soft/10"
          />
          <p className="eyebrow gold-foil relative">Garg Jewellers · Jhansi</p>
          <h2 className="relative mx-auto mt-2 max-w-xl font-display text-3xl text-surface md:text-4xl">
            Timeless silver, crafted close to home.
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-surface/80">
            Browse the collection online, or visit our Jhansi showroom to see
            every piece shine in person.
          </p>
          <div className="relative mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/categories"
              className="rounded-full bg-surface px-6 py-3 text-sm font-semibold text-brand-deep shadow-sm transition hover:brightness-95"
            >
              Browse the collection
            </Link>
            <Link
              href="/contact"
              className="rounded-full border border-gold-soft/60 px-6 py-3 text-sm font-medium text-gold-soft transition hover:bg-white/5"
            >
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
