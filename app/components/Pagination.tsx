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
    <div className="flex min-h-14 items-center justify-between gap-3 border-t border-rule px-3 py-2">
      <p className="text-step-0 text-ink-soft">
        {start}–{end} of {total}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage === 1}
          onClick={() => onPageChange(safePage - 1)}
          className="inline-flex min-h-10 min-w-10 items-center justify-center border border-rule bg-surface disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <span className="min-w-16 text-center text-step-0 text-ink-soft">
          {safePage} / {pageCount}
        </span>
        <button
          type="button"
          disabled={safePage === pageCount}
          onClick={() => onPageChange(safePage + 1)}
          className="inline-flex min-h-10 min-w-10 items-center justify-center border border-rule bg-surface disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
