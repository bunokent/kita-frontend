import type {
  Expense,
  OtherIncome,
  Planting,
  PlantingStatus,
  SchoolYear,
  VegetableSale,
} from "../types/api";
import { monthLabel, shortMonthLabel } from "./format";
import { schoolYearMonths } from "./school-year-months";

/** One month of the school year with its recorded income, spending and running balance. */
export interface MonthPoint {
  month: string;
  shortLabel: string;
  longLabel: string;
  sales: number;
  otherIncome: number;
  income: number;
  expense: number;
  net: number;
  balance: number;
  salesCount: number;
  otherCount: number;
  expenseCount: number;
}

export interface MonthlyLedger {
  points: MonthPoint[];
  salesTotal: number;
  otherTotal: number;
  incomeRecorded: number;
  /** Entries dated outside the school year's twelve months. */
  outsideEntries: number;
}

/** Money is stored to the centavo; round after every sum to avoid float drift. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function countPlantings(
  plantings: Planting[],
): Record<PlantingStatus, number> {
  const counts: Record<PlantingStatus, number> = {
    planted: 0,
    growing: 0,
    harvesting: 0,
    finished: 0,
    failed: 0,
  };
  for (const planting of plantings) {
    counts[planting.status] += 1;
  }
  return counts;
}

export function monthEntryCount(point: MonthPoint): number {
  return point.salesCount + point.otherCount + point.expenseCount;
}

/** Latest month index with at least one recorded entry, or -1 when empty. */
export function latestActiveMonthIndex(points: MonthPoint[]): number {
  for (let i = points.length - 1; i >= 0; i--) {
    if (monthEntryCount(points[i]) > 0) {
      return i;
    }
  }
  return -1;
}

interface MonthlyLedgerInput {
  schoolYear: SchoolYear;
  sales: VegetableSale[];
  otherIncomes: OtherIncome[];
  expenses: Expense[];
}

/**
 * Splits the year's sales, other income and expenses into the twelve school-year
 * months (June to May) and walks the running cash balance from the beginning
 * balance. Every list total still includes entries dated outside those months,
 * so the income mix and reconciliation always match the summary report.
 */
export function buildMonthlyLedger({
  schoolYear,
  sales,
  otherIncomes,
  expenses,
}: MonthlyLedgerInput): MonthlyLedger {
  const points: MonthPoint[] = schoolYearMonths(schoolYear.label).map(
    (month) => ({
      month,
      shortLabel: shortMonthLabel(month),
      longLabel: monthLabel(month),
      sales: 0,
      otherIncome: 0,
      income: 0,
      expense: 0,
      net: 0,
      balance: 0,
      salesCount: 0,
      otherCount: 0,
      expenseCount: 0,
    }),
  );
  const byMonth = new Map(points.map((point) => [point.month, point]));

  let outsideEntries = 0;
  let salesTotal = 0;
  let otherTotal = 0;

  for (const sale of sales) {
    salesTotal = roundMoney(salesTotal + sale.amount);
    const point = byMonth.get(sale.sale_date.slice(0, 7));
    if (!point) {
      outsideEntries += 1;
      continue;
    }
    point.sales = roundMoney(point.sales + sale.amount);
    point.salesCount += 1;
  }

  for (const income of otherIncomes) {
    otherTotal = roundMoney(otherTotal + income.amount);
    const point = byMonth.get(income.income_date.slice(0, 7));
    if (!point) {
      outsideEntries += 1;
      continue;
    }
    point.otherIncome = roundMoney(point.otherIncome + income.amount);
    point.otherCount += 1;
  }

  for (const expense of expenses) {
    const point = byMonth.get(expense.expense_date.slice(0, 7));
    if (!point) {
      outsideEntries += 1;
      continue;
    }
    point.expense = roundMoney(point.expense + expense.amount);
    point.expenseCount += 1;
  }

  let running = roundMoney(schoolYear.beginning_balance);
  for (const point of points) {
    point.income = roundMoney(point.sales + point.otherIncome);
    point.net = roundMoney(point.income - point.expense);
    running = roundMoney(running + point.net);
    point.balance = running;
  }

  return {
    points,
    salesTotal,
    otherTotal,
    incomeRecorded: roundMoney(salesTotal + otherTotal),
    outsideEntries,
  };
}
