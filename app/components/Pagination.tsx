import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(safePage * pageSize, total);

  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-rule px-4 py-3">
      <p className="text-sm text-ink-soft">
        Showing <span className="font-medium text-ink">{start}–{end}</span> of{" "}
        <span className="font-medium text-ink">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage === 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex h-9 items-center gap-1 rounded-control border border-rule bg-surface px-2.5 text-sm font-medium text-ink transition-colors hover:border-pechay/35 hover:bg-pechay-tint/60 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          <span className="sr-only sm:not-sr-only">Previous</span>
        </button>
        <span className="min-w-14 text-center text-sm font-medium tabular-nums text-ink-soft">
          {safePage} / {pageCount}
        </span>
        <button
          type="button"
          disabled={safePage === pageCount}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex h-9 items-center gap-1 rounded-control border border-rule bg-surface px-2.5 text-sm font-medium text-ink transition-colors hover:border-pechay/35 hover:bg-pechay-tint/60 disabled:pointer-events-none disabled:opacity-40"
        >
          <span className="sr-only sm:not-sr-only">Next</span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
