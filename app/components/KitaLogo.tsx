interface KitaLogoProps {
  size?: number;
  tone?: "light" | "dark";
  className?: string;
}

/** KITA mark: a leaf rising from a ruled ledger. */
export function KitaLogo({ size = 44, tone = "dark", className }: KitaLogoProps) {
  const ink = tone === "light" ? "#ffffff" : "#1c5b3a";
  const accent = "#e3a82b";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label="KITA"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect x="4" y="4" width="40" height="40" rx="11" fill={accent} />
      <path d="M14 34V20.5M14 34h20" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M15 27.5c0-7.5 5.5-12.5 13-12.5 0 7.5-5.5 12.5-13 12.5Z" fill={ink} />
      <path d="M15 27.5c4-2.5 7.5-5.5 13-12.5" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M20 34h14" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
