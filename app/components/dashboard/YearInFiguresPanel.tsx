import type { MonthPoint } from "../../lib/dashboard-data";
import { peso, signedPeso } from "../../lib/format";

interface YearInFiguresPanelProps {
  schoolYearLabel: string;
  netChange: number;
  activeCrops: number;
  totalPlantings: number;
  activeMonths: number;
  totalMonths: number;
  bestIncomeMonth: MonthPoint | null;
}

const VALUE_CLASS =
  "font-display text-[1.65rem] font-bold leading-none tracking-[-0.03em] tabular-nums";
const NOTE_CLASS = "mt-2.5 text-[13px] leading-relaxed text-ink-soft";

/** Four summary statistics that do not repeat the charts above. */
export function YearInFiguresPanel({
  schoolYearLabel,
  netChange,
  activeCrops,
  totalPlantings,
  activeMonths,
  totalMonths,
  bestIncomeMonth,
}: YearInFiguresPanelProps) {
  const netColor =
    netChange < 0 ? "text-sili" : netChange > 0 ? "text-pechay" : "text-ink";

  return (
    <section
      aria-labelledby="year-figures-heading"
      className="overflow-hidden rounded-sheet border border-rule bg-surface"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-rule px-5 py-4 sm:px-6">
        <h2
          id="year-figures-heading"
          className="font-display text-title font-semibold text-ink"
        >
          School year in figures
        </h2>
        <p className="text-sm text-ink-soft">S.Y. {schoolYearLabel}</p>
      </div>

      <dl className="grid gap-px bg-rule sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col bg-surface p-5">
          <dt className="text-sm font-medium text-ink-soft">
            Net change for the year
          </dt>
          <dd className="mt-2.5 flex flex-1 flex-col">
            <span className={`${VALUE_CLASS} ${netColor}`}>
              {signedPeso(netChange)}
            </span>
            <span className={NOTE_CLASS}>
              Income recorded minus garden expenses, before the beginning
              balance.
            </span>
          </dd>
        </div>

        <div className="flex flex-col bg-surface p-5">
          <dt className="text-sm font-medium text-ink-soft">Active crops</dt>
          <dd className="mt-2.5 flex flex-1 flex-col">
            <span className="flex items-baseline gap-1.5">
              <span className={`${VALUE_CLASS} text-ink`}>{activeCrops}</span>
              <span className="text-sm font-medium text-ink-soft">
                {activeCrops === 1 ? "crop" : "crops"}
              </span>
            </span>
            <span className={NOTE_CLASS}>
              {totalPlantings > 0
                ? `Planted, growing, or harvesting, out of ${totalPlantings} recorded ${totalPlantings === 1 ? "planting" : "plantings"}.`
                : "No plantings recorded for this school year yet."}
            </span>
          </dd>
        </div>

        <div className="flex flex-col bg-surface p-5">
          <dt className="text-sm font-medium text-ink-soft">
            Months with activity
          </dt>
          <dd className="mt-2.5 flex flex-1 flex-col">
            <span className="flex items-baseline gap-1.5">
              <span className={`${VALUE_CLASS} text-ink`}>{activeMonths}</span>
              <span className="text-sm font-medium text-ink-soft">
                of {totalMonths} months
              </span>
            </span>
            <span className={NOTE_CLASS}>
              Months with at least one sale, income entry, or expense.
            </span>
          </dd>
        </div>

        <div className="flex flex-col bg-surface p-5">
          <dt className="text-sm font-medium text-ink-soft">
            Largest income month
          </dt>
          <dd className="mt-2.5 flex flex-1 flex-col">
            <span
              className={`${VALUE_CLASS} ${bestIncomeMonth ? "text-pechay" : "text-ink-soft"}`}
            >
              {bestIncomeMonth ? peso(bestIncomeMonth.income) : "—"}
            </span>
            <span className={NOTE_CLASS}>
              {bestIncomeMonth
                ? `${bestIncomeMonth.longLabel} recorded the most income in a single month.`
                : "No income recorded for this school year yet."}
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
