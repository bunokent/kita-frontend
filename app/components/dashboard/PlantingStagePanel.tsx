import { Link } from "react-router";
import { ArrowRight, Plus } from "lucide-react";
import type { PlantingStatus } from "../../types/api";
import { STATUS_LABELS, STATUS_ORDER } from "../Stake";
import { buttonClass } from "../ui/Button";

interface PlantingStagePanelProps {
  schoolYearLabel: string;
  counts: Record<PlantingStatus, number>;
  total: number;
}

// Matches the status badges used on the Plantings and Reports screens.
const STAGE_COLOR: Record<PlantingStatus, string> = {
  planted: "bg-ink-soft/45",
  growing: "bg-pechay",
  harvesting: "bg-kalabasa",
  finished: "bg-talong",
  failed: "bg-sili",
};

/** How the school year's plantings are spread across the five crop stages. */
export function PlantingStagePanel({
  schoolYearLabel,
  counts,
  total,
}: PlantingStagePanelProps) {
  const spread = STATUS_ORDER.filter((status) => counts[status] > 0)
    .map((status) => `${counts[status]} ${STATUS_LABELS[status].toLowerCase()}`)
    .join(", ");

  return (
    <section
      aria-labelledby="planting-stage-heading"
      className="flex h-full flex-col rounded-sheet border border-rule bg-surface p-4 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2
            id="planting-stage-heading"
            className="font-display text-title font-semibold text-ink"
          >
            Plantings by stage
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            Where every crop stands for{" "}
            <span className="whitespace-nowrap">S.Y. {schoolYearLabel}</span>.
          </p>
        </div>
        <p className="shrink-0 text-right">
          <span className="block font-display text-[2rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
            {total}
          </span>
          <span className="mt-1 block text-xs font-medium text-ink-soft">
            {total === 1 ? "planting" : "plantings"}
          </span>
        </p>
      </div>

      {total === 0 ? (
        <>
          <p className="mt-4 flex flex-1 items-center rounded-control bg-paper px-4 py-5 text-sm leading-relaxed text-ink-soft">
            No plantings recorded for this school year yet. Add the first crop
            to start tracking its stages.
          </p>
          <Link
            to="/app/plantings"
            className={buttonClass("outline", "sm", "mt-4 w-fit")}
          >
            <Plus size={16} aria-hidden="true" />
            Add planting
          </Link>
        </>
      ) : (
        <>
          <div
            role="img"
            aria-label={`Plantings by stage: ${spread}.`}
            className="mt-4 flex h-3 overflow-hidden rounded-full bg-paper"
          >
            {STATUS_ORDER.map((status) =>
              counts[status] > 0 ? (
                <span
                  key={status}
                  aria-hidden="true"
                  className={`h-full ${STAGE_COLOR[status]}`}
                  style={{ width: `${(counts[status] / total) * 100}%` }}
                />
              ) : null,
            )}
          </div>

          <dl className="mt-3 flex flex-1 flex-col">
            {STATUS_ORDER.map((status) => (
              <div
                key={status}
                className="flex flex-1 items-center justify-between gap-3 border-b border-rule/70 py-2.5 last:border-b-0"
              >
                <dt className="flex items-center gap-2.5 text-sm text-ink">
                  <span
                    aria-hidden="true"
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${STAGE_COLOR[status]}`}
                  />
                  {STATUS_LABELS[status]}
                </dt>
                <dd className="text-sm font-semibold tabular-nums text-ink">
                  {counts[status]}
                </dd>
              </div>
            ))}
          </dl>

          <Link
            to="/app/plantings"
            className="mt-3 inline-flex min-h-10 w-fit items-center gap-1.5 text-sm font-semibold text-pechay underline-offset-4 transition-colors hover:text-pechay-dark hover:underline"
          >
            View plantings
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </>
      )}
    </section>
  );
}
