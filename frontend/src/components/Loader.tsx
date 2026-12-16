// Brand loading mark: a spinning gold ring with a twinkling gem at its centre.
// Pure SVG/CSS — instant, no video, elegant.

export function Loader({ size = 64 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="status"
      aria-label="Loading"
    >
      <defs>
        <linearGradient id="gargGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--color-gold-deep)" />
          <stop offset="45%" stopColor="var(--color-gold-soft)" />
          <stop offset="55%" stopColor="#fff3cf" />
          <stop offset="100%" stopColor="var(--color-gold)" />
        </linearGradient>
      </defs>

      {/* Faint full ring */}
      <circle cx="32" cy="32" r="25" stroke="var(--color-line)" strokeWidth="3" />

      {/* Spinning gold arc */}
      <g
        className="animate-[spin-smooth_1.1s_linear_infinite]"
        style={{ transformOrigin: "center", transformBox: "fill-box" }}
      >
        <circle
          cx="32"
          cy="32"
          r="25"
          stroke="url(#gargGold)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="42 120"
        />
      </g>

      {/* Twinkling centre gem */}
      <g
        className="animate-[twinkle_1.6s_ease-in-out_infinite]"
        style={{ transformOrigin: "center", transformBox: "fill-box" }}
      >
        <path d="M32 22 L38 32 L32 42 L26 32 Z" fill="var(--color-gold)" />
        <path d="M32 26 L35 32 L32 38 L29 32 Z" fill="#fff6da" />
      </g>
    </svg>
  );
}

export default function FullPageLoader({
  label = "Gathering the sparkle…",
}: {
  label?: string;
}) {
  return (
    <div
      className="flex min-h-[70vh] flex-col items-center justify-center gap-5"
      style={{
        background:
          "radial-gradient(120% 80% at 50% 0%, var(--color-surface) 0%, var(--color-bg) 60%)",
      }}
    >
      <Loader size={72} />
      <div className="flex flex-col items-center gap-1">
        <span className="font-display text-xl text-brand-deep">Garg Jewellers</span>
        <span className="eyebrow text-silver">{label}</span>
      </div>
    </div>
  );
}
