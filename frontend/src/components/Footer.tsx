"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isBareRoute } from "@/lib/chrome";
import { whatsappLink } from "@/lib/config-context";
import { MapPinIcon, PhoneIcon, MailIcon, WhatsAppIcon, LockIcon } from "@/components/icons";

// ─── Shop details ────────────────────────────────────────────────────────────
// The single place to edit the showroom's address, phone and email.
const SHOP = {
  addressLines: [
    "83/3, Azad Gunj, Sipri",
    "Jhansi, Uttar Pradesh 284003",
  ],
  phoneDisplay: "+91 73555 39851", // shown to customers
  phoneDial: "+917355539851", // used in the tel: link (no spaces)
  whatsapp: "917355539851", // used in the WhatsApp (wa.me) link
  email: "contact@gargjewellersjhansi.in",
  // Opens the store location in Google Maps.
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Garg+Jewellers+83%2F3+Azad+Gunj+Sipri+Jhansi",
};
// ─────────────────────────────────────────────────────────────────────────────

export default function Footer() {
  const wa = whatsappLink(
    SHOP.whatsapp,
    "Hi Garg Jewellers, I have a question about your silver jewellery.",
  );
  const year = new Date().getFullYear();
  const pathname = usePathname();
  if (isBareRoute(pathname)) return null;

  return (
    <footer className="mt-16 border-t border-line bg-surface-alt">
      <div
        className="h-px w-full"
        style={{
          background:
            "linear-gradient(90deg, transparent, var(--color-gold-soft), transparent)",
        }}
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1.3fr_1.3fr] md:px-6">
        {/* Brand + tagline */}
        <div>
          <h2 className="font-display text-xl text-ink">Garg Jewellers</h2>
          <p className="mt-2 max-w-xs text-sm text-ink-soft">
            Handpicked 925 sterling silver jewellery from our Jhansi showroom,
            trusted for 35 years.
          </p>
          <Link href="/about" className="mt-3 inline-block text-sm text-brand-deep underline">
            Our story
          </Link>
        </div>

        {/* Help & policies */}
        <div>
          <p className="eyebrow text-silver">Help</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["/shipping", "Shipping & delivery"],
              ["/returns", "Returns & exchange"],
              ["/contact", "Contact us"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-ink-soft transition hover:text-brand-deep">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow text-silver">Company</p>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["/about", "About us"],
              ["/privacy", "Privacy policy"],
              ["/terms", "Terms & conditions"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="text-ink-soft transition hover:text-brand-deep">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Visit us */}
        <div>
          <p className="eyebrow text-silver">Visit the showroom</p>
          <a
            href={SHOP.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-start gap-2.5 text-sm text-ink-soft transition hover:text-brand-deep"
          >
            <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            <span className="not-italic">
              {SHOP.addressLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </span>
          </a>
        </div>

        {/* Contact */}
        <div>
          <p className="eyebrow text-silver">Get in touch</p>
          <ul className="mt-3 space-y-2.5 text-sm">
            <li>
              <a
                href={`tel:${SHOP.phoneDial}`}
                className="flex items-center gap-2.5 text-ink-soft transition hover:text-brand-deep"
              >
                <PhoneIcon className="h-4 w-4 shrink-0 text-brand" />
                {SHOP.phoneDisplay}
              </a>
            </li>
            <li>
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 text-ink-soft transition hover:text-brand-deep"
              >
                <WhatsAppIcon className="h-4 w-4 shrink-0 text-[#25D366]" />
                Chat on WhatsApp
              </a>
            </li>
            <li>
              <a
                href={`mailto:${SHOP.email}`}
                className="flex items-center gap-2.5 break-all text-ink-soft transition hover:text-brand-deep"
              >
                <MailIcon className="h-4 w-4 shrink-0 text-brand" />
                {SHOP.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-silver md:flex-row md:px-6">
          <p>© {year} Garg Jewellers, Jhansi. All rights reserved. Category photos are for illustration.</p>
          <p className="flex items-center gap-1.5 text-silver">
            <LockIcon className="h-3.5 w-3.5 text-brand-deep" />
            Secured by Razorpay · UPI · Cards · Netbanking
          </p>
          <nav className="flex gap-5">
            <Link href="/categories" className="transition hover:text-brand-deep">
              Shop
            </Link>
            {/* Try-On temporarily disabled — needs refining; re-enable once basic features are live.
            <Link href="/tryon" className="transition hover:text-brand-deep">
              Try-On
            </Link>
            */}
            <Link href="/about" className="transition hover:text-brand-deep">
              About
            </Link>
            <Link href="/contact" className="transition hover:text-brand-deep">
              Contact
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
