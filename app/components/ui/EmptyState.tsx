import type { ReactNode } from "react";
import { Sprout } from "lucide-react";

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
}

/** Empty states invite an action: "No sales in November yet. Add the first sale." */
export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-sheet border border-dashed border-rule bg-surface/70 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pechay-tint text-pechay">
        <Sprout size={22} aria-hidden="true" />
      </div>
      <p className="max-w-sm text-[15px] leading-relaxed text-ink-soft">{message}</p>
      {action}
    </div>
  );
}
