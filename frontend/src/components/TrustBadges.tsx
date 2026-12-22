import { ShieldCheckIcon, TruckIcon, LockIcon, MapPinIcon } from "./icons";

// Four genuine reassurances, shown on the home and product pages.
const BADGES = [
  { Icon: ShieldCheckIcon, title: "Hallmarked 925", sub: "Certified sterling silver" },
  { Icon: TruckIcon, title: "Free shipping", sub: "Across India above ₹1,999" },
  { Icon: LockIcon, title: "Secure checkout", sub: "UPI, cards & netbanking" },
  { Icon: MapPinIcon, title: "Jhansi showroom", sub: "Visit us in person" },
];

export default function TrustBadges({ className = "" }: { className?: string }) {
  return (
    <section className={className}>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {BADGES.map(({ Icon, title, sub }) => (
          <li
            key={title}
            className="flex items-center gap-3 rounded-[--radius-card] border border-line bg-surface px-4 py-3.5"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface-alt text-brand-deep">
              <Icon className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-sm font-medium text-ink">{title}</span>
              <span className="text-[0.72rem] text-ink-soft">{sub}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
