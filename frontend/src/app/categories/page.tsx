import Link from "next/link";
import { api } from "@/lib/api";
import type { Category } from "@/lib/types";

export const metadata = { title: "Shop · Garg Jewellers" };

export default async function CategoriesPage() {
  const categories = await api<Category[]>("/api/categories").catch(
    () => [] as Category[],
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <p className="eyebrow">Collection</p>
      <h1 className="mt-2 font-display text-3xl text-ink">Shop by category</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        {categories.map((c) => (
          <Link
            key={c.id}
            href={`/category/${c.slug}`}
            className="group relative flex aspect-[5/4] flex-col justify-end overflow-hidden rounded-[--radius-card] border border-line p-5 transition hover:border-brand hover:shadow-md"
            style={{
              background:
                "radial-gradient(120% 100% at 50% 0%, var(--color-surface) 0%, var(--color-surface-alt) 100%)",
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
              <span
                aria-hidden
                className="absolute right-4 top-3 select-none font-display text-6xl text-brand-deep/10 transition group-hover:text-brand-deep/20"
              >
                {c.name.trim().charAt(0).toUpperCase()}
              </span>
            )}
            <div className="relative">
              <h2 className="font-display text-lg text-ink">{c.name}</h2>
              <span className="mt-1 inline-block text-sm text-brand-deep transition group-hover:translate-x-0.5">
                Explore →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
