import type { ReactNode } from "react";

interface EmptyStateProps {
  message: string;
  action?: ReactNode;
}

/** Empty states invite an action: "No sales in November yet. Add the first sale." */
export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-start gap-3 border border-rule bg-surface p-6">
      <p className="text-ink-soft">{message}</p>
      {action}
    </div>
  );
}
