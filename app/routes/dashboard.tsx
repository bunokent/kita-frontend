import { useMemo } from "react";
import { Link } from "react-router";
import { CalendarDays, FileText } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useExpenses,
  useOtherIncomes,
  usePlantings,
  useSales,
  useSummary,
} from "../hooks";
import {
  buildMonthlyLedger,
  countPlantings,
  monthEntryCount,
  roundMoney,
} from "../lib/dashboard-data";
import type { MonthPoint } from "../lib/dashboard-data";
import type {
  Expense,
  OtherIncome,
  Planting,
  SchoolYear,
  SummaryReport,
  VegetableSale,
} from "../types/api";
import { PageHeader } from "../components/PageHeader";
import { buttonClass } from "../components/ui/Button";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { CashPositionHero } from "../components/dashboard/CashPositionHero";
import { MonthlyFlowPanel } from "../components/dashboard/MonthlyFlowPanel";
import { IncomeMixPanel } from "../components/dashboard/IncomeMixPanel";
import { BalanceTrendPanel } from "../components/dashboard/BalanceTrendPanel";
import { PlantingStagePanel } from "../components/dashboard/PlantingStagePanel";
import { YearInFiguresPanel } from "../components/dashboard/YearInFiguresPanel";

interface DashboardContentProps {
  schoolYear: SchoolYear;
  summary: SummaryReport;
  sales: VegetableSale[];
  otherIncomes: OtherIncome[];
  expenses: Expense[];
  plantings: Planting[];
}

/**
 * The dashboard figures, computed once every list for the selected school year
 * has arrived so charts, income mix, and reconciliation always describe the
 * same set of entries.
 */
function DashboardContent({
  schoolYear,
  summary,
  sales,
  otherIncomes,
  expenses,
  plantings,
}: DashboardContentProps) {
  const ledger = useMemo(
    () =>
      buildMonthlyLedger({ schoolYear, sales, otherIncomes, expenses }),
    [schoolYear, sales, otherIncomes, expenses],
  );
  const counts = useMemo(() => countPlantings(plantings), [plantings]);

  const { points } = ledger;
  const monthsRange =
    points.length > 0
      ? `${points[0].longLabel} to ${points[points.length - 1].longLabel}`
      : "the school year";
  const activeMonths = points.filter(
    (point) => monthEntryCount(point) > 0,
  ).length;

  let bestIncomeMonth: MonthPoint | null = null;
  for (const point of points) {
    if (
      point.income > 0 &&
      (bestIncomeMonth === null || point.income > bestIncomeMonth.income)
    ) {
      bestIncomeMonth = point;
    }
  }

  const activeCrops = counts.planted + counts.growing + counts.harvesting;
  const netChange = roundMoney(
    ledger.incomeRecorded - summary.total_expense,
  );

  return (
    <>
      <CashPositionHero
        schoolYear={schoolYear}
        summary={summary}
        salesTotal={ledger.salesTotal}
        otherTotal={ledger.otherTotal}
      />

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <MonthlyFlowPanel
            points={points}
            rangeLabel={monthsRange}
            hasEntries={activeMonths > 0}
          />
        </div>
        <div className="xl:col-span-4">
          <IncomeMixPanel
            schoolYearLabel={schoolYear.label}
            salesTotal={ledger.salesTotal}
            otherTotal={ledger.otherTotal}
            salesCount={sales.length}
            otherCount={otherIncomes.length}
          />
        </div>
        <div className="xl:col-span-8">
          <BalanceTrendPanel
            points={points}
            beginningBalance={schoolYear.beginning_balance}
          />
        </div>
        <div className="xl:col-span-4">
          <PlantingStagePanel
            schoolYearLabel={schoolYear.label}
            counts={counts}
            total={plantings.length}
          />
        </div>
      </div>

      {ledger.outsideEntries > 0 && (
        <p className="flex items-start gap-3 rounded-control border border-kalabasa/50 bg-kalabasa/10 px-4 py-3 text-sm leading-relaxed text-ink">
          <CalendarDays
            size={18}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-ink-soft"
          />
          <span>
            <span className="font-semibold">
              {ledger.outsideEntries}{" "}
              {ledger.outsideEntries === 1 ? "entry is" : "entries are"} dated
              outside {monthsRange}.
            </span>{" "}
            Still counted in cash, income mix, and yearly totals, but left out
            of the monthly charts.
          </span>
        </p>
      )}

      <YearInFiguresPanel
        schoolYearLabel={schoolYear.label}
        netChange={netChange}
        activeCrops={activeCrops}
        totalPlantings={plantings.length}
        activeMonths={activeMonths}
        totalMonths={points.length}
        bestIncomeMonth={bestIncomeMonth}
      />
    </>
  );
}

/** Branded loading placeholder that mirrors the dashboard's real layout. */
function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col gap-5 sm:gap-6"
    >
      <span className="sr-only">Loading dashboard…</span>

      <div
        aria-hidden="true"
        className="overflow-hidden rounded-sheet bg-pechay-tint"
      >
        <div className="grid gap-8 p-5 sm:p-8 xl:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
          <div>
            <div className="h-3.5 w-20 animate-pulse rounded-full bg-pechay/25" />
            <div className="mt-4 h-11 w-60 max-w-full animate-pulse rounded-control bg-pechay/20 sm:h-14 sm:w-72" />
            <div className="mt-4 h-3.5 w-full max-w-sm animate-pulse rounded-full bg-pechay/15" />

            <div className="mt-8 flex items-baseline justify-between gap-4">
              <div className="h-3.5 w-36 animate-pulse rounded-full bg-pechay/20" />
              <div className="h-3.5 w-28 animate-pulse rounded-full bg-pechay/15" />
            </div>
            <div className="mt-3 h-3 w-full max-w-lg animate-pulse rounded-full bg-pechay/25" />
            <div className="mt-4 flex items-baseline justify-between gap-4">
              <div className="h-3.5 w-28 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-3.5 w-24 animate-pulse rounded-full bg-pechay/20" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-4">
              <div className="h-3.5 w-24 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-3.5 w-16 animate-pulse rounded-full bg-pechay/20" />
            </div>
          </div>

          <div className="rounded-control bg-white/45 p-4 sm:p-5">
            <div className="h-3.5 w-44 max-w-full animate-pulse rounded-full bg-pechay/25" />
            <div className="mt-5 flex items-baseline justify-between gap-4 border-b border-pechay/10 pb-3.5">
              <div className="h-3.5 w-28 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-3.5 w-20 animate-pulse rounded-full bg-pechay/20" />
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-pechay/10 py-3.5">
              <div className="h-3.5 w-36 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-3.5 w-20 animate-pulse rounded-full bg-pechay/20" />
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-pechay/10 py-3.5">
              <div className="h-3.5 w-32 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-3.5 w-20 animate-pulse rounded-full bg-pechay/20" />
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-4 rounded-control bg-white/60 px-3.5 py-3.5">
              <div className="h-3.5 w-20 animate-pulse rounded-full bg-pechay/15" />
              <div className="h-5 w-28 animate-pulse rounded-full bg-pechay/20" />
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="grid gap-5 xl:grid-cols-12">
        <div className="h-[320px] animate-pulse rounded-sheet bg-pechay-tint/70 xl:col-span-8 xl:h-[380px]" />
        <div className="h-[320px] animate-pulse rounded-sheet bg-pechay-tint/70 xl:col-span-4 xl:h-[380px]" />
        <div className="h-[320px] animate-pulse rounded-sheet bg-pechay-tint/70 xl:col-span-8 xl:h-[410px]" />
        <div className="h-[320px] animate-pulse rounded-sheet bg-pechay-tint/70 xl:col-span-4 xl:h-[410px]" />
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const {
    years,
    selected,
    selectedId,
    loading: yearsLoading,
  } = useSchoolYear();

  const summaryQuery = useSummary(selectedId);
  const salesQuery = useSales(selectedId, null);
  const otherQuery = useOtherIncomes(selectedId);
  const expenseQuery = useExpenses(selectedId);
  const plantingQuery = usePlantings(selectedId, null);

  const queryError =
    summaryQuery.isError ||
    salesQuery.isError ||
    otherQuery.isError ||
    expenseQuery.isError ||
    plantingQuery.isError;
  const queriesLoading =
    summaryQuery.isLoading ||
    salesQuery.isLoading ||
    otherQuery.isLoading ||
    expenseQuery.isLoading ||
    plantingQuery.isLoading;

  // While the stored school year is being validated the provider picks the
  // active year in an effect; keep the skeleton up for that frame instead of
  // flashing a "no school year" message.
  const noSchoolYear = !yearsLoading && years.length === 0;
  const waitingForSelection =
    !yearsLoading && years.length > 0 && selected === null;
  const loading = yearsLoading || waitingForSelection || queriesLoading;

  const summary = summaryQuery.data;
  const sales = salesQuery.data;
  const otherIncomes = otherQuery.data;
  const expenses = expenseQuery.data;
  const plantings = plantingQuery.data;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <PageHeader
        title="Dashboard"
        description={
          <>
            Cash, income, and crops at a glance for{" "}
            <span className="whitespace-nowrap">
              S.Y. {selected?.label ?? "…"}.
            </span>
          </>
        }
        actions={
          <Link to="/app/reports" className={buttonClass("outline")}>
            <FileText size={18} aria-hidden="true" />
            Open reports
          </Link>
        }
      />

      {queryError ? (
        <ErrorAlert>
          Could not load the dashboard figures. Check your internet connection
          and try again.
        </ErrorAlert>
      ) : loading ? (
        <DashboardSkeleton />
      ) : noSchoolYear ? (
        <ErrorAlert>
          No school year is set up yet. Create one under{" "}
          <Link
            to="/app/school-years"
            className="font-semibold underline underline-offset-2"
          >
            School Year
          </Link>{" "}
          to see the garden's dashboard.
        </ErrorAlert>
      ) : selected &&
        summary &&
        sales &&
        otherIncomes &&
        expenses &&
        plantings ? (
        <DashboardContent
          schoolYear={selected}
          summary={summary}
          sales={sales}
          otherIncomes={otherIncomes}
          expenses={expenses}
          plantings={plantings}
        />
      ) : null}
    </div>
  );
}
