import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A calm white dialog on a dimmed backdrop. Escape closes it, the first field
 * gets focus, and on phones it rises from the bottom edge.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }
    // Forms start on the first field; confirmations start on the safe action.
    const first =
      panel.querySelector<HTMLElement>(
        'input:not([type="hidden"]), select, textarea',
      ) ??
      panel.querySelector<HTMLElement>(
        'button:not([aria-label="Close dialog"])',
      ) ??
      panel.querySelector<HTMLElement>("button");
    first?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90dvh] w-full flex-col rounded-t-sheet border border-rule bg-surface shadow-[0_24px_60px_rgba(31,42,33,0.22)] sm:max-w-lg sm:rounded-sheet"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Fixed header: stays in place while the body scrolls. */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-rule px-5 pb-4 pt-5 sm:px-6">
          <h2
            id={titleId}
            className="font-display text-title font-semibold leading-tight text-ink"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1.5 -mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-paper hover:text-ink"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
      </div>
    </div>
  );
}
