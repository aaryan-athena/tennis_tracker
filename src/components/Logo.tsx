/**
 * CourtSync logo component — inline SVG so it picks up the page's
 * loaded fonts (Space Grotesk) and Tailwind colour tokens.
 *
 * Props:
 *   size        icon square size in px (default 32)
 *   showText    whether to render the "CourtSync" wordmark (default true)
 *   className   extra classes on the wrapper
 */
export function Logo({
  size = 32,
  showText = true,
  className = "",
}: {
  size?: number;
  showText?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* ── Icon mark ── */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="flex-shrink-0"
      >
        <defs>
          {/* Dark background gradient */}
          <radialGradient id="cs-bg" cx="50%" cy="40%" r="70%">
            <stop offset="0%"   stopColor="#162b18"/>
            <stop offset="100%" stopColor="#090f0a"/>
          </radialGradient>

          {/* Ball — bright top-left to darker bottom-right */}
          <radialGradient id="cs-ball" cx="36%" cy="32%" r="65%">
            <stop offset="0%"   stopColor="#4ade80"/>
            <stop offset="55%"  stopColor="#22c55e"/>
            <stop offset="100%" stopColor="#15803d"/>
          </radialGradient>

          {/* Soft glow behind the ball */}
          <filter id="cs-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur"/>
            <feComposite in="SourceGraphic" in2="blur" operator="over"/>
          </filter>
        </defs>

        {/* Dark rounded-square background */}
        <rect width="100" height="100" rx="22" fill="url(#cs-bg)"/>

        {/* Ambient glow ring */}
        <circle cx="50" cy="51" r="34" fill="#22c55e" opacity="0.12"/>

        {/* Tennis ball sphere */}
        <circle cx="50" cy="50" r="29" fill="url(#cs-ball)" filter="url(#cs-glow)"/>

        {/* Specular highlight — top-left sheen */}
        <ellipse
          cx="40" cy="38" rx="8" ry="5.5"
          fill="white" opacity="0.22"
          transform="rotate(-35 40 38)"
        />

        {/* Seam — top arc (bows upward) */}
        <path
          d="M 24 47 Q 50 20 76 47"
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.88"
        />

        {/* Seam — bottom arc (bows downward) */}
        <path
          d="M 24 53 Q 50 80 76 53"
          fill="none"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.88"
        />
      </svg>

      {/* ── Wordmark ── */}
      {showText && (
        <span className="font-display font-bold text-xl leading-none text-foreground select-none">
          Court<span className="text-primary">Sync</span>
        </span>
      )}
    </div>
  );
}
