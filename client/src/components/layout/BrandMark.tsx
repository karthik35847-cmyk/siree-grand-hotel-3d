interface BrandMarkProps {
  className?: string;
}

/** Minimal geometric monogram matching public/favicon.svg */
export function BrandMark({ className = 'h-9 w-9' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="3"
        y="3"
        width="58"
        height="58"
        stroke="#C9A96E"
        strokeWidth="1.5"
        strokeOpacity="0.82"
      />
      <rect
        x="9"
        y="9"
        width="46"
        height="46"
        stroke="#C9A96E"
        strokeWidth="0.75"
        strokeOpacity="0.35"
      />
      <text
        x="32"
        y="41.5"
        textAnchor="middle"
        fontFamily="Cormorant Garamond, Palatino Linotype, Georgia, serif"
        fontSize="27"
        fill="#E2C997"
        letterSpacing="1"
      >
        SG
      </text>
    </svg>
  );
}
