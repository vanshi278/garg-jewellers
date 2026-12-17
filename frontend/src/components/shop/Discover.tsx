// Discovery blocks (GIVA-style): shop by finish / for / occasion / style / budget.
// Server components — pure links into the filtered /shop listing.
import Link from "next/link";
import {
  AnkletIcon,
  BraceletIcon,
  EarringIcon,
  GemIcon,
  NecklaceIcon,
  RingIcon,
} from "@/components/jewelryIcons";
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

const AUDIENCE_TILES = [
  { key: "women", label: "Women", line: "Jhumkas, anklets, pendants", Icon: EarringIcon, from: "#f7e3ea", to: "#eac3d2", ink: "#8a2f55" },
  { key: "men", label: "Men", line: "Kadas, rings, chains", Icon: BraceletIcon, from: "#e3e8f2", to: "#c4cfe3", ink: "#2f4a7a" },
  { key: "girls", label: "Girls", line: "Dainty, light, everyday", Icon: NecklaceIcon, from: "#fbeedd", to: "#f1d2a9", ink: "#8a5a1d" },
  { key: "kids", label: "Kids", line: "Safe, lightweight silver", Icon: AnkletIcon, from: "#dff1ea", to: "#bfe3d6", ink: "#1f6f5c" },
];

/** Shop for Women / Men / Girls / Kids. */
export function ShopForTiles() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
      {AUDIENCE_TILES.map(({ key, label, line, Icon, from, to, ink }) => (
        <Link
          key={key}
          href={shopHref({ audience: key })}
          className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-[--radius-card] p-4 shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] md:aspect-[5/4] md:p-5"
          style={{ background: `radial-gradient(120% 120% at 90% 0%, ${from}, ${to})` }}
        >
          <Icon
            aria-hidden
            className="absolute -right-2 -top-2 h-24 w-24 opacity-30 transition duration-500 group-hover:rotate-6 group-hover:scale-110 md:h-28 md:w-28"
            style={{ color: ink }}
          />
          <span className="relative font-display text-xl text-ink md:text-2xl">For {label}</span>
          <span className="relative mt-0.5 text-xs md:text-sm" style={{ color: ink }}>
            {line}
          </span>
        </Link>
      ))}
    </div>
  );
}

const OCCASION_STYLE: Record<string, { bg: string; ink: string; line: string; Icon: typeof RingIcon }> = {
  everyday: { bg: "linear-gradient(140deg,#fdf8f0,#efe3cf)", ink: "#7a5a2e", line: "Light pieces you never take off", Icon: RingIcon },
  office: { bg: "linear-gradient(140deg,#eef1f5,#d6dde7)", ink: "#34465f", line: "Subtle shine for 9-to-5", Icon: EarringIcon },
  party: { bg: "linear-gradient(140deg,#f6e6f0,#e0bfd3)", ink: "#7b2f5c", line: "Sparkle after dark", Icon: GemIcon },
  wedding: { bg: "linear-gradient(140deg,#6d2f4d,#3d1c2d)", ink: "#f3d77f", line: "Bridal & shaadi-season silver", Icon: NecklaceIcon },
  festive: { bg: "linear-gradient(140deg,#fbe9cf,#e9b97a)", ink: "#7a3f12", line: "Diwali, Teej, Karva Chauth", Icon: AnkletIcon },
};

/** Shop by occasion cards. */
export function OccasionCards() {
  return (
    <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-5 md:gap-4 md:px-0">
      {FACET_BY_KEY.occasions.options.map((o) => {
        const s = OCCASION_STYLE[o.key];
        const dark = o.key === "wedding";
        return (
          <Link
            key={o.key}
            href={shopHref({ occasions: o.key })}
            className="group relative flex h-44 w-40 flex-shrink-0 flex-col justify-end overflow-hidden rounded-[--radius-card] p-4 shadow-[var(--shadow-soft)] ring-1 ring-black/5 transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] md:h-52 md:w-auto"
            style={{ background: s.bg }}
          >
            <s.Icon aria-hidden className="absolute right-3 top-3 h-14 w-14 opacity-40 transition duration-500 group-hover:scale-110" style={{ color: s.ink }} />
            <span className={`relative font-display text-lg leading-tight ${dark ? "text-surface" : "text-ink"}`}>{o.label}</span>
            <span className="relative mt-1 text-xs" style={{ color: dark ? "#ecd9b0" : s.ink }}>
              {s.line}
            </span>
          </Link>
        );
      })}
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
