import { Trash2 } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";

interface ConfirmDialogProps {
  /** The row's own details: "Delete the ₱63.00 sale of Squash to Canteen on 23 Nov?" */
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}

/** Deletes are the only action that needs a confirmation. */
export function ConfirmDialog({
  message,
  confirmLabel,
  onConfirm,
  onCancel,
  busy = false,
}: ConfirmDialogProps) {
  return (
    <Modal title={confirmLabel} onClose={onCancel}>
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-sili/10 text-sili">
        <Trash2 size={20} aria-hidden="true" />
      </div>
      <p className="mb-6 text-[15px] leading-relaxed text-ink-soft">{message}</p>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Deleting…" : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
