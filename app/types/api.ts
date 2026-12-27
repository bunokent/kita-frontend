// Types that mirror the backend DTOs (backend.md §6). JSON is snake_case on
// both sides, so no conversion happens anywhere. Dates are YYYY-MM-DD strings.

export interface LoginResponse {
  token: string | null;
  email: string;
  role: string | null;
  expires_at: string | null;
  requires_verification: boolean;
}

export interface MeResponse {
  email: string;
  role: string;
  display_name?: string | null;
}

/** Returned after the password-change OTP verifies; authorizes the change call. */
export interface PasswordChangeVerification {
  change_token: string;
}

export interface SchoolYear {
  id: number;
  label: string;
  beginning_balance: number;
  is_active: boolean;
  created_at: string;
}

export interface Vegetable {
  id: number;
  name: string;
  planting_count: number;
  sales_count: number;
  created_at: string;
}

export interface Unit {
  id: number;
  name: string;
  abbreviation: string;
}

export interface VegetableSale {
  id: number;
  school_year_id: number;
  sale_date: string;
  vegetable_id: number;
  vegetable_name: string;
  quantity: number;
  unit_id: number;
  unit_name: string;
  unit_abbreviation: string;
  amount: number;
  purchaser: string;
  warnings?: string[] | null;
}

export interface VegetableSaleRequest {
  school_year_id: number;
  sale_date: string;
  vegetable_id: number;
  quantity: number;
  unit_id: number;
  amount: number;
  purchaser: string;
}

export interface OtherIncome {
  id: number;
  school_year_id: number;
  income_date: string;
  particulars: string;
  amount: number;
  warnings?: string[] | null;
}

export interface OtherIncomeRequest {
  school_year_id: number;
  income_date: string;
  particulars: string;
  amount: number;
}

export interface Expense {
  id: number;
  school_year_id: number;
  expense_date: string;
  particulars: string;
  amount: number;
  warnings?: string[] | null;
}

export interface ExpenseRequest {
  school_year_id: number;
  expense_date: string;
  particulars: string;
  amount: number;
}

export type PlantingStatus = "planted" | "growing" | "harvesting" | "finished" | "failed";

export type PlantingUnit = "pc" | "plot";

/** How many plants of a planting sit in one status. */
export interface PlantingAllocation {
  status: PlantingStatus;
  quantity: number;
}

export interface Planting {
  id: number;
  school_year_id: number;
  vegetable_id: number;
  vegetable_name: string;
  planted_on: string;
  location?: string | null;
  quantity?: number | null;
  unit?: PlantingUnit | null;
  expected_harvest_on?: string | null;
  status: PlantingStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  allocations: PlantingAllocation[];
}

export interface PlantingRequest {
  school_year_id: number;
  vegetable_id: number;
  planted_on: string;
  location?: string | null;
  quantity?: number | null;
  unit?: PlantingUnit | null;
  expected_harvest_on?: string | null;
  status?: string | null;
  notes?: string | null;
}

export interface Person {
  name: string;
  title: string;
}

/** A row of the Signatures tab: who signs the printed reports and how. */
export interface Signature {
  id: number;
  name: string;
  position: string;
  label: string;
}

export interface SignatureRequest {
  name: string;
  position: string;
  label: string;
}

/** One signature block as it will be printed under a report, in print order. */
export interface SignatureEntry {
  label: string;
  name: string;
  position: string;
}

export interface SummaryRow {
  date?: string | null;
  particulars: string;
  income?: number | null;
  expense?: number | null;
}

export interface SummaryReport {
  school_year: string;
  rows: SummaryRow[];
  total_income: number;
  total_expense: number;
  cash_balance: number;
  prepared_by: Person;
  approved_by: Person[];
  signatures: SignatureEntry[];
}

export interface MonthlyIncomeRow {
  month: string;
  label: string;
  total: number;
}

export interface MonthlyIncomeReport {
  school_year: string;
  months: MonthlyIncomeRow[];
  total: number;
  note: string;
}

export interface SalesByVegetableRow {
  vegetable_name: string;
  unit_name: string;
  unit_abbreviation: string;
  sales_count: number;
  total_quantity: number;
  total_amount: number;
}

export interface SalesByVegetableReport {
  school_year: string;
  items: SalesByVegetableRow[];
}

export interface PlantingCounts {
  planted: number;
  growing: number;
  harvesting: number;
  finished: number;
  failed: number;
}

export interface PlantingStatusItem {
  id: number;
  vegetable_name: string;
  location?: string | null;
  planted_on: string;
  expected_harvest_on?: string | null;
  status: PlantingStatus;
  days_since_planted: number;
}

export interface PlantingStatusReport {
  school_year: string;
  counts: PlantingCounts;
  items: PlantingStatusItem[];
}

export interface PlantingStatusHistory {
  id: number;
  status: PlantingStatus;
  quantity?: number | null;
  unit?: PlantingUnit | null;
  notes?: string | null;
  changed_at: string;
}

export interface PlantingSale {
  id: number;
  sale_date: string;
  quantity: number;
  unit_abbreviation: string;
  amount: number;
  purchaser: string;
}

export interface PlantingDetail {
  id: number;
  school_year_id: number;
  vegetable_id: number;
  vegetable_name: string;
  planted_on: string;
  location?: string | null;
  quantity?: number | null;
  unit?: PlantingUnit | null;
  expected_harvest_on?: string | null;
  status: PlantingStatus;
  notes?: string | null;
  created_at: string;
  updated_at: string;
  allocations: PlantingAllocation[];
  history: PlantingStatusHistory[];
  sales: PlantingSale[];
  total_sales_quantity: number;
  total_sales_amount: number;
}
