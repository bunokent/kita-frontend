import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { AlertCircle } from "lucide-react";

export const inputClass =
  "min-h-11 w-full rounded-control border border-rule bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-soft transition-colors focus:border-pechay focus:outline-none focus:ring-2 focus:ring-pechay/15 disabled:cursor-not-allowed disabled:bg-paper disabled:text-ink-soft";

interface FieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}

/** Label above the field, errors under it in sili, help text in ink-soft. */
export function Field({ label, htmlFor, error, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-step-0 leading-snug text-sili"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p className="text-step-0 leading-snug text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputClass} ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${inputClass} select-field pr-10 ${className}`} {...props} />
  );
}

export function TextArea({
  className = "",
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea className={`${inputClass} min-h-24 resize-y py-2.5 ${className}`} {...props} />
  );
}
