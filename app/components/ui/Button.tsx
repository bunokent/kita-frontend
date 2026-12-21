import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "outline" | "danger" | "ghost";
type Size = "sm" | "md";

const variants: Record<Variant, string> = {
  primary: "bg-pechay text-white hover:bg-pechay-dark",
  outline:
    "border border-rule bg-surface text-ink hover:border-pechay/35 hover:bg-pechay-tint/60",
  danger: "bg-sili text-white hover:bg-sili-dark",
  ghost: "text-ink-soft hover:bg-pechay-tint hover:text-ink",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
};

/** Shared control styling, also used by router links that look like buttons. */
export function buttonClass(
  variant: Variant = "primary",
  size: Size = "md",
  className = "",
) {
  return `inline-flex items-center justify-center gap-2 rounded-control font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 ${sizes[size]} ${variants[variant]} ${className}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

/** Rounded controls, 44px high by default for touch screens. */
export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      {...props}
    />
  );
}
