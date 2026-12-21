import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  FileSpreadsheet,
  FileText as WordFile,
  Printer,
} from "lucide-react";
import { downloadExcel, downloadWord } from "../lib/report-export";
import { useSchoolYear } from "../lib/school-year";
import {
  useMonthlyIncome,
  usePlantingStatus,
  useSalesByVegetable,
  useSummary,
} from "../hooks";
import { longDate, peso, plainAmount, shortDate } from "../lib/format";
import { PrintHeader } from "../components/PrintHeader";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import { Pagination } from "../components/Pagination";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  STATUS_TONES,
} from "../components/Stake";
import type { Person } from "../types/api";

const TABS = [
  { id: "summary", label: "Summary" },
  { id: "monthly", label: "Monthly income" },
  { id: "vegetable", label: "Sales by vegetable" },
  { id: "planting", label: "Planting status" },
] as const;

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

    if (tab === "summary") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/summary`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = {
        title: "Summary",
        columns: ["Date", "Particulars", "Income", "Expenses"],
        rows: report.rows.map((row: { date?: string; particulars: string; income?: number; expense?: number }) => [row.date ?? "", row.particulars, row.income ?? null, row.expense ?? null]),
      };
      table.rows.push(["", "TOTAL", report.total_income, report.total_expense], ["", "CASH IN BANK", report.cash_balance, null]);
      if (format === "excel") await downloadExcel("SUMMARY OF INCOME & EXPENSES IN GPP", selected.label, [table]);
      else downloadWord("SUMMARY OF INCOME & EXPENSES IN GPP", selected.label, [table]);
    } else if (tab === "monthly") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/monthly-income`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Monthly income", columns: ["Month", "Income", "Signature"], rows: report.months.map((month: { label: string; total: number }) => [month.label, month.total, ""]) };
      table.rows.push(["TOTAL", report.total, ""]);
      if (format === "excel") await downloadExcel("GPP INCOME", selected.label, [table]);
      else downloadWord("GPP INCOME", selected.label, [table]);
    } else if (tab === "vegetable") {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/sales-by-vegetable`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Sales by vegetable", columns: ["Vegetable", "Unit", "Sales", "Total quantity", "Total amount"], rows: report.items.map((item: { vegetable_name: string; unit_abbreviation: string; sales_count: number; total_quantity: number; total_amount: number }) => [item.vegetable_name, item.unit_abbreviation, item.sales_count, item.total_quantity, item.total_amount]) };
      if (format === "excel") await downloadExcel("SALES PER VEGETABLE", selected.label, [table]);
      else downloadWord("SALES PER VEGETABLE", selected.label, [table]);
    } else {
      const response = await fetch(`${import.meta.env.VITE_API_URL ?? "http://localhost:5081/api"}/reports/${selectedId}/planting-status?include_closed=true`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("kita_token")}` },
      });
      if (!response.ok) return;
      const report = await response.json();
      const table = { title: "Planting status", columns: ["Vegetable", "Location", "Planted on", "Expected harvest", "Status", "Day"], rows: report.items.map((item: { vegetable_name: string; location?: string; planted_on: string; expected_harvest_on?: string; status: string; days_since_planted: number }) => [item.vegetable_name, item.location ?? "", item.planted_on, item.expected_harvest_on ?? "", STATUS_LABELS[item.status as keyof typeof STATUS_LABELS], item.days_since_planted]) };
      if (format === "excel") await downloadExcel("PLANTING STATUS", selected.label, [table]);
      else downloadWord("PLANTING STATUS", selected.label, [table]);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        className="no-print"
        title="Reports"
        description="Formal school-garden forms for the selected year — print them for signatures or download Excel and Word copies."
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
                          .doc document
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

function rowClass(index: number, start: number, pageSize: number) {
  return index >= start && index < start + pageSize ? undefined : "off-page";
}

// --- Summary: the Excel layout ---

function SummaryReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSummary(schoolYearId);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  const pageCount = Math.max(1, Math.ceil(report.rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;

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
              <tr
                key={index}
                className={rowClass(index, start, pageSize)}
              >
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

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={report.rows.length}
        onPageChange={setPage}
      />

      <SignatureBlock
        preparedBy={report.prepared_by}
        approvedBy={report.approved_by}
      />
    </ReportSheet>
  );
}

function SignatureBlock({
  preparedBy,
  approvedBy,
}: {
  preparedBy: Person;
  approvedBy: Person[];
}) {
  return (
    <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2">
      <div>
        <div className="mb-2 border-t border-ink" aria-hidden="true" />
        <p className="font-semibold text-ink">{preparedBy.name}</p>
        <p className="text-sm text-ink-soft">{preparedBy.title}</p>
        <p className="mt-2 text-xs font-medium text-ink-soft">Prepared by</p>
      </div>
      <div className="flex flex-col gap-8">
        {approvedBy.map((person, index) => (
          <div key={index}>
            <div className="mb-2 border-t border-ink" aria-hidden="true" />
            <p className="font-semibold text-ink">{person.name}</p>
            <p className="text-sm text-ink-soft">{person.title}</p>
            <p className="mt-2 text-xs font-medium text-ink-soft">
              Approved by
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Monthly income: the Word form ---

function MonthlyIncomeReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useMonthlyIncome(schoolYearId);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  const pageCount = Math.max(1, Math.ceil(report.months.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;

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
            {report.months.map((month, index) => (
              <tr
                key={month.month}
                className={rowClass(index, start, pageSize)}
              >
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

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={report.months.length}
        onPageChange={setPage}
      />

      <p className="mt-6 border-t border-rule pt-4 text-sm leading-relaxed text-ink-soft">
        {report.note}
      </p>
    </ReportSheet>
  );
}

// --- Sales by vegetable ---

function SalesByVegetableReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSalesByVegetable(schoolYearId);
  const [page, setPage] = useState(1);
  const pageSize = 10;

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

  const pageCount = Math.max(1, Math.ceil(report.items.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;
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
              <tr
                key={index}
                className={rowClass(index, start, pageSize)}
              >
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

      <Pagination
        page={safePage}
        pageSize={pageSize}
        total={report.items.length}
        onPageChange={setPage}
      />
    </ReportSheet>
  );
}

// --- Planting status ---

function PlantingStatusReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = usePlantingStatus(
    schoolYearId,
    true,
  );
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <ReportLoading />;
  if (isError || !report) return <ReportError />;

  const pageCount = Math.max(1, Math.ceil(report.items.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const start = (safePage - 1) * pageSize;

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
                {report.items.map((item, index) => (
                  <tr
                    key={item.id}
                    className={rowClass(index, start, pageSize)}
                  >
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

          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={report.items.length}
            onPageChange={setPage}
          />
        </>
      )}
    </ReportSheet>
  );
}
