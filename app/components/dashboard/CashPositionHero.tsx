import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import type { SchoolYear, SummaryReport } from "../../types/api";
import { peso } from "../../lib/format";
import { roundMoney } from "../../lib/dashboard-data";

interface CashPositionHeroProps {
  schoolYear: SchoolYear;
  summary: SummaryReport;
  salesTotal: number;
  otherTotal: number;
}

/**
 * The dashboard's anchor: what the garden holds in the bank, how the available
 * funds were used, and the arithmetic that reconciles it to the ledger.
 */
export function CashPositionHero({
  schoolYear,
  summary,
  salesTotal,
  otherTotal,
}: CashPositionHeroProps) {
  const incomeRecorded = roundMoney(salesTotal + otherTotal);
  const available = roundMoney(schoolYear.beginning_balance + incomeRecorded);
  const expenses = summary.total_expense;
  const cash = summary.cash_balance;
  const shortfall = cash < 0;
  const hasFunds = available > 0;
  const spentPct = hasFunds ? Math.round((expenses / available) * 100) : 0;
  const cashPct = shortfall ? 0 : Math.max(0, 100 - spentPct);
  const spentWidth = hasFunds
    ? shortfall
      ? 100
      : Math.min(100, Math.max(0, (expenses / available) * 100))
    : 0;
  const cashWidth = hasFunds ? 100 - spentWidth : 0;

  const barLabel = shortfall
    ? `Garden costs of ${peso(expenses)} exceed the ${peso(available)} available by ${peso(Math.abs(cash))}.`
    : `Of ${peso(available)} available, ${peso(expenses)} went to garden costs and ${peso(cash)} remains as cash.`;

  return (
    <section
      aria-labelledby="cash-position-heading"
      className="overflow-hidden rounded-sheet bg-pechay text-white"
    >
      <div className="grid xl:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        <div className="flex flex-col p-5 sm:p-8">
          <h2
            id="cash-position-heading"
            className="text-sm font-medium text-white/75"
          >
            Cash in bank
          </h2>
          <p className="mt-2.5 whitespace-nowrap font-display text-[clamp(2.25rem,5vw,4.25rem)] font-bold leading-none tracking-[-0.045em] tabular-nums">
            {peso(cash)}
          </p>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/80">
            What remains after all recorded income and garden costs for{" "}
            <span className="whitespace-nowrap">S.Y. {schoolYear.label}</span>.
          </p>

          <div className="mt-7 max-w-lg">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
              <span className="font-medium text-white/80">
                Use of available funds
              </span>
              <span className="tabular-nums text-white/70">
                {peso(available)} available
              </span>
            </div>
            <div
              role="img"
              aria-label={barLabel}
              className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full bg-white/15"
            >
              {spentWidth > 0 && (
                <span
                  className="h-full bg-kalabasa"
                  style={{ width: `${spentWidth}%` }}
                />
              )}
              {cashWidth > 0 && (
                <span
                  className="h-full bg-white/85"
                  style={{ width: `${cashWidth}%` }}
                />
              )}
            </div>
            <dl className="mt-3 flex flex-col gap-2 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="flex items-center gap-2 text-white/80">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-kalabasa"
                  />
                  Garden costs
                </dt>
                <dd className="whitespace-nowrap font-semibold tabular-nums text-white">
                  {peso(expenses)}
                  <span className="ml-1.5 font-normal text-white/70">
                    · {spentPct}%
                  </span>
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="flex items-center gap-2 text-white/80">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/85"
                  />
                  {shortfall ? "Shortfall" : "Cash remaining"}
                </dt>
                <dd className="whitespace-nowrap font-semibold tabular-nums text-white">
                  {peso(shortfall ? Math.abs(cash) : cash)}
                  {!shortfall && (
                    <span className="ml-1.5 font-normal text-white/70">
                      · {cashPct}%
                    </span>
                  )}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-white/70">
              The beginning balance plus all income recorded this year.
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between border-t border-white/15 bg-black/10 p-5 sm:p-8 xl:border-l xl:border-t-0">
          <div>
            <h3 className="text-sm font-medium text-white/75">
              How the balance is made up
            </h3>
            <dl className="mt-2 flex flex-col">
              <div className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-[15px] text-white/80">Beginning balance</dt>
                <dd className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-white">
                  {peso(schoolYear.beginning_balance)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-white/10 py-3">
                <dt>
                  <span className="block text-[15px] text-white/80">
                    Add income recorded
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-white/70">
                    {peso(salesTotal)} sales · {peso(otherTotal)} other income
                  </span>
                </dt>
                <dd className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-white">
                  +{peso(incomeRecorded)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-white/10 py-3">
                <dt className="text-[15px] text-white/80">
                  Less garden expenses
                </dt>
                <dd className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-white">
                  −{peso(expenses)}
                </dd>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-4 rounded-control bg-white/[0.08] px-3.5 py-3 sm:px-4 sm:py-3.5">
                <dt className="text-sm font-medium text-white/80">
                  Cash in bank
                </dt>
                <dd className="whitespace-nowrap font-display text-xl font-bold tracking-[-0.02em] tabular-nums text-white sm:text-2xl">
                  {peso(cash)}
                </dd>
              </div>
            </dl>
          </div>
          <Link
            to="/app/balance"
            className="mt-5 inline-flex min-h-10 w-fit items-center gap-2 rounded-control text-sm font-semibold text-white underline-offset-4 transition-colors hover:underline"
          >
            Open the full balance
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
