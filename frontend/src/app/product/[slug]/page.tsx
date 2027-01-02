import Link from "next/link";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import ProductPurchase from "@/components/ProductPurchase";
import ProductGallery from "@/components/ProductGallery";
import CareGuide from "@/components/CareGuide";
import PincodeCheck from "@/components/PincodeCheck";
import {
  ShieldCheckIcon,
  TruckIcon,
  LockIcon,
  MapPinIcon,
} from "@/components/icons";
import type { ProductDetail } from "@/lib/types";
import {
  FACET_BY_KEY,
  FINISH_SWATCH,
  optionLabel,
  shopHref,
  type FacetKey,
} from "@/lib/taxonomy";

const ASSURANCES = [
  { Icon: ShieldCheckIcon, text: "Hallmarked 925 silver" },
  { Icon: TruckIcon, text: "Free delivery above ₹1,999" },
  { Icon: LockIcon, text: "Secure checkout" },
  { Icon: MapPinIcon, text: "Jhansi showroom" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  try {
    const p = await api<ProductDetail>(`/api/products/${slug}`);
    return { title: `${p.name} · Garg Jewellers`, description: p.description?.replace(/\s+/g, " ").slice(0, 160) };
  } catch {
    return { title: "Product · Garg Jewellers" };
  }
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let product: ProductDetail;
  try {
    product = await api<ProductDetail>(`/api/products/${slug}`);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-10">
      <nav className="mb-5 flex items-center gap-2 text-sm text-ink-soft">
        <Link href="/categories" className="hover:text-brand-deep">
          Shop
        </Link>
        <span className="text-silver">/</span>
        <Link
          href={`/category/${product.category.slug}`}
          className="hover:text-brand-deep"
        >
          {product.category.name}
        </Link>
      </nav>

      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {/* Gallery */}
        <ProductGallery images={product.images} name={product.name} />

        {/* Details */}
        <div>
          <p className="eyebrow text-silver">{product.metal}</p>
          <h1 className="mt-2 font-display text-3xl leading-tight text-ink md:text-4xl">
            {product.name}
          </h1>
          <div className="mt-6">
            <ProductPurchase product={product} />
          </div>

          <PincodeCheck className="mt-6" />

          {product.description && (
            <div className="mt-8 border-t border-line pt-6">
              <h2 className="mb-2 font-display text-lg text-ink">About this piece</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink-soft">
                {product.description}
              </p>
            </div>
          )}

          <ProductAttributes product={product} />

          <CareGuide finish={product.finish} stones={product.stones ?? []} />

          <ul className="mt-6 grid grid-cols-2 gap-3 text-sm text-ink-soft">
            {ASSURANCES.map(({ Icon, text }) => (
              <li
                key={text}
                className="flex items-center gap-2.5 rounded-lg border border-line bg-surface px-4 py-3"
              >
                <Icon className="h-5 w-5 flex-shrink-0 text-brand-deep" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Finish / Shop for / Occasion / Style / Stone rows; each value links to its collection. */
function ProductAttributes({ product }: { product: ProductDetail }) {
  // `?? []`: tolerate an older API without facet fields (e.g. mid-deploy).
  const rows: { facet: FacetKey; keys: string[] }[] = [
    { facet: "finish", keys: product.finish ? [product.finish] : [] },
    { facet: "audience", keys: product.audience ?? [] },
    { facet: "occasions", keys: product.occasions ?? [] },
    { facet: "styles", keys: product.styles ?? [] },
    { facet: "stones", keys: product.stones ?? [] },
  ].filter((r) => r.keys.length > 0) as { facet: FacetKey; keys: string[] }[];

  if (rows.length === 0) return null;
  return (
    <dl className="mt-6 grid gap-3 border-t border-line pt-6 text-sm">
      {rows.map(({ facet, keys }) => (
        <div key={facet} className="grid grid-cols-[6.5rem_1fr] items-start gap-3">
          <dt className="pt-1 text-ink-soft">{FACET_BY_KEY[facet].label}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {keys.map((k) => (
              <Link
                key={k}
                href={shopHref({ [facet]: k })}
                className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-ink transition hover:border-gold hover:text-brand-deep"
              >
                {facet === "finish" && (
                  <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: FINISH_SWATCH[k] }} />
                )}
                {optionLabel(facet, k)}
              </Link>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
