import type { ReactNode } from "react";

export type BadgeTone = "pechay" | "talong" | "kalabasa" | "sili" | "neutral";

const tones: Record<BadgeTone, string> = {
  pechay: "bg-pechay/10 text-pechay",
  talong: "bg-talong/10 text-talong",
  kalabasa: "bg-kalabasa/25 text-ink",
  sili: "bg-sili/10 text-sili",
  neutral: "bg-ink/5 text-ink-soft",
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

/** Every badge carries its words, so colour is never the only signal. */
export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
