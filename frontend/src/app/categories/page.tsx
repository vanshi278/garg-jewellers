import Link from "next/link";
import { api } from "@/lib/api";
import { categoryIcon, tintFor } from "@/components/jewelryIcons";
import { GiftIcon } from "@/components/icons";
import {
  BudgetTiles,
  FinishSwatches,
  OccasionCards,
  PhotoTile,
  SectionHead,
  ShopForTiles,
  StyleChips,
} from "@/components/shop/Discover";
import { categoryPhoto } from "@/lib/photos";
import type { Category } from "@/lib/types";

export const metadata = { title: "Shop · Garg Jewellers" };

export default async function CategoriesPage() {
  const categories = await api<Category[]>("/api/categories").catch(
    () => [] as Category[],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow gold-foil">Collection</p>
          <h1 className="mt-2 font-display text-3xl text-ink md:text-4xl">Shop</h1>
          <p className="mt-2 max-w-md text-ink-soft">
            Hallmarked 925 silver for every day and every occasion.
          </p>
        </div>
        <Link
          href="/shop"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-medium text-surface shadow-[var(--shadow-soft)] transition hover:bg-brand-deep"
        >
          Browse all with filters →
        </Link>
      </div>

      <h2 className="mt-9 font-display text-xl text-ink md:text-2xl">Shop by category</h2>

      <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 md:grid-cols-4 md:gap-x-5">
        {categories.map((c, i) => {
          const Icon = categoryIcon(c.name);
          const tint = tintFor(i);
          return (
            <PhotoTile
              key={c.id}
              href={`/category/${c.slug}`}
              src={categoryPhoto(c, 800)}
              title={c.name}
              aspect="aspect-square"
              fallback={
                <span
                  className="flex h-full w-full items-center justify-center"
                  style={{ background: `radial-gradient(circle at 50% 30%, ${tint.from}, ${tint.to})` }}
                >
                  <Icon aria-hidden className="h-16 w-16" style={{ color: tint.ink }} />
                </span>
              }
            />
          );
        })}
      </div>

      <section className="mt-14">
        <SectionHead eyebrow="Made for" title="Shop for" />
        <ShopForTiles />
      </section>

      <section className="mt-14">
        <SectionHead eyebrow="Colour & tone" title="Shop by finish" />
        <FinishSwatches />
      </section>

      <section className="mt-14">
        <SectionHead eyebrow="Dress the moment" title="Shop by occasion" />
        <OccasionCards />
      </section>

      <section className="mt-14">
        <SectionHead eyebrow="Find your look" title="Shop by style" />
        <StyleChips />
      </section>

      <section className="mt-14">
        <SectionHead eyebrow="Every budget" title="Shop by price" />
        <BudgetTiles />
      </section>

      <Link
        href="/gifts"
        className="group mt-14 flex items-center justify-between gap-4 overflow-hidden rounded-[--radius-card] p-6 text-surface shadow-[var(--shadow-lift)] md:p-8"
        style={{ background: "linear-gradient(120deg, var(--color-brand-deep), var(--color-plum))" }}
      >
        <span>
          <span className="eyebrow text-[0.62rem] text-gold-soft">Gift Store</span>
          <span className="mt-1 block font-display text-2xl md:text-3xl">Looking for a gift?</span>
          <span className="mt-1 block text-sm text-surface/80">
            Ideas for her, him, mum, sister &amp; little ones — by budget and occasion.
          </span>
        </span>
        <GiftIcon className="h-14 w-14 flex-shrink-0 text-gold-soft transition duration-500 group-hover:rotate-6 group-hover:scale-110 md:h-20 md:w-20" />
      </Link>
    </div>
  );
}
