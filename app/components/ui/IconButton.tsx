import type { ButtonHTMLAttributes } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Accessible name and hover tooltip for icon-only actions. */
  label: string;
  tone?: "default" | "danger";
}

export function IconButton({
  label,
  tone = "default",
  className = "",
  type = "button",
  children,
  ...props
}: IconButtonProps) {
  const toneClass =
    tone === "danger"
      ? "hover:bg-sili/10 hover:text-sili"
      : "hover:bg-pechay-tint hover:text-pechay";

  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-ink-soft transition-colors disabled:pointer-events-none disabled:opacity-40 ${toneClass} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
