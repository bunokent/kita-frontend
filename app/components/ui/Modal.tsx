import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A plain 1px border and a dimmed backdrop — no shadow, no rounded container.
 * Escape closes it and the first field gets focus when it opens.
 */
export function Modal({ title, onClose, children }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);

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
    const first = panelRef.current?.querySelector<HTMLElement>(
      "input, select, textarea",
    );
    first?.focus();
  }, []);

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 md:items-center md:p-4"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full overflow-y-auto border border-rule bg-surface p-4 md:max-w-lg md:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="mb-4 font-display text-title font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}
