import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "danger" | "ghost";

const variants: Record<Variant, string> = {
  primary: "bg-pechay text-white hover:bg-pechay/90",
  outline: "border border-rule bg-surface text-ink hover:bg-pechay-tint",
  danger: "border border-sili bg-surface text-sili hover:bg-sili/10",
  ghost: "text-ink-soft hover:bg-pechay-tint hover:text-ink",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

/** Buttons are the only place with a 6px radius. 44px high for garden touch screens. */
export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 font-medium transition-colors disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    />
  );
}
