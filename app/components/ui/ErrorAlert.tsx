import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

interface ErrorAlertProps {
  children: ReactNode;
}

export function ErrorAlert({ children }: ErrorAlertProps) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2.5 rounded-control border border-sili/20 bg-sili/5 px-4 py-3 text-sm leading-relaxed text-sili"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}
