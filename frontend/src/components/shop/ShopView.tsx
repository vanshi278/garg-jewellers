import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import ShopControls from "./ShopControls";
import { shopTitle, toApiQuery, toQuery, type ShopState } from "@/lib/shop";
import type { Category, ProductList } from "@/lib/types";

const PAGE_SIZE = 24;

/** Server-rendered listing with filters. Used by /shop and /category/[slug]. */
export default async function ShopView({
  state,
  basePath,
  lockedCategory,
}: {
  state: ShopState;
  basePath: string;
  lockedCategory?: string; // category slug fixed by the path
}) {
  const query: ShopState = lockedCategory ? { ...state, category: [lockedCategory] } : state;

  const [categories, data] = await Promise.all([
    api<Category[]>("/api/categories").catch(() => [] as Category[]),
    api<ProductList>(`/api/products?${toApiQuery(query, PAGE_SIZE)}`).catch((e) => {
      if (e instanceof ApiError && e.status === 404) notFound();
      return { items: [], total: 0, page: 1, page_size: PAGE_SIZE, facets: {} } as ProductList;
    }),
  ]);

  const category = lockedCategory ? categories.find((c) => c.slug === lockedCategory) : undefined;
  const { title, eyebrow } = shopTitle(state, category?.name);
  const pages = Math.max(1, Math.ceil(data.total / PAGE_SIZE));

  const pageHref = (p: number) => {
    const qs = toQuery({ ...state, page: p }, Boolean(lockedCategory));
    return qs ? `${basePath}?${qs}` : basePath;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-28 pt-6 md:px-6 md:pb-12 md:pt-8">
      <nav className="mb-3 flex items-center gap-2 text-sm text-ink-soft" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand-deep">Home</Link>
        <span className="text-silver">/</span>
        <Link href="/shop" className="hover:text-brand-deep">Shop</Link>
        {category && (
          <>
            <span className="text-silver">/</span>
            <span className="text-ink">{category.name}</span>
          </>
        )}
      </nav>

      <div className="mb-6">
        <p className="eyebrow text-[0.65rem] text-gold-deep">{eyebrow}</p>
        <h1 className="mt-1 font-display text-3xl text-ink md:text-4xl">{title}</h1>
      </div>

      <ShopControls
        state={state}
        facets={data.facets ?? {}}
        categories={categories}
        basePath={basePath}
        lockedCategory={Boolean(lockedCategory)}
        total={data.total}
      >
        {data.items.length === 0 ? (
          <div className="rounded-[--radius-card] border border-line bg-surface p-10 text-center">
            <p className="font-display text-xl text-ink">No pieces match these filters yet</p>
            <p className="mt-2 text-sm text-ink-soft">
              Our collection is being tagged — try removing a filter, or visit the showroom
              to see everything in person.
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-block rounded-full bg-brand px-5 py-2 text-sm font-medium text-surface"
            >
              Browse all jewellery
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
              {data.items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
            {pages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pages">
                {state.page > 1 && (
                  <Link href={pageHref(state.page - 1)} className="rounded-full border border-line px-4 py-1.5 text-sm text-ink hover:border-brand">
                    ← Prev
                  </Link>
                )}
                <span className="px-2 text-sm text-ink-soft">
                  Page {state.page} of {pages}
                </span>
                {state.page < pages && (
                  <Link href={pageHref(state.page + 1)} className="rounded-full border border-line px-4 py-1.5 text-sm text-ink hover:border-brand">
                    Next →
                  </Link>
                )}
              </nav>
            )}
          </>
        )}
      </ShopControls>
    </div>
  );
}
