import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  FileSpreadsheet,
  FileText as WordFile,
  Printer,
} from "lucide-react";
import {
  downloadExcel,
  downloadWord,
  type ReportSignature,
} from "../lib/report-export";
import { useSchoolYear } from "../lib/school-year";
import {
  useMonthlyIncome,
  usePlantingStatus,
  useSales,
  useSalesByVegetable,
  useSummary,
} from "../hooks";
import {
  exportDate,
  longDate,
  peso,
  plainAmount,
  shortDate,
} from "../lib/format";
import { PrintHeader } from "../components/PrintHeader";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  STATUS_TONES,
} from "../components/Stake";
import type { SignatureEntry, VegetableSale } from "../types/api";

const TABS = [
  { id: "summary", label: "Summary" },
  { id: "ngp", label: "NGP income" },
  { id: "monthly", label: "Monthly income" },
  { id: "vegetable", label: "Sales by vegetable" },
  { id: "planting", label: "Planting status" },
] as const;

/**
 * One row of the NGP income ledger: either a sale or the month's total row.
 * Mirrors the hand-kept Word form, where each month ends with a
 * "Monthly Total" line before the next month's sales begin.
 */
type NgpLedgerRow =
  | { kind: "sale"; sale: VegetableSale }
  | { kind: "total"; total: number };

/** Sorts sales by date and inserts a monthly-total row at each month change. */
function buildNgpLedger(sales: VegetableSale[]): NgpLedgerRow[] {
  const sorted = [...sales].sort(
    (a, b) => a.sale_date.localeCompare(b.sale_date) || a.id - b.id,
  );
  const rows: NgpLedgerRow[] = [];
  let currentMonth: string | null = null;
  let total = 0;

  const flushMonth = () => {
    if (currentMonth !== null) {
      rows.push({ kind: "total", total });
      total = 0;
    }
  };

  for (const sale of sorted) {
    const month = sale.sale_date.slice(0, 7);
    if (month !== currentMonth) {
      flushMonth();
      currentMonth = month;
    }
    rows.push({ kind: "sale", sale });
    total += sale.amount;
  }
  flushMonth();

  return rows;
}

type TabId = (typeof TABS)[number]["id"];

export default function ReportsPage() {
  const { selected, selectedId } = useSchoolYear();
  const [tab, setTab] = useState<TabId>("summary");
  const [exportOpen, setExportOpen] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setExportOpen(false);
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (
        exportRef.current &&
        !exportRef.current.contains(event.target as Node)
      ) {
        setExportOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [exportOpen]);

  async function exportCurrent(format: "excel" | "word") {
    setExportOpen(false);
    if (!selectedId || !selected) return;

    /** Signature blocks for the exports, straight from the Signatures tab. */
    const exportSignatures = (report: {
      signatures?: SignatureEntry[];
    }): ReportSignature[] =>
      (report.signatures ?? []).map((sig) => ({
        label: sig.label.endsWith(":") ? sig.label : `${sig.label}:`,
        name: sig.name,
        title: sig.position,
      }));

    if (tab === "summary") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/summary`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = {
        title: "Summary",
        columns: ["Date", "Particulars", "Income", "Expenses"],
        rows: report.rows.map((row: { date?: string | null; particulars: string; income?: number; expense?: number }) => [row.date ? exportDate(row.date) : "", row.particulars, row.income ?? null, row.expense ?? null]),
      };
      table.rows.push(["", "TOTAL", report.total_income, report.total_expense], ["", "CASH IN BANK", report.cash_balance, null]);
      const signatures = exportSignatures(report);
      if (format === "excel") await downloadExcel("SUMMARY OF INCOME & EXPENSES IN GPP", selected.label, [table], signatures);
      else await downloadWord("SUMMARY OF INCOME & EXPENSES IN GPP", selected.label, [table], signatures);
    } else if (tab === "ngp") {
      const apiBase = import.meta.env.VITE_API_URL ?? "http://localhost:5081/api";
      const authHeaders = { Authorization: `Bearer ${localStorage.getItem("kita_token")}` };
      const [salesResponse, summaryResponse] = await Promise.all([
        fetch(`${apiBase}/vegetable-sales?school_year_id=${selectedId}`, { headers: authHeaders }),
        fetch(`${apiBase}/reports/${selectedId}/summary`, { headers: authHeaders }),
      ]);
      if (!salesResponse.ok) return;
      const sales: VegetableSale[] = await salesResponse.json();
      let signatures: ReportSignature[] = [];
      if (summaryResponse.ok) {
        const summary = await summaryResponse.json();
        signatures = exportSignatures(summary);
      }
      const table = {
        title: "NGP income",
        columns: ["Date", "Quantity", "Amount", "Vegetable", "Purchaser"],
        rows: buildNgpLedger(sales).map((row): (string | number | null)[] =>
          row.kind === "sale"
            ? [
                exportDate(row.sale.sale_date),
                `${row.sale.quantity} ${row.sale.unit_abbreviation}`,
                row.sale.amount,
                row.sale.vegetable_name,
                row.sale.purchaser,
              ]
            : ["Monthly Total", "", row.total, "", ""],
        ),
      };
      if (format === "excel") await downloadExcel("NGP INCOME", selected.label, [table]);
      else await downloadWord("NGP INCOME", selected.label, [table], signatures);
    } else if (tab === "monthly") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/monthly-income`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Monthly income", columns: ["Month", "Income", "Signature"], rows: report.months.map((month: { label: string; total: number }) => [month.label, month.total, ""]) };
      table.rows.push(["TOTAL", report.total, ""]);
      if (format === "excel") await downloadExcel("GPP INCOME", selected.label, [table]);
      else await downloadWord("GPP INCOME", selected.label, [table]);
    } else if (tab === "vegetable") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/sales-by-vegetable`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Sales by vegetable", columns: ["Vegetable", "Unit", "Sales", "Total quantity", "Total amount"], rows: report.items.map((item: { vegetable_name: string; unit_abbreviation: string; sales_count: number; total_quantity: number; total_amount: number }) => [item.vegetable_name, item.unit_abbreviation, item.sales_count, item.total_quantity, item.total_amount]) };
      if (format === "excel") await downloadExcel("SALES PER VEGETABLE", selected.label, [table]);
      else await downloadWord("SALES PER VEGETABLE", selected.label, [table]);
    } else {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/planting-status?include_closed=true`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Planting status", columns: ["Vegetable", "Location", "Planted on", "Expected harvest", "Status", "Day"], rows: report.items.map((item: { vegetable_name: string; location?: string; planted_on: string; expected_harvest_on?: string; status: string; days_since_planted: number }) => [item.vegetable_name, item.location ?? "", exportDate(item.planted_on), item.expected_harvest_on ? exportDate(item.expected_harvest_on) : "", STATUS_LABELS[item.status as keyof typeof STATUS_LABELS], item.days_since_planted]) };
      if (format === "excel") await downloadExcel("PLANTING STATUS", selected.label, [table]);
      else await downloadWord("PLANTING STATUS", selected.label, [table]);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        className="no-print"
        title="Reports"
        description="Formal school-garden forms for the selected year. Print them for signatures, or download Excel and Word copies."
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={() => window.print()}>
              <Printer size={18} aria-hidden="true" />
              Print
            </Button>
            <div ref={exportRef} className="relative">
              <Button
                onClick={() => setExportOpen((open) => !open)}
                aria-expanded={exportOpen}
                aria-haspopup="menu"
              >
                <FileSpreadsheet size={18} aria-hidden="true" />
                Download
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={`transition-transform ${exportOpen ? "rotate-180" : ""}`}
                />
              </Button>

              {exportOpen && (
                <>
                  <div
                    className="fixed inset-0 z-20"
                    onClick={() => setExportOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    aria-label="Download report"
                    className="absolute right-0 top-[calc(100%+0.5rem)] z-30 w-60 rounded-control border border-rule bg-surface p-1.5 shadow-[0_18px_44px_rgba(31,42,33,0.18)]"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => exportCurrent("excel")}
                      className="flex min-h-12 w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors hover:bg-pechay-tint focus-visible:bg-pechay-tint"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-pechay-tint text-pechay">
                        <FileSpreadsheet size={18} aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold leading-tight text-ink">
                          Excel workbook
                        </span>
                        <span className="mt-0.5 block text-xs leading-tight text-ink-soft">
                          .xlsx spreadsheet
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => exportCurrent("word")}
                      className="flex min-h-12 w-full items-center gap-3 rounded-sm px-3 py-2 text-left transition-colors hover:bg-pechay-tint focus-visible:bg-pechay-tint"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-pechay-tint text-pechay">
                        <WordFile size={18} aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold leading-tight text-ink">
                          Word document
                        </span>
                        <span className="mt-0.5 block text-xs leading-tight text-ink-soft">
                          .docx document
                        </span>
                      </span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        }
      />

      <div
        role="tablist"
        aria-label="Reports"
        className="no-print grid grid-cols-2 gap-1 rounded-control border border-rule bg-surface p-1 sm:inline-flex sm:w-fit sm:self-start"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setExportOpen(false);
            }}
            className={`min-h-10 rounded-sm px-3.5 text-sm font-medium transition-colors ${
              tab === item.id
                ? "bg-pechay text-white"
                : "text-ink-soft hover:bg-pechay-tint hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {selectedId === null ? (
        <ReportLoading />
      ) : tab === "summary" ? (
        <SummaryReport
          schoolYearId={selectedId}
          schoolYear={selected?.label ?? ""}
        />
      ) : tab === "ngp" ? (
        <NgpIncomeReport
          schoolYearId={selectedId}
          schoolYear={selected?.label ?? ""}
        />
      ) : tab === "monthly" ? (
        <MonthlyIncomeReport
          schoolYearId={selectedId}
          schoolYear={selected?.label ?? ""}
        />
      ) : tab === "vegetable" ? (
        <SalesByVegetableReport
          schoolYearId={selectedId}
          schoolYear={selected?.label ?? ""}
        />
      ) : (
        <PlantingStatusReport
          schoolYearId={selectedId}
          schoolYear={selected?.label ?? ""}
        />
      )}
    </div>
  );
}

interface ReportProps {
  schoolYearId: number;
  schoolYear: string;
}

function ReportLoading() {
  return <LoadingState label="Loading report…" rows={6} />;
}

function ReportError() {
  return (
    <ErrorAlert>
      Could not load the report. Check your internet connection and try again.
    </ErrorAlert>
  );
}

/** Phones and narrow windows scroll the formal table sideways; say so. */
function ScrollHint() {
  return (
    <p className="no-print mb-2 flex items-center gap-1.5 text-xs text-ink-soft xl:hidden">
      <ArrowLeftRight size={14} aria-hidden="true" className="shrink-0" />
      Scroll sideways to see every column.
    </p>
  );
}

/** The paper sheet that holds each formal report, on screen and on paper. */
function ReportSheet({ children }: { children: ReactNode }) {
  return (
    <section
      role="tabpanel"
      className="print-plain rounded-sheet border border-rule bg-surface px-4 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10"
    >
      <div className="mx-auto max-w-[860px]">{children}</div>
    </section>
  );
}

// --- Summary: the Excel layout ---

function SummaryReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSummary(schoolYearId);

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  return (
    <ReportSheet>
      <PrintHeader
        title="SUMMARY OF INCOME & EXPENSES IN GPP"
        schoolYear={schoolYear}
      />

      <ScrollHint />
      <div className="overflow-x-auto print:overflow-visible">
        <table className="ledger min-w-[560px]">
          <thead>
            <tr>
              <th scope="col" className="w-[15%]">
                Date
              </th>
              <th scope="col" className="w-[43%]">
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
            {report.rows.map((row, index) => (
              <tr key={index}>
                <td className="whitespace-nowrap text-ink-soft">
                  {row.date ? shortDate(row.date) : ""}
                </td>
                <td className="font-medium text-ink">{row.particulars}</td>
                <td className="num whitespace-nowrap text-pechay">
                  {row.income !== null && row.income !== undefined
                    ? plainAmount(row.income)
                    : ""}
                </td>
                <td className="num whitespace-nowrap text-sili">
                  {row.expense !== null && row.expense !== undefined
                    ? `−${plainAmount(row.expense)}`
                    : ""}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="totals">
              <td colSpan={2}>Total</td>
              <td className="num whitespace-nowrap text-pechay">
                {peso(report.total_income)}
              </td>
              <td className="num whitespace-nowrap text-sili">
                −{peso(report.total_expense)}
              </td>
            </tr>
            <tr>
              <td
                colSpan={2}
                className="border-t border-rule font-semibold text-ink"
              >
                CASH IN BANK
              </td>
              <td
                colSpan={2}
                className="num whitespace-nowrap border-t border-rule font-display text-title font-bold text-talong"
              >
                {peso(report.cash_balance)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <SignatureBlock signatures={report.signatures} />
    </ReportSheet>
  );
}

/**
 * The signature blocks exactly as they print: "Prepared by" on the left,
 * everything else (typically "Approved by") stacked on the right.
 */
function SignatureBlock({ signatures }: { signatures: SignatureEntry[] }) {
  if (signatures.length === 0) return null;

  const isPrepared = (sig: SignatureEntry) =>
    sig.label.toLowerCase().startsWith("prepared");
  const prepared = signatures.filter(isPrepared);
  const others = signatures.filter((sig) => !isPrepared(sig));

  const block = (sig: SignatureEntry) => (
    <div>
      <div className="mb-2 border-t border-ink" aria-hidden="true" />
      <p className="font-semibold text-ink">{sig.name}</p>
      <p className="text-sm text-ink-soft">{sig.position}</p>
      <p className="mt-2 text-xs font-medium text-ink-soft">{sig.label}</p>
    </div>
  );

  return (
    <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2">
      <div className="flex flex-col gap-8">
        {prepared.map((sig, index) => (
          <div key={`prepared-${index}`}>{block(sig)}</div>
        ))}
      </div>
      <div className="flex flex-col gap-8">
        {others.map((sig, index) => (
          <div key={`approved-${index}`}>{block(sig)}</div>
        ))}
      </div>
    </div>
  );
}

// --- NGP income: the hand-kept Word ledger, generated from recorded sales ---

function NgpIncomeReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: sales, isLoading, isError } = useSales(schoolYearId, null);
  const { data: summary } = useSummary(schoolYearId);

  const ledger = useMemo(
    () => buildNgpLedger(sales ?? []),
    [sales],
  );

  if (isLoading) return <ReportLoading />;
  if (isError || !sales) return <ReportError />;

  return (
    <ReportSheet>
      <PrintHeader title="NGP INCOME" schoolYear={schoolYear} />

      {sales.length === 0 ? (
        <EmptyState message="No sales recorded for this school year yet." />
      ) : (
        <>
          <ScrollHint />
          <div className="overflow-x-auto print:overflow-visible">
            <table className="ledger min-w-[620px]">
              <thead>
                <tr>
                  <th scope="col" className="w-[14%]">
                    Date
                  </th>
                  <th scope="col" className="w-[16%]">
                    Quantity
                  </th>
                  <th scope="col" className="w-[16%] text-right">
                    Amount
                  </th>
                  <th scope="col" className="w-[28%]">
                    Vegetable
                  </th>
                  <th scope="col" className="w-[26%]">
                    Purchaser
                  </th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((row, index) =>
                  row.kind === "sale" ? (
                    <tr key={`${row.sale.id}-${index}`}>
                      <td className="whitespace-nowrap text-ink-soft">
                        {shortDate(row.sale.sale_date)}
                      </td>
                      <td className="whitespace-nowrap">
                        {row.sale.quantity} {row.sale.unit_abbreviation}
                      </td>
                      <td className="num whitespace-nowrap">
                        {plainAmount(row.sale.amount)}
                      </td>
                      <td className="font-medium text-ink">
                        {row.sale.vegetable_name}
                      </td>
                      <td>{row.sale.purchaser}</td>
                    </tr>
                  ) : (
                    <tr key={`total-${index}`} className="font-semibold">
                      <td colSpan={2}>Monthly Total</td>
                      <td className="num whitespace-nowrap">
                        {peso(row.total)}
                      </td>
                      <td colSpan={2} />
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>

          {summary && <SignatureBlock signatures={summary.signatures} />}
        </>
      )}
    </ReportSheet>
  );
}

// --- Monthly income: the Word form ---

function MonthlyIncomeReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useMonthlyIncome(schoolYearId);

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  return (
    <ReportSheet>
      <PrintHeader title="GPP INCOME" schoolYear={schoolYear} />

      <ScrollHint />
      <div className="overflow-x-auto print:overflow-visible">
        <table className="ledger min-w-[520px]">
          <thead>
            <tr>
              <th scope="col" className="w-[40%]">
                Month
              </th>
              <th scope="col" className="w-[30%] text-right">
                Income
              </th>
              <th scope="col" className="w-[30%]">
                Signature
              </th>
            </tr>
          </thead>
          <tbody>
            {report.months.map((month) => (
              <tr key={month.month}>
                <td className="font-medium text-ink">{month.label}</td>
                <td className="num whitespace-nowrap text-pechay">
                  {plainAmount(month.total)}
                </td>
                <td />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="totals">
              <td>Total</td>
              <td className="num whitespace-nowrap text-pechay">
                {peso(report.total)}
              </td>
              <td />
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="mt-6 border-t border-rule pt-4 text-sm leading-relaxed text-ink-soft">
        {report.note}
      </p>
    </ReportSheet>
  );
}

// --- Sales by vegetable ---

function SalesByVegetableReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSalesByVegetable(schoolYearId);

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  if (report.items.length === 0) {
    return (
      <ReportSheet>
        <PrintHeader title="SALES PER VEGETABLE" schoolYear={schoolYear} />
        <EmptyState message="No sales recorded for this school year yet." />
      </ReportSheet>
    );
  }

  const totalAmount = report.items.reduce(
    (sum, item) => sum + item.total_amount,
    0,
  );

  return (
    <ReportSheet>
      <PrintHeader title="SALES PER VEGETABLE" schoolYear={schoolYear} />

      <ScrollHint />
      <div className="overflow-x-auto print:overflow-visible">
        <table className="ledger min-w-[620px]">
          <thead>
            <tr>
              <th scope="col" className="w-[24%]">
                Vegetable
              </th>
              <th scope="col" className="w-[12%]">
                Unit
              </th>
              <th scope="col" className="w-[14%] text-right">
                Sales
              </th>
              <th scope="col" className="w-[24%] text-right">
                Total quantity
              </th>
              <th scope="col" className="w-[26%] text-right">
                Total amount (₱)
              </th>
            </tr>
          </thead>
          <tbody>
            {report.items.map((item, index) => (
              <tr key={index}>
                <td className="font-medium text-ink">
                  {item.vegetable_name}
                </td>
                <td>{item.unit_abbreviation}</td>
                <td className="num">{item.sales_count}</td>
                <td className="num">
                  {plainAmount(item.total_quantity)}{" "}
                  {item.unit_abbreviation}
                </td>
                <td className="num font-medium text-pechay">
                  {plainAmount(item.total_amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="totals">
              <td colSpan={4}>Total</td>
              <td className="num whitespace-nowrap text-pechay">
                {peso(totalAmount)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

    </ReportSheet>
  );
}

// --- Planting status ---

function PlantingStatusReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = usePlantingStatus(
    schoolYearId,
    true,
  );

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  return (
    <ReportSheet>
      <PrintHeader title="PLANTING STATUS" schoolYear={schoolYear} />

      <ul
        aria-label="Planting status counts"
        className="mb-6 flex flex-wrap gap-2"
      >
        {STATUS_ORDER.map((status) => (
          <li key={status}>
            <Badge
              tone={STATUS_TONES[status]}
              className="gap-1.5 px-3 py-1.5"
            >
              {STATUS_LABELS[status]}
              <span className="font-bold tabular-nums">
                {report.counts[status]}
              </span>
            </Badge>
          </li>
        ))}
      </ul>

      {report.items.length === 0 ? (
        <EmptyState message="No plantings recorded for this school year yet." />
      ) : (
        <>
          <ScrollHint />
      <div className="overflow-x-auto print:overflow-visible">
            <table className="ledger min-w-[720px]">
              <thead>
                <tr>
                  <th scope="col" className="w-[22%]">
                    Vegetable
                  </th>
                  <th scope="col" className="w-[14%]">
                    Location
                  </th>
                  <th scope="col" className="w-[16%]">
                    Planted on
                  </th>
                  <th scope="col" className="w-[17%]">
                    Expected harvest
                  </th>
                  <th scope="col" className="w-[19%]">
                    Status
                  </th>
                  <th scope="col" className="w-[12%] text-right">
                    Day
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.items.map((item) => (
                  <tr key={item.id}>
                    <td className="font-medium text-ink">
                      {item.vegetable_name}
                    </td>
                    <td>{item.location ?? ""}</td>
                    <td className="whitespace-nowrap">
                      {longDate(item.planted_on)}
                    </td>
                    <td className="whitespace-nowrap">
                      {item.expected_harvest_on
                        ? longDate(item.expected_harvest_on)
                        : ""}
                    </td>
                    <td>
                      <Badge tone={STATUS_TONES[item.status]}>
                        {STATUS_LABELS[item.status]}
                      </Badge>
                    </td>
                    <td className="num">{item.days_since_planted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </ReportSheet>
  );
}
