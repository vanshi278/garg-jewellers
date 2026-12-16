import Link from "next/link";
import { api } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import MetalPrices from "@/components/MetalPrices";
import TrustBadges from "@/components/TrustBadges";
// import { TryOnIcon } from "@/components/icons"; // Try-On temporarily disabled — needs refining.
import type { Category, ProductList } from "@/lib/types";

export default async function HomePage() {
  const [categories, products] = await Promise.all([
    api<Category[]>("/api/categories").catch(() => [] as Category[]),
    api<ProductList>("/api/products?page_size=8").catch(
      () => ({ items: [], total: 0, page: 1, page_size: 8 }) as ProductList,
    ),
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
          <div>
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
        <div className="mb-4 flex items-end justify-between">
          <h2 className="font-display text-2xl text-ink">Shop by category</h2>
          <Link
            href="/categories"
            className="text-sm text-brand-deep hover:underline"
          >
            View all
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 md:mx-0 md:gap-7 md:px-0">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="group flex min-w-24 flex-shrink-0 flex-col items-center gap-3 md:min-w-28"
            >
              <span
                className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-line shadow-sm ring-0 ring-brand/20 transition duration-300 group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-4 md:h-28 md:w-28"
                style={{
                  background:
                    "radial-gradient(circle at 50% 35%, #ffffff, var(--color-surface-alt))",
                }}
              >
                {c.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                    loading="lazy"
                  />
                ) : (
                  <span className="font-display text-3xl text-brand-deep/70 transition group-hover:text-brand-deep">
                    {c.name.trim().charAt(0).toUpperCase()}
                  </span>
                )}
              </span>
              <span className="text-center font-display text-sm text-ink md:text-[0.95rem]">
                {c.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="mx-auto max-w-6xl px-4 pb-16 md:px-6">
        <h2 className="mb-4 font-display text-2xl text-ink">New in</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
          {products.items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
}
