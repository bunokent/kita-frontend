import { useState } from "react";
import { FileSpreadsheet, FileText as WordFile, Printer } from "lucide-react";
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
import { Button } from "../components/ui/Button";
import { STATUS_LABELS } from "../components/Stake";
import { Pagination } from "../components/Pagination";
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
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-page font-bold">Reports</h1>
        <div className="no-print relative flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer size={18} aria-hidden="true" />
            Print
          </Button>
          <Button variant="outline" onClick={() => setExportOpen(!exportOpen)} aria-expanded={exportOpen}>
            <FileSpreadsheet size={18} aria-hidden="true" />
            Download
          </Button>
          {exportOpen && (
            <div className="absolute right-0 top-12 z-30 w-48 border border-rule bg-surface p-1 shadow-[0_12px_30px_rgba(43,33,24,0.12)]">
              <button type="button" onClick={() => exportCurrent("excel")} className="flex min-h-11 w-full items-center gap-2 px-3 text-left hover:bg-pechay-tint">
                <FileSpreadsheet size={17} aria-hidden="true" /> Excel workbook
              </button>
              <button type="button" onClick={() => exportCurrent("word")} className="flex min-h-11 w-full items-center gap-2 px-3 text-left hover:bg-pechay-tint">
                <WordFile size={17} aria-hidden="true" /> Word document
              </button>
            </div>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Reports" className="flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`min-h-11 rounded-md px-4 font-medium transition-colors ${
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
        <p className="text-ink-soft">Loading…</p>
      ) : tab === "summary" ? (
        <SummaryReport schoolYearId={selectedId} schoolYear={selected?.label ?? ""} />
      ) : tab === "monthly" ? (
        <MonthlyIncomeReport schoolYearId={selectedId} schoolYear={selected?.label ?? ""} />
      ) : tab === "vegetable" ? (
        <SalesByVegetableReport schoolYearId={selectedId} schoolYear={selected?.label ?? ""} />
      ) : (
        <PlantingStatusReport schoolYearId={selectedId} schoolYear={selected?.label ?? ""} />
      )}
    </div>
  );
}

interface ReportProps {
  schoolYearId: number;
  schoolYear: string;
}

function ReportError() {
  return (
    <p role="alert" className="text-sili">
      Could not load the report. Check your internet connection and try again.
    </p>
  );
}

// --- Summary: the Excel layout ---

function SummaryReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSummary(schoolYearId);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !report) return <ReportError />;

  return (
    <section role="tabpanel" className="border border-rule bg-surface p-4 md:p-8">
      <PrintHeader
        title="SUMMARY OF INCOME & EXPENSES IN GPP"
        schoolYear={schoolYear}
      />

      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Particulars</th>
            <th scope="col" className="text-right">Income</th>
            <th scope="col" className="text-right">Expenses</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.slice((page - 1) * pageSize, page * pageSize).map((row, index) => (
            <tr key={index}>
              <td className="whitespace-nowrap">
                {row.date ? shortDate(row.date) : ""}
              </td>
              <td>{row.particulars}</td>
              <td className="num text-pechay">
                {row.income !== null && row.income !== undefined
                  ? plainAmount(row.income)
                  : ""}
              </td>
              <td className="num text-sili">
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
            <td className="num text-pechay">{peso(report.total_income)}</td>
            <td className="num text-sili">−{peso(report.total_expense)}</td>
          </tr>
          <tr>
            <td colSpan={2} className="font-semibold">
              CASH IN BANK
            </td>
            <td colSpan={2} className="num font-display text-title font-bold text-talong">
              {peso(report.cash_balance)}
            </td>
          </tr>
        </tfoot>
      </table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={report.rows.length}
        onPageChange={setPage}
      />

      <SignatureBlock
        preparedBy={report.prepared_by}
        approvedBy={report.approved_by}
      />
    </section>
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
        <div className="mb-1 border-t border-ink" aria-hidden="true" />
        <p className="font-medium">{preparedBy.name}</p>
        <p className="text-step-0 text-ink-soft">{preparedBy.title}</p>
        <p className="mt-1 text-step-0 text-ink-soft">Prepared by</p>
      </div>
      <div className="flex flex-col gap-8">
        {approvedBy.map((person, index) => (
          <div key={index}>
            <div className="mb-1 border-t border-ink" aria-hidden="true" />
            <p className="font-medium">{person.name}</p>
            <p className="text-step-0 text-ink-soft">{person.title}</p>
            <p className="mt-1 text-step-0 text-ink-soft">Approved by</p>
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

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !report) return <ReportError />;

  return (
    <section role="tabpanel" className="border border-rule bg-surface p-4 md:p-8">
      <PrintHeader title="GPP INCOME" schoolYear={schoolYear} />

      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Month</th>
            <th scope="col" className="text-right">Income</th>
            <th scope="col">Signature</th>
          </tr>
        </thead>
        <tbody>
          {report.months.slice((page - 1) * pageSize, page * pageSize).map((month) => (
            <tr key={month.month}>
              <td>{month.label}</td>
              <td className="num text-pechay">{plainAmount(month.total)}</td>
              <td className="min-w-32" />
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="totals">
            <td>Total</td>
            <td className="num text-pechay">{peso(report.total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={report.months.length}
        onPageChange={setPage}
      />

      <p className="mt-6 text-step-0">{report.note}</p>
    </section>
  );
}

// --- Sales by vegetable ---

function SalesByVegetableReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = useSalesByVegetable(schoolYearId);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !report) return <ReportError />;

  if (report.items.length === 0) {
    return (
      <section role="tabpanel" className="border border-rule bg-surface p-4 md:p-8">
        <PrintHeader title="SALES PER VEGETABLE" schoolYear={schoolYear} />
        <p className="text-ink-soft">No sales yet for this school year.</p>
      </section>
    );
  }

  return (
    <section role="tabpanel" className="border border-rule bg-surface p-4 md:p-8">
      <PrintHeader title="SALES PER VEGETABLE" schoolYear={schoolYear} />

      <table className="ledger">
        <thead>
          <tr>
            <th scope="col">Vegetable</th>
            <th scope="col">Unit</th>
            <th scope="col" className="text-right">Sales</th>
            <th scope="col" className="text-right">Total quantity</th>
            <th scope="col" className="text-right">Total amount (₱)</th>
          </tr>
        </thead>
        <tbody>
          {report.items.slice((page - 1) * pageSize, page * pageSize).map((item, index) => (
            <tr key={index}>
              <td>{item.vegetable_name}</td>
              <td>{item.unit_abbreviation}</td>
              <td className="num">{item.sales_count}</td>
              <td className="num">
                {plainAmount(item.total_quantity)} {item.unit_abbreviation}
              </td>
              <td className="num text-pechay">{plainAmount(item.total_amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="totals">
            <td colSpan={4}>Total</td>
            <td className="num text-pechay">
              {peso(report.items.reduce((sum, item) => sum + item.total_amount, 0))}
            </td>
          </tr>
        </tfoot>
      </table>
      <Pagination
        page={page}
        pageSize={pageSize}
        total={report.items.length}
        onPageChange={setPage}
      />
    </section>
  );
}

// --- Planting status ---

function PlantingStatusReport({ schoolYearId, schoolYear }: ReportProps) {
  const { data: report, isLoading, isError } = usePlantingStatus(schoolYearId, true);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  if (isLoading) return <p className="text-ink-soft">Loading…</p>;
  if (isError || !report) return <ReportError />;

  return (
    <section role="tabpanel" className="border border-rule bg-surface p-4 md:p-8">
      <PrintHeader title="PLANTING STATUS" schoolYear={schoolYear} />

      <ul className="mb-6 flex flex-wrap gap-x-6 gap-y-1">
        {(
          [
            ["planted", report.counts.planted],
            ["growing", report.counts.growing],
            ["harvesting", report.counts.harvesting],
            ["finished", report.counts.finished],
            ["failed", report.counts.failed],
          ] as const
        ).map(([status, count]) => (
          <li key={status}>
            {STATUS_LABELS[status]}: <span className="num font-medium">{count}</span>
          </li>
        ))}
      </ul>

      {report.items.length === 0 ? (
        <p className="text-ink-soft">No plantings yet for this school year.</p>
      ) : (
        <table className="ledger">
          <thead>
            <tr>
              <th scope="col">Vegetable</th>
              <th scope="col">Location</th>
              <th scope="col">Planted on</th>
              <th scope="col">Expected harvest</th>
              <th scope="col">Status</th>
              <th scope="col" className="text-right">Day</th>
            </tr>
          </thead>
          <tbody>
            {report.items.slice((page - 1) * pageSize, page * pageSize).map((item) => (
              <tr key={item.id}>
                <td>{item.vegetable_name}</td>
                <td>{item.location ?? ""}</td>
                <td className="whitespace-nowrap">{longDate(item.planted_on)}</td>
                <td className="whitespace-nowrap">
                  {item.expected_harvest_on ? longDate(item.expected_harvest_on) : ""}
                </td>
                <td>{STATUS_LABELS[item.status]}</td>
                <td className="num">{item.days_since_planted}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {report.items.length > 0 && (
        <Pagination
          page={page}
          pageSize={pageSize}
          total={report.items.length}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
