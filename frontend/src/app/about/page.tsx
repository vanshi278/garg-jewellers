import type { Metadata } from "next";
import Link from "next/link";
import { SHOP_CONTACT, waLink } from "@/components/info/InfoPage";
import { LockIcon, MapPinIcon, ShieldCheckIcon, HeartIcon, TruckIcon, GiftIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "About Us · Garg Jewellers, Jhansi",
  description:
    "From a single showroom in Jhansi 35 years ago to homes across India: the story of Garg Jewellers and the trust behind every piece of 925 sterling silver.",
};

const PROMISES = [
  {
    Icon: ShieldCheckIcon,
    title: "Purity you can trust",
    body: "Every piece is 925 sterling silver: 92.5% pure silver, the international standard for fine silver jewellery. What we say on the tag is what you get.",
  },
  {
    Icon: HeartIcon,
    title: "Chosen by hand",
    body: "We still pick each design ourselves, checking finish, clasp, stone setting and comfort the way we have at the counter for 35 years.",
  },
  {
    Icon: LockIcon,
    title: "Honest pricing",
    body: "Clear prices, today's silver rate shown on our site, and a safe checkout through Razorpay. No hidden charges at the door.",
  },
  {
    Icon: GiftIcon,
    title: "Easy returns",
    body: "Changed your mind? Return or exchange within 7 days. Just keep your unboxing video. We'd rather you love it than keep it.",
  },
  {
    Icon: TruckIcon,
    title: "Delivered with care",
    body: "Packed at our showroom and delivered across India, free on orders of ₹1,999 and above. Express delivery when you're short on time.",
  },
  {
    Icon: MapPinIcon,
    title: "A real store, real people",
    body: "Behind this website is our showroom in Sipri, Jhansi. Message us on WhatsApp or walk in, and you'll talk to the people who run it.",
  },
];

export default function AboutPage() {
  const wa = waLink("Hi Garg Jewellers, I'd like to know more about your silver jewellery.");
  return (
    <div>
      {/* Hero */}
      <section
        className="relative overflow-hidden text-surface"
        style={{
          background:
            "radial-gradient(120% 120% at 15% 0%, var(--color-plum) 0%, var(--color-brand-deep) 55%, #24160d 100%)",
        }}
      >
        <div className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <p className="eyebrow gold-foil">Our story</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-[1.1] md:text-6xl">
            One showroom. One promise.{" "}
            <em className="gold-foil not-italic md:italic">35 years</em> of trust.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-[#f1e3cf]">
            Garg Jewellers began 35 years ago as a single showroom in Jhansi.
            Today, with the same promise of pure silver and honest dealing, we
            bring that counter to your screen, wherever you are in India.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/categories"
              className="rounded-full bg-surface px-6 py-3 text-sm font-medium text-brand-deep transition hover:bg-surface-alt"
            >
              Explore the collection
            </Link>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[#f1e3cf]/60 px-6 py-3 text-sm font-medium text-surface transition hover:bg-white/10"
            >
              Talk to us on WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:grid-cols-[1fr_1.2fr] md:px-6 md:py-20">
        <div>
          <p className="eyebrow text-silver">Where it began</p>
          <h2 className="mt-2 font-display text-3xl leading-tight text-ink md:text-4xl">
            Built one customer, one family, at a time
          </h2>
        </div>
        <div className="space-y-5 text-lg leading-relaxed text-ink-soft">
          <p>
            Thirty-five years ago we opened a small showroom in Jhansi with a
            simple belief: jewellery is bought with trust before it is bought
            with money. That belief is why customers keep coming back, and why
            they send their families to us for weddings, festivals, a child&apos;s
            first silver, or a simple &quot;just because&quot; gift.
          </p>
          <p>
            Fashions have changed many times since then. Our way of working
            hasn&apos;t. Every piece is 925 sterling silver, every price is clear,
            and if something isn&apos;t right, we make it right.
          </p>
          <p>
            This website is simply our showroom, open to the whole country. The
            pieces you see here are the ones we&apos;d put in your hands across the
            counter.
          </p>
        </div>
      </section>

      {/* Then & now */}
      <section className="bg-surface-alt">
        <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 md:grid-cols-3 md:px-6">
          {[
            { big: "35 years", small: "of serving families in Jhansi" },
            { big: "925", small: "sterling silver in every piece" },
            { big: "All India", small: "delivery, free above ₹1,999" },
          ].map((s) => (
            <div key={s.big} className="rounded-[--radius-card] bg-surface px-6 py-8 text-center shadow-sm">
              <p className="font-display text-4xl text-brand-deep md:text-5xl">{s.big}</p>
              <p className="mt-2 text-sm text-ink-soft">{s.small}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Promises */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <div className="text-center">
          <p className="eyebrow text-silver">Why families trust us</p>
          <h2 className="mt-2 font-display text-3xl text-ink md:text-4xl">Our promise to you</h2>
          <p className="gold-divider mt-4">✦</p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROMISES.map(({ Icon, title, body }) => (
            <li key={title} className="rounded-[--radius-card] border border-line bg-surface p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-alt text-brand-deep">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-xl text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Silver care, a small expertise note */}
      <section className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="grid gap-8 rounded-[--radius-card] border border-line bg-surface p-8 md:grid-cols-2 md:p-12">
          <div>
            <p className="eyebrow text-silver">From our counter to yours</p>
            <h2 className="mt-2 font-display text-3xl text-ink">Caring for your silver</h2>
            <p className="mt-3 leading-relaxed text-ink-soft">
              Real silver is meant to be worn and loved. A little care keeps it
              bright for years.
            </p>
          </div>
          <ul className="space-y-3 text-sm leading-relaxed text-ink-soft">
            {[
              "Put your jewellery on last, after perfume, lotion and hairspray.",
              "Take it off before bathing, swimming or exercise.",
              "Store each piece in an airtight pouch or zip bag, away from moisture.",
              "Wipe with a soft silver-polishing cloth to bring back the shine. Avoid harsh chemicals.",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Visit */}
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
        <div
          className="grid gap-8 rounded-[--radius-card] p-8 text-surface md:grid-cols-[1.3fr_1fr] md:p-12"
          style={{ background: "linear-gradient(120deg, var(--color-jewel-deep), var(--color-jewel))" }}
        >
          <div>
            <p className="eyebrow gold-foil">Visit us</p>
            <h2 className="mt-2 font-display text-3xl">Come and see us in Jhansi</h2>
            <p className="mt-3 max-w-md leading-relaxed text-[#dcefe8]">
              There&apos;s nothing like holding a piece before you buy it. Drop by
              the showroom, or message us and we&apos;ll send you photos and videos
              of anything you like.
            </p>
          </div>
          <div className="space-y-3 text-sm">
            <a
              href="https://www.google.com/maps/search/?api=1&query=Garg+Jewellers+83%2F3+Azad+Gunj+Sipri+Jhansi"
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-3 rounded-xl bg-white/10 p-4 transition hover:bg-white/15"
            >
              <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-gold-soft" />
              <span>{SHOP_CONTACT.address}</span>
            </a>
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-full bg-[#25D366] px-6 py-3 text-center font-medium text-white transition hover:brightness-95"
            >
              WhatsApp {SHOP_CONTACT.phoneDisplay}
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
