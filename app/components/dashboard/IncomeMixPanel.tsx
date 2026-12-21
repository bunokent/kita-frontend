import { roundMoney } from "../../lib/dashboard-data";
import { peso } from "../../lib/format";
import { CHART_COLORS } from "./chart-utils";

interface IncomeMixPanelProps {
  schoolYearLabel: string;
  salesTotal: number;
  otherTotal: number;
  salesCount: number;
  otherCount: number;
}

const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Where recorded income came from: vegetable sales against other income. */
export function IncomeMixPanel({
  schoolYearLabel,
  salesTotal,
  otherTotal,
  salesCount,
  otherCount,
}: IncomeMixPanelProps) {
  const total = roundMoney(salesTotal + otherTotal);
  const salesShare = total > 0 ? salesTotal / total : 0;
  const salesPct = total > 0 ? Math.round(salesShare * 100) : 0;
  const otherPct = total > 0 ? 100 - salesPct : 0;

  const countsLabel =
    salesCount === 0 && otherCount === 0
      ? "Nothing recorded yet this school year."
      : `${salesCount} ${salesCount === 1 ? "sale" : "sales"} and ${otherCount} other income ${otherCount === 1 ? "entry" : "entries"}`;

  const ringLabel =
    total > 0
      ? `Income mix: vegetable sales ${peso(salesTotal)} (${salesPct}%) and other income ${peso(otherTotal)} (${otherPct}%).`
      : "No income recorded this school year yet.";

  return (
    <section
      aria-labelledby="income-mix-heading"
      className="flex h-full flex-col rounded-sheet border border-rule bg-surface p-4 sm:p-6"
    >
      <h2
        id="income-mix-heading"
        className="font-display text-title font-semibold text-ink"
      >
        Income mix
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-ink-soft">
        Recorded income for{" "}
        <span className="whitespace-nowrap">S.Y. {schoolYearLabel}</span>,
        without the beginning balance.
      </p>

      <div className="mt-4">
        <p className="font-display text-[2rem] font-bold leading-none tracking-[-0.035em] tabular-nums text-pechay">
          {peso(total)}
        </p>
        <p className="mt-1.5 text-sm leading-snug text-ink-soft">
          {countsLabel}
        </p>
      </div>

      <div className="mt-4 flex flex-1 items-center justify-center">
        <div
          role="img"
          aria-label={ringLabel}
          className="relative h-[148px] w-[148px]"
        >
          <svg viewBox="0 0 160 160" aria-hidden="true" className="h-full w-full">
            <circle
              cx="80"
              cy="80"
              r={RADIUS}
              fill="none"
              stroke={CHART_COLORS.paper}
              strokeWidth="18"
            />
            {total > 0 && salesShare > 0 && (
              <circle
                cx="80"
                cy="80"
                r={RADIUS}
                fill="none"
                stroke={CHART_COLORS.pechay}
                strokeWidth="18"
                strokeDasharray={`${salesShare * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                transform="rotate(-90 80 80)"
              />
            )}
            {total > 0 && salesShare < 1 && (
              <circle
                cx="80"
                cy="80"
                r={RADIUS}
                fill="none"
                stroke={CHART_COLORS.kalabasa}
                strokeWidth="18"
                strokeDasharray={`${(1 - salesShare) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={-salesShare * CIRCUMFERENCE}
                transform="rotate(-90 80 80)"
              />
            )}
          </svg>
          <div
            aria-hidden="true"
            className="absolute inset-0 flex flex-col items-center justify-center"
          >
            <span className="font-display text-[1.75rem] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
              {salesPct}%
            </span>
            <span className="mt-1 text-xs font-medium text-ink-soft">
              from sales
            </span>
          </div>
        </div>
      </div>

      <dl className="mt-4 flex flex-col">
        <div className="flex items-baseline justify-between gap-3 border-t border-rule py-3">
          <dt className="flex min-w-0 items-center gap-2.5 text-sm text-ink">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-pechay"
            />
            Vegetable sales
          </dt>
          <dd className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-sm">
            <span className="font-semibold tabular-nums text-ink">
              {peso(salesTotal)}
            </span>
            <span className="w-9 text-right text-xs font-medium tabular-nums text-ink-soft">
              {salesPct}%
            </span>
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-rule py-3">
          <dt className="flex min-w-0 items-center gap-2.5 text-sm text-ink">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-kalabasa"
            />
            Other income
          </dt>
          <dd className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-sm">
            <span className="font-semibold tabular-nums text-ink">
              {peso(otherTotal)}
            </span>
            <span className="w-9 text-right text-xs font-medium tabular-nums text-ink-soft">
              {otherPct}%
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
