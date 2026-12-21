import { useMemo } from "react";
import { Link } from "react-router";
import { FileText } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useExpenses,
  useOtherIncomes,
  usePlantings,
  useSales,
  useSummary,
} from "../hooks";
import { peso, shortDate } from "../lib/format";
import type { VegetableSale } from "../types/api";
import { PageHeader } from "../components/PageHeader";
import { buttonClass } from "../components/ui/Button";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";

interface RecentEntry {
  date: string;
  particulars: string;
  income: number | null;
  expense: number | null;
}

/**
 * The ledger at a glance: the cash answer first, then the income and expense
 * figures that explain it, then the latest lines recorded in the sheet.
 */
export default function BalancePage() {
  const { selected, selectedId } = useSchoolYear();
  const { data: summary, isLoading, isError } = useSummary(selectedId);
  const { data: growing } = usePlantings(selectedId, "growing");
  const { data: allSales } = useSales(selectedId, null);
  const { data: otherIncomes } = useOtherIncomes(selectedId);
  const { data: expenses } = useExpenses(selectedId);

  const lastSale: VegetableSale | undefined = useMemo(() => {
    if (!allSales || allSales.length === 0) {
      return undefined;
    }
    return [...allSales].sort((a, b) => b.sale_date.localeCompare(a.sale_date))[0];
  }, [allSales]);

  const recent = useMemo<RecentEntry[]>(() => {
    const rows: RecentEntry[] = [
      ...(allSales ?? []).map((sale) => ({
        date: sale.sale_date,
        particulars: `${sale.vegetable_name} to ${sale.purchaser}`,
        income: sale.amount,
        expense: null,
      })),
      ...(otherIncomes ?? []).map((income) => ({
        date: income.income_date,
        particulars: income.particulars,
        income: income.amount,
        expense: null,
      })),
      ...(expenses ?? []).map((expense) => ({
        date: expense.expense_date,
        particulars: expense.particulars,
        income: null,
        expense: expense.amount,
      })),
    ];
    return rows.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [allSales, otherIncomes, expenses]);

  const recentLoading =
    allSales === undefined && otherIncomes === undefined && expenses === undefined;

  const growingNames = (growing ?? [])
    .map((planting) => planting.vegetable_name)
    .join(", ");

  return (
    <div className="flex flex-col gap-7">
      <PageHeader
        title="Balance"
        description={
          <>
            The garden ledger for{" "}
            <span className="whitespace-nowrap">
              S.Y. {selected?.label ?? "…"}
            </span>{" "}
            — what came in, what went out, and what remains.
          </>
        }
        actions={
          <Link to="/app/reports" className={buttonClass("outline")}>
            <FileText size={18} aria-hidden="true" />
            Open reports
          </Link>
        }
      />

      {isLoading && <LoadingState label="Loading ledger summary…" rows={3} />}
      {isError && (
        <ErrorAlert>
          Could not load the summary. Check your internet connection and try
          again.
        </ErrorAlert>
      )}

      {summary && (
        <section
          aria-label="Ledger summary"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          <div className="grid gap-6 p-5 md:grid-cols-[1.05fr_0.95fr] md:gap-8 md:p-8">
            <div>
              <p className="text-sm font-medium text-ink-soft">Cash in bank</p>
              <p className="mt-2 whitespace-nowrap font-display text-[clamp(2.6rem,6vw,4.15rem)] font-bold leading-none tracking-[-0.04em] text-talong tabular-nums">
                {peso(summary.cash_balance)}
              </p>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-soft">
                What remains after expenses for S.Y.{" "}
                {selected?.label ?? summary.school_year}.
              </p>
              <p className="mt-5 inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-full bg-paper px-3 py-1.5 text-xs text-ink-soft">
                <span>Beginning balance</span>
                <span className="font-semibold tabular-nums text-ink">
                  {peso(selected?.beginning_balance ?? 0)}
                </span>
              </p>
            </div>

            <dl className="flex flex-col justify-center border-t border-rule md:border-l md:border-t-0 md:pl-8">
              <div className="flex items-baseline justify-between gap-4 py-3.5 md:pt-0">
                <dt>
                  <span className="block font-medium text-ink">
                    Total income
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-ink-soft">
                    Beginning balance + all income
                  </span>
                </dt>
                <dd className="num whitespace-nowrap text-lg font-semibold text-pechay">
                  {peso(summary.total_income)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 border-t border-rule py-3.5 md:pb-0">
                <dt>
                  <span className="block font-medium text-ink">Expenses</span>
                  <span className="mt-0.5 block text-sm leading-snug text-ink-soft">
                    All recorded garden costs
                  </span>
                </dt>
                <dd className="num whitespace-nowrap text-lg font-semibold text-sili">
                  −{peso(summary.total_expense)}
                </dd>
              </div>
            </dl>
          </div>

          <dl className="grid border-t border-rule bg-paper/50 text-sm sm:grid-cols-2">
            <div className="border-b border-rule px-5 py-3.5 sm:border-b-0 sm:border-r md:px-8">
              <dt className="text-ink-soft">Growing now</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {growingNames || "Nothing growing yet"}
              </dd>
            </div>
            <div className="px-5 py-3.5 md:px-8">
              <dt className="text-ink-soft">Last sale</dt>
              <dd className="mt-0.5 font-medium text-ink">
                {lastSale
                  ? `${shortDate(lastSale.sale_date)} · ${lastSale.purchaser} · ${peso(lastSale.amount)}`
                  : "No sales recorded yet"}
              </dd>
            </div>
          </dl>
        </section>
      )}

      <section aria-label="Recent entries" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-title font-semibold text-ink">
            Recent entries
          </h2>
          <Link
            to="/app/sales"
            className="text-sm font-medium text-pechay underline-offset-4 transition-colors hover:text-pechay-dark hover:underline"
          >
            View sales
          </Link>
        </div>

        {recentLoading ? (
          <LoadingState label="Loading recent entries…" rows={2} />
        ) : recent.length === 0 ? (
          <EmptyState
            message="No entries yet. Add the first sale and it will show up here."
            action={
              <Link to="/app/sales" className={buttonClass()}>
                Add a sale
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-sheet border border-rule bg-surface">
            <div className="hidden overflow-x-auto lg:block">
              <table className="ledger">
                <thead>
                  <tr>
                    <th scope="col" className="w-[16%]">
                      Date
                    </th>
                    <th scope="col" className="w-[42%]">
                      Particulars
                    </th>
                    <th scope="col" className="w-[21%] text-right">
                      Income
                    </th>
                    <th scope="col" className="w-[21%] text-right">
                      Expenses
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((entry, index) => (
                    <tr key={index}>
                      <td className="whitespace-nowrap text-ink-soft">
                        {shortDate(entry.date)}
                      </td>
                      <td className="font-medium text-ink">
                        {entry.particulars}
                      </td>
                      <td className="num whitespace-nowrap font-medium text-pechay">
                        {entry.income !== null ? peso(entry.income) : ""}
                      </td>
                      <td className="num whitespace-nowrap font-medium text-sili">
                        {entry.expense !== null
                          ? `−${peso(entry.expense)}`
                          : ""}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-rule lg:hidden">
              {recent.map((entry, index) => (
                <li
                  key={index}
                  className="flex items-start justify-between gap-4 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {entry.particulars}
                    </p>
                    <p className="mt-0.5 text-sm text-ink-soft">
                      {shortDate(entry.date)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {entry.income !== null && (
                      <p className="num whitespace-nowrap font-semibold text-pechay">
                        {peso(entry.income)}
                      </p>
                    )}
                    {entry.expense !== null && (
                      <p className="num whitespace-nowrap font-semibold text-sili">
                        −{peso(entry.expense)}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
