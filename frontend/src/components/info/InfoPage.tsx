import Link from "next/link";
import type { ReactNode } from "react";

// Shared layout for the About / policy pages: a calm reading column with a
// "Help & policies" side menu (a horizontal strip on phones).
export const INFO_LINKS = [
  { href: "/about", label: "About us" },
  { href: "/shipping", label: "Shipping & delivery" },
  { href: "/returns", label: "Returns & exchange" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms & conditions" },
  { href: "/contact", label: "Contact us" },
];

export const SHOP_CONTACT = {
  whatsapp: "917355539851",
  phoneDisplay: "+91 73555 39851",
  phoneDial: "+917355539851",
  email: "contact@gargjewellersjhansi.in",
  address: "Garg Jewellers, 83/3, Azad Gunj, Sipri, Jhansi, Uttar Pradesh 284003",
};

export function InfoPage({
  path,
  eyebrow,
  title,
  intro,
  updated,
  children,
}: {
  path: string;
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <nav
        aria-label="Help & policies"
        className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 pb-1 md:hidden"
      >
        {INFO_LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs ${
              l.href === path
                ? "border-brand bg-brand text-surface"
                : "border-line bg-surface text-ink-soft"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="grid gap-12 md:grid-cols-[13rem_1fr]">
        <aside className="hidden md:block">
          <p className="eyebrow text-silver">Help & policies</p>
          <ul className="mt-4 space-y-1 border-l border-line">
            {INFO_LINKS.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition ${
                    l.href === path
                      ? "border-brand font-medium text-ink"
                      : "border-transparent text-ink-soft hover:border-line hover:text-ink"
                  }`}
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        <article className="min-w-0 max-w-3xl">
          <p className="eyebrow text-silver">{eyebrow}</p>
          <h1 className="mt-2 font-display text-3xl leading-tight text-ink md:text-[2.6rem]">
            {title}
          </h1>
          {intro && <div className="mt-4 text-lg leading-relaxed text-ink-soft">{intro}</div>}
          {updated && <p className="mt-3 text-xs text-silver">Last updated: {updated}</p>}
          <div className="mt-10 space-y-12">{children}</div>
        </article>
      </div>
    </div>
  );
}

export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="font-display text-2xl text-ink">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-ink-soft [&_a]:text-brand-deep [&_a]:underline [&_strong]:font-medium [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}

export function Bullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

/** Highlight cards at the top of a policy (e.g. "7 days", "Free above ₹1,999"). */
export function Highlights({ items }: { items: { big: string; small: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {items.map((h) => (
        <li
          key={h.small}
          className="rounded-[--radius-card] border border-line bg-surface px-4 py-5 text-center"
        >
          <p className="font-display text-2xl text-brand-deep">{h.big}</p>
          <p className="mt-1 text-xs leading-snug text-ink-soft">{h.small}</p>
        </li>
      ))}
    </ul>
  );
}

export function Steps({ steps }: { steps: { title: string; body: ReactNode }[] }) {
  return (
    <ol className="grid gap-3 sm:grid-cols-2">
      {steps.map((s, i) => (
        <li key={s.title} className="flex gap-4 rounded-[--radius-card] border border-line bg-surface p-4">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-alt font-display text-brand-deep">
            {i + 1}
          </span>
          <span>
            <span className="block font-medium text-ink">{s.title}</span>
            <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{s.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export function Faq({ items }: { items: { q: string; a: ReactNode }[] }) {
  return (
    <div className="divide-y divide-line rounded-[--radius-card] border border-line bg-surface">
      {items.map((f) => (
        <details key={f.q} className="group px-5 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink">
            {f.q}
            <span className="text-xl leading-none text-brand transition group-open:rotate-45">+</span>
          </summary>
          <div className="mt-3 text-sm leading-relaxed text-ink-soft [&_a]:text-brand-deep [&_a]:underline">
            {f.a}
          </div>
        </details>
      ))}
    </div>
  );
}

export function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[--radius-card] border border-gold-soft bg-[#fbf3df] px-5 py-4 text-sm leading-relaxed text-ink">
      {children}
    </div>
  );
}

/** wa.me link (server-safe copy; config-context's helper is client-only). */
export function waLink(message?: string): string {
  const base = `https://wa.me/${SHOP_CONTACT.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
