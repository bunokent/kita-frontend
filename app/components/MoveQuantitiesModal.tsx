import { useMemo, useState } from "react";
import { Sprout } from "lucide-react";
import { useMovePlantingQuantities } from "../hooks";
import { errorMessage, fieldErrors } from "../lib/api";
import { Badge } from "./ui/Badge";
import { Button } from "./ui/Button";
import { Field, Input, Select, TextArea } from "./ui/Field";
import { ErrorAlert } from "./ui/ErrorAlert";
import { Modal } from "./ui/Modal";
import { STATUS_LABELS, STATUS_ORDER, STATUS_TONES } from "./Stake";
import type { Planting, PlantingStatus } from "../types/api";

/** Statuses that can still give quantity away (finished/failed are final). */
const MOVABLE_FROM: PlantingStatus[] = ["planted", "growing", "harvesting"];

/** Valid targets per source status, mirroring the backend transition rules. */
const TRANSITION_TARGETS: Record<PlantingStatus, PlantingStatus[]> = {
  planted: ["growing", "failed"],
  growing: ["harvesting", "failed"],
  harvesting: ["finished", "failed"],
  finished: [],
  failed: [],
};

interface MoveQuantitiesModalProps {
  planting: Planting;
  /** Preselect the source status (e.g. when opened from an allocation row). */
  initialFrom?: PlantingStatus;
  onClose: () => void;
  onMoved: () => void;
}

/**
 * Splits a planting's quantity across statuses. Example: 10 plots planted can
 * move 5 to growing and 5 to failed in one go; whatever is not moved stays in
 * the source. The unit is fixed to the planting's own unit (pc/plot).
 */
export function MoveQuantitiesModal({
  planting,
  initialFrom,
  onClose,
  onMoved,
}: MoveQuantitiesModalProps) {
  const moveQuantities = useMovePlantingQuantities();
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Source statuses that actually hold plants right now.
  const movableSources = useMemo(() => {
    const held = new Map<PlantingStatus, number>();
    for (const allocation of planting.allocations ?? []) {
      if (allocation.quantity > 0 && MOVABLE_FROM.includes(allocation.status)) {
        held.set(allocation.status, allocation.quantity);
      }
    }
    return STATUS_ORDER.filter((status) => held.has(status)).map((status) => ({
      status,
      quantity: held.get(status)!,
    }));
  }, [planting.allocations]);

  const [from, setFrom] = useState<PlantingStatus>(() => {
    if (initialFrom && movableSources.some((s) => s.status === initialFrom)) {
      return initialFrom;
    }
    return movableSources[0]?.status ?? "planted";
  });
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");

  const available = movableSources.find((s) => s.status === from)?.quantity ?? 0;
  const targets = TRANSITION_TARGETS[from] ?? [];

  const parsedMoves = useMemo(
    () =>
      targets.map((status) => ({
        status,
        quantity: Number(quantities[status] ?? "") || 0,
      })),
    [targets, quantities],
  );

  const totalMoved = parsedMoves.reduce((sum, m) => sum + m.quantity, 0);
  const remaining = available - totalMoved;
  const targetingFailed = parsedMoves.some(
    (m) => m.status === "failed" && m.quantity > 0,
  );

  function setQuantity(status: PlantingStatus, value: string) {
    // Only digits and one decimal point; clamp to the available pool.
    const cleaned = value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1");
    setQuantities((prev) => ({ ...prev, [status]: cleaned }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setApiFieldErrors({});

    const moves = parsedMoves.filter((m) => m.quantity > 0);
    if (moves.length === 0) {
      setFormError("Enter how many plants move to at least one status.");
      return;
    }
    if (totalMoved > available) {
      setFormError(
        `You are moving ${totalMoved} but only ${available} are in ${STATUS_LABELS[from]}.`,
      );
      return;
    }
    if (targetingFailed && notes.trim() === "") {
      setFormError("Notes are required when plants are moved to Failed.");
      return;
    }

    try {
      await moveQuantities.mutateAsync({
        id: planting.id,
        from,
        moves,
        notes: notes.trim() === "" ? null : notes.trim(),
      });
      onMoved();
    } catch (err) {
      setApiFieldErrors(fieldErrors(err));
      setFormError(
        errorMessage(err, "Could not move the quantities. Check your internet connection and try again."),
      );
    }
  }

  const unit = planting.unit ?? "";
  const canSubmit =
    totalMoved > 0 && totalMoved <= available && !moveQuantities.isPending;

  return (
    <Modal title="Move plants" onClose={onClose}>
      <form onSubmit={onSubmit} className="flex flex-col gap-5">
        <p className="text-sm leading-relaxed text-ink-soft">
          Split the plants in <strong className="text-ink">{planting.vegetable_name}</strong>{" "}
          across stages. Whatever you do not move stays where it is.
        </p>

        {/* Source status + available pool */}
        <div className="flex items-center justify-between gap-4 rounded-control border border-rule bg-paper/60 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="shrink-0 text-sm font-medium text-ink-soft">From</span>
            {movableSources.length > 1 ? (
              <Select
                id="move-from"
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value as PlantingStatus);
                  setQuantities({});
                }}
                className="min-h-9 w-auto rounded-full py-1 pl-4 pr-9 text-sm font-semibold"
              >
                {movableSources.map((source) => (
                  <option key={source.status} value={source.status}>
                    {STATUS_LABELS[source.status]} ({source.quantity} {unit})
                  </option>
                ))}
              </Select>
            ) : (
              <Badge tone={STATUS_TONES[from]}>
                {STATUS_LABELS[from]}
              </Badge>
            )}
          </div>
          <p className="shrink-0 text-right text-sm tabular-nums text-ink-soft">
            <span className="text-base font-bold text-pechay">{available}</span>{" "}
            {unit} available
          </p>
        </div>

        {/* Target rows: badge + quantity input, controls sit by their result */}
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-ink">Move to</p>
          {targets.map((status) => (
            <div
              key={status}
              className="flex items-center justify-between gap-4 rounded-control border border-rule bg-surface px-4 py-2.5"
            >
              <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>
              <div className="flex items-center gap-2">
                <Input
                  id={`move-to-${status}`}
                  type="text"
                  inputMode="decimal"
                  value={quantities[status] ?? ""}
                  onChange={(event) => setQuantity(status, event.target.value)}
                  placeholder="0"
                  aria-label={`Quantity to move to ${STATUS_LABELS[status]}`}
                  className="min-h-10 w-24 text-right tabular-nums"
                />
                <span className="w-10 text-sm text-ink-soft">{unit}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Live reconciliation: the remainder is always visible */}
        <p
          className={`text-sm tabular-nums ${
            remaining < 0 ? "font-medium text-sili" : "text-ink-soft"
          }`}
          aria-live="polite"
        >
          {remaining < 0 ? (
            <>Too many: {Math.abs(remaining)} {unit} over the {available} {unit} available.</>
          ) : (
            <>Stays in {STATUS_LABELS[from]}: <span className="font-medium text-ink">{remaining} {unit}</span></>
          )}
        </p>

        <Field
          label="Notes"
          htmlFor="move-notes"
          hint={targetingFailed ? "Required when plants are moved to Failed." : "Optional."}
        >
          <TextArea
            id="move-notes"
            rows={2}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </Field>

        {(formError || apiFieldErrors.moves || apiFieldErrors.notes || apiFieldErrors.from) && (
          <ErrorAlert>
            {formError || apiFieldErrors.moves || apiFieldErrors.notes || apiFieldErrors.from}
          </ErrorAlert>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={moveQuantities.isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={!canSubmit}>
            {moveQuantities.isPending ? (
              "Moving…"
            ) : (
              <>
                <Sprout size={17} aria-hidden="true" />
                Move plants
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}