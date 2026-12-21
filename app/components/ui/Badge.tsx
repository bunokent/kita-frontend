import type { ReactNode } from "react";

type Tone = "pechay" | "talong" | "kalabasa" | "sili" | "neutral";

const tones: Record<Tone, string> = {
  pechay: "bg-pechay-tint text-pechay",
  talong: "bg-talong text-white",
  // kalabasa is only ever a background with ink text, never text on paper.
  kalabasa: "bg-kalabasa text-ink",
  sili: "border border-sili text-sili",
  neutral: "bg-rule text-ink",
};

interface BadgeProps {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}

/** Every badge carries its words, so colour is never the only signal. */
export function Badge({ tone = "neutral", children, className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-step-0 font-medium ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
