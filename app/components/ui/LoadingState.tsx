interface LoadingStateProps {
  label?: string;
  rows?: number;
}

/** Quiet skeleton rows while a ledger page loads. */
export function LoadingState({ label = "Loading…", rows = 4 }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="overflow-hidden rounded-sheet border border-rule bg-surface"
    >
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="flex items-center gap-3 border-b border-rule bg-paper/40 px-4 py-3.5"
      >
        <div className="h-3 w-24 animate-pulse rounded-full bg-rule" />
        <div className="ml-auto h-3 w-16 animate-pulse rounded-full bg-rule" />
      </div>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="flex items-center gap-4 border-b border-rule px-4 py-4 last:border-b-0"
        >
          <div className="h-3.5 w-16 animate-pulse rounded-full bg-rule/80" />
          <div className="h-3.5 w-full max-w-64 animate-pulse rounded-full bg-rule/60" />
          <div className="ml-auto h-3.5 w-24 animate-pulse rounded-full bg-rule/70" />
        </div>
      ))}
    </div>
  );
}
