import Link from "next/link";
import { api } from "@/lib/api";
import { categoryIcon, tintFor } from "@/components/jewelryIcons";
import type { Category } from "@/lib/types";

export const metadata = { title: "Shop · Garg Jewellers" };

export default async function CategoriesPage() {
  const categories = await api<Category[]>("/api/categories").catch(
    () => [] as Category[],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <p className="eyebrow gold-foil">Collection</p>
      <h1 className="mt-2 font-display text-3xl text-ink md:text-4xl">
        Shop by category
      </h1>
      <p className="mt-2 max-w-md text-ink-soft">
        Hallmarked 925 silver for every day and every occasion.
      </p>

      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
        {categories.map((c, i) => {
          const Icon = categoryIcon(c.name);
          const tint = tintFor(i);
          return (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-[--radius-card] p-5 shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]"
              style={{
                background: `radial-gradient(130% 110% at 85% 0%, ${tint.from} 0%, ${tint.to} 100%)`,
              }}
            >
              {c.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={c.image_url}
                  alt=""
                  aria-hidden
                  className="absolute inset-0 h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              ) : (
                <Icon
                  aria-hidden
                  className="absolute -right-3 -top-3 h-28 w-28 opacity-30 transition duration-500 group-hover:scale-110 group-hover:opacity-45"
                  style={{ color: tint.ink }}
                />
              )}
              <div className="relative">
                <h2 className="font-display text-lg text-ink">{c.name}</h2>
                <span
                  className="mt-1 inline-flex items-center gap-1 text-sm font-medium transition group-hover:gap-2"
                  style={{ color: tint.ink }}
                >
                  Explore →
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
