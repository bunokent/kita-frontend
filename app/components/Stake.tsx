import { Badge } from "./ui/Badge";
import type { BadgeTone } from "./ui/Badge";
import { StageIcon } from "./StakeIcons";
import { daysSince, shortDate, todayISO } from "../lib/format";
import type { Planting, PlantingStatus } from "../types/api";

export const STATUS_LABELS: Record<PlantingStatus, string> = {
  planted: "Planted",
  growing: "Growing",
  harvesting: "Harvesting",
  finished: "Finished",
  failed: "Failed",
};

export const STATUS_TONES: Record<PlantingStatus, BadgeTone> = {
  planted: "neutral",
  growing: "pechay",
  harvesting: "kalabasa",
  finished: "talong",
  failed: "sili",
};

export const STATUS_ORDER: PlantingStatus[] = [
  "planted",
  "growing",
  "harvesting",
  "finished",
  "failed",
];

interface StakeProps {
  planting: Planting;
  justMoved: boolean;
  onStatusChange: (status: PlantingStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * The memorable element: a narrow tall tag with a pointed bottom, like a
 * garden marker pushed into soil. Colour is never the only signal — the
 * status is always a word too.
 */
export function Stake({
  planting,
  justMoved,
  onStatusChange,
  onEdit,
  onDelete,
}: StakeProps) {
  const today = todayISO();
  const checkHarvest =
    planting.expected_harvest_on !== null &&
    planting.expected_harvest_on !== undefined &&
    planting.expected_harvest_on < today &&
    (planting.status === "planted" || planting.status === "growing");

  return (
    <div
      className={`stake stake-${planting.status} ${justMoved ? "stake-moved" : ""} flex w-full flex-col gap-1 p-3 sm:w-44`}
    >
      <div className="flex items-start justify-between gap-2">
        <StageIcon status={planting.status} />
        <span className="text-step-0 font-medium">{STATUS_LABELS[planting.status]}</span>
      </div>

      <p className="font-display text-title font-semibold leading-tight">
        {planting.vegetable_name}
      </p>
      {planting.location && (
        <p className="text-step-0 opacity-80">{planting.location}</p>
      )}
      <p className="text-step-0 opacity-80">
        day {daysSince(planting.planted_on)}
        {planting.expected_harvest_on
          ? ` · harvest ${shortDate(planting.expected_harvest_on)}`
          : ""}
      </p>

      {checkHarvest && (
        <Badge tone="kalabasa" className="self-start">
          Check harvest
        </Badge>
      )}

      <label className="sr-only" htmlFor={`status-${planting.id}`}>
        Status of {planting.vegetable_name}
      </label>
      <select
        id={`status-${planting.id}`}
        value={planting.status}
        onChange={(event) => {
          const nextStatus = event.target.value as PlantingStatus;
          if (nextStatus === "failed") {
            onEdit();
            return;
          }
          onStatusChange(nextStatus);
        }}
        className="min-h-10 rounded-sm border border-rule bg-surface px-2 text-step-0 text-ink"
      >
        {STATUS_ORDER.map((status) => (
          <option key={status} value={status}>
            {STATUS_LABELS[status]}
          </option>
        ))}
      </select>

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onEdit}
          className="min-h-8 text-step-0 underline underline-offset-2"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-8 text-step-0 underline underline-offset-2"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
