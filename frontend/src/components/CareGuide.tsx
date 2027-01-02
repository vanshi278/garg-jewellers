const GOLDEN = ["gold_tone", "rose_gold_tone", "dual_tone"];

/** Care advice for 925 silver, adjusted to the piece's finish and stones. */
function careTips(finish: string | null, stones: string[]): string[] {
  const shine = GOLDEN.includes(finish ?? "")
    ? "Don't use silver polish or cleaning dips. They can rub off the golden colour."
    : finish === "oxidised"
      ? "Don't use silver polish or cleaning dips. They take away the dark antique look."
      : "If it dulls over time, a soft silver-polishing cloth brings back the shine.";
  return [
    "After wearing, wipe gently with a clean, soft, dry cloth.",
    "Then keep it in an airtight box or zip pouch, away from moisture and apart from other jewellery.",
    "Put it on last, after perfume, lotion and hairspray.",
    "Take it off before bathing, swimming or exercise.",
    shine,
    ...(stones.includes("pearl") ? ["Keep pearls dry, and away from soap and perfume."] : []),
    ...(stones.includes("meenakari") ? ["Protect the enamel work from knocks and chemicals."] : []),
  ];
}

export default function CareGuide({ finish, stones }: { finish: string | null; stones: string[] }) {
  return (
    <div className="mt-6 border-t border-line pt-6">
      <h2 className="mb-3 font-display text-lg text-ink">How to care for it</h2>
      <ul className="space-y-2 text-sm leading-relaxed text-ink-soft">
        {careTips(finish, stones).map((t) => (
          <li key={t} className="flex gap-3">
            <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
