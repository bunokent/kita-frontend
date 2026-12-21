import { useMemo } from "react";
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

interface RecentEntry {
  date: string;
  particulars: string;
  income: number | null;
  expense: number | null;
}

/**
 * The ledger strip: Income − Expenses = Cash in bank, the way her sheet
 * reads. One strip, not four tiles.
 */
export default function DashboardPage() {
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

  const growingNames = (growing ?? [])
    .map((planting) => planting.vegetable_name)
    .join(", ");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-page font-bold">
        S.Y. {selected?.label ?? "…"}
      </h1>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && (
        <p role="alert" className="text-sili">
          Could not load the summary. Check your internet connection and try
          again.
        </p>
      )}

      {summary && (
        <section
          aria-label="Ledger"
          className="border border-rule bg-surface p-4 md:p-6"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:gap-4">
            <Figure label="Income" value={peso(summary.total_income)} tone="text-pechay" />
            <span
              aria-hidden="true"
              className="hidden pb-3 font-display text-section font-semibold text-ink-soft md:block"
            >
              −
            </span>
            <Figure
              operator="−"
              label="Expenses"
              value={peso(summary.total_expense)}
              tone="text-sili"
            />
            <span
              aria-hidden="true"
              className="hidden pb-3 font-display text-section font-semibold text-ink-soft md:block"
            >
              =
            </span>
            <Figure
              operator="="
              label="Cash in bank"
              value={peso(summary.cash_balance)}
              tone="text-talong"
            />
          </div>

          <div className="mt-5 flex flex-col gap-1 text-step-0 text-ink-soft md:flex-row md:justify-between">
            <p>Growing now: {growingNames || "nothing yet"}</p>
            <p>
              {lastSale
                ? `Last sale: ${shortDate(lastSale.sale_date)}, ${lastSale.purchaser}, ${peso(lastSale.amount)}`
                : "Last sale: none yet"}
            </p>
          </div>
        </section>
      )}

      <section aria-label="Recent entries">
        <h2 className="mb-2 font-display text-title font-semibold">
          Recent entries
        </h2>
        {recent.length === 0 ? (
          <p className="text-ink-soft">
            No entries yet. Add the first sale on the Sales page.
          </p>
        ) : (
          <div className="overflow-x-auto border border-rule bg-surface">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[16%]">Date</th>
                  <th scope="col" className="w-[44%]">Particulars</th>
                  <th scope="col" className="w-[20%] text-right">Income</th>
                  <th scope="col" className="w-[20%] text-right">Expenses</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((entry, index) => (
                  <tr key={index}>
                    <td className="whitespace-nowrap">{shortDate(entry.date)}</td>
                    <td>{entry.particulars}</td>
                    <td className="num w-[20%] whitespace-nowrap text-pechay">
                      {entry.income !== null ? peso(entry.income) : ""}
                    </td>
                    <td className="num w-[20%] whitespace-nowrap text-sili">
                      {entry.expense !== null ? `−${peso(entry.expense)}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

interface FigureProps {
  label: string;
  value: string;
  tone: string;
  /** Kept at the start of the line on phones, where the figures stack. */
  operator?: string;
}

function Figure({ label, value, tone, operator }: FigureProps) {
  return (
    <div>
      <div className="flex items-baseline gap-2">
        {operator && (
          <span
            aria-hidden="true"
            className="font-display text-section font-semibold text-ink-soft md:hidden"
          >
            {operator}
          </span>
        )}
        <p className="text-step-0 text-ink-soft">{label}</p>
      </div>
      <p className={`num font-display text-display font-bold ${tone}`}>
        {value}
      </p>
    </div>
  );
}
