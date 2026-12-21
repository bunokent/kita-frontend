import { useId } from "react";

interface LeafMarkProps {
  className?: string;
}

/**
 * A filled fresh leaf with pale veins: the online mark. `currentColor` lets the
 * same drawing sit on a green badge or a white status circle.
 */
export function FreshLeafMark({ className }: LeafMarkProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-leaf="fresh"
      className={className}
    >
      <path
        d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
        fill="currentColor"
      />
      <path
        d="M11.7 18.4C13.7 14.6 16 9.8 18.7 3.5"
        stroke="#fff"
        strokeOpacity=".38"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M13.5 14.3c1.5-.5 2.9-1.5 3.9-2.8M14.9 11c1.3-.5 2.4-1.3 3.3-2.5M12.3 17.5c1.1-.4 2.1-1 3-1.8"
        stroke="#fff"
        strokeOpacity=".28"
        strokeWidth=".85"
        strokeLinecap="round"
      />
      <path
        d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * The offline mark: the same leaf gone amber, slightly drooped, with a cracked
 * edge and a broken stem. A mask keeps the crack transparent on any surface.
 */
export function DriedLeafMark({ className }: LeafMarkProps) {
  const rawId = useId();
  const maskId = `dried-leaf-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-leaf="dried"
      className={className}
    >
      <defs>
        <mask
          id={maskId}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="24"
          height="24"
        >
          <rect width="24" height="24" fill="#fff" />
          <path
            d="M22.4 7.2l-3.9 2.3 2.2 1.2-3.4 2.4"
            stroke="#000"
            strokeWidth="1.5"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </mask>
      </defs>
      <g transform="rotate(8 11 20)" mask={`url(#${maskId})`}>
        <path
          d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"
          fill="currentColor"
        />
        <path
          d="M11.7 18.4C13.7 14.6 16 9.8 18.7 3.5"
          stroke="#fff"
          strokeOpacity=".32"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </g>
      <path
        d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeDasharray="2.1 2.4"
      />
    </svg>
  );
}

/** The small leaf badge pinned to the profile avatar. */
export function LeafBadge({
  online,
  className = "",
}: {
  online: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex items-center justify-center rounded-full shadow-[0_1px_2px_rgba(31,42,33,0.2)] ring-2 ring-surface ${
        online ? "bg-pechay text-pechay-tint" : "bg-[#f3e2bf] text-[#9a5f14]"
      } ${className}`}
    >
      {online ? (
        <FreshLeafMark className="h-[11px] w-[11px]" />
      ) : (
        <DriedLeafMark className="h-[11px] w-[11px]" />
      )}
    </span>
  );
}
