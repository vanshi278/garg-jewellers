// Discovery blocks (GIVA-style): shop by finish / for / occasion / style / budget.
// Server components — pure links into the filtered /shop listing.
import Link from "next/link";
import { FACET_BY_KEY, FINISH_SWATCH, PRICE_BANDS, shopHref } from "@/lib/taxonomy";

export function SectionHead({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
}: {
  eyebrow: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-5 flex items-end justify-between gap-4">
      <div>
        <p className="eyebrow text-[0.65rem] text-gold-deep">{eyebrow}</p>
        <h2 className="mt-1 font-display text-2xl text-ink md:text-3xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="flex-shrink-0 text-sm text-brand-deep hover:underline">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

/** Big metallic swatches: Silver · Oxidised · Gold-tone · Rose gold · Dual-tone. */
export function FinishSwatches() {
  return (
    <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-5 md:px-0">
      {FACET_BY_KEY.finish.options.map((o) => (
        <Link key={o.key} href={shopHref({ finish: o.key })} className="group flex flex-shrink-0 flex-col items-center gap-2.5">
          <span
            className="relative h-20 w-20 rounded-full shadow-[var(--shadow-soft)] ring-4 ring-surface transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)] md:h-24 md:w-24"
            style={{ background: FINISH_SWATCH[o.key] }}
          >
            <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_25%,rgba(255,255,255,0.65),transparent_45%)]" />
          </span>
          <span className="text-sm text-ink">{o.label}</span>
        </Link>
      ))}
    </div>
  );
}

/** A photo with its name underneath. */
export function PhotoTile({
  href,
  src,
  title,
  line,
  aspect,
  className = "",
  fallback,
}: {
  href: string;
  src?: string;
  title: string;
  line?: string;
  aspect: string;
  className?: string;
  fallback?: React.ReactNode;
}) {
  return (
    <Link href={href} className={`group block ${className}`}>
      <span
        className={`block overflow-hidden rounded-[--radius-card] bg-surface-alt shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-lift)] ${aspect}`}
      >
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          fallback
        )}
      </span>
      <span className="mt-3 block font-display text-lg leading-tight text-ink">{title}</span>
      {line && <span className="mt-0.5 block text-xs text-ink-soft md:text-sm">{line}</span>}
    </Link>
  );
}

const AUDIENCE_TILES = [
  { key: "women", label: "Women", line: "Jhumkas, anklets, pendants" },
  { key: "men", label: "Men", line: "Kadas, rings, chains" },
  { key: "girls", label: "Girls", line: "Dainty, light, everyday" },
  { key: "kids", label: "Kids", line: "Safe, lightweight silver" },
];

/** Shop for Women / Men / Girls / Kids. */
export function ShopForTiles() {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-4">
      {AUDIENCE_TILES.map(({ key, label, line }) => (
        <PhotoTile
          key={key}
          href={shopHref({ audience: key })}
          src={`/photos/for-${key}.webp`}
          title={`For ${label}`}
          line={line}
          aspect="aspect-[5/4]"
        />
      ))}
    </div>
  );
}

const OCCASION_LINE: Record<string, string> = {
  everyday: "Light pieces you never take off",
  office: "Subtle shine for 9-to-5",
  party: "Sparkle after dark",
  wedding: "Bridal & shaadi-season silver",
  festive: "Diwali, Teej, Karva Chauth",
};

/** Shop by occasion cards. */
export function OccasionCards() {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 pt-1 md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:px-0">
      {FACET_BY_KEY.occasions.options.map((o) => (
        <PhotoTile
          key={o.key}
          href={shopHref({ occasions: o.key })}
          src={o.key in OCCASION_LINE ? `/photos/${o.key}.webp` : undefined}
          title={o.label}
          line={OCCASION_LINE[o.key]}
          aspect="aspect-[4/5]"
          className="w-40 flex-shrink-0 md:w-auto"
        />
      ))}
    </div>
  );
}

/** Shop by style chips. */
export function StyleChips() {
  return (
    <div className="flex flex-wrap gap-2">
      {FACET_BY_KEY.styles.options.map((o) => (
        <Link
          key={o.key}
          href={shopHref({ styles: o.key })}
          className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink-soft transition hover:border-gold hover:text-brand-deep"
        >
          {o.label}
        </Link>
      ))}
    </div>
  );
}

/** Shop by budget tiles. */
export function BudgetTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {PRICE_BANDS.map((b) => (
        <Link
          key={b.key}
          href={shopHref({ price: b.key })}
          className="group rounded-[--radius-card] border border-gold/30 bg-surface p-4 text-center shadow-[var(--shadow-soft)] transition hover:-translate-y-0.5 hover:border-gold md:p-5"
        >
          <span className="eyebrow text-[0.6rem] text-gold-deep">Gifts</span>
          <span className="mt-1 block font-display text-lg text-ink md:text-xl">{b.label}</span>
          <span className="mt-1 block text-xs text-brand-deep transition group-hover:translate-x-0.5">Shop now →</span>
        </Link>
      ))}
    </div>
  );
}
