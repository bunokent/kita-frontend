import * as XLSX from "@e965/xlsx";
import {
  SCHOOL_ADDRESS,
  SCHOOL_NAME,
  SCHOOL_PHONE,
} from "../components/PrintHeader";

export type ReportTable = {
  title: string;
  columns: string[];
  rows: (string | number | null)[][];
};

function fileName(reportTitle: string, schoolYear: string, extension: string) {
  const safeTitle = reportTitle.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const safeYear = schoolYear.replace(/[^0-9-]/g, "");
  return `KITA-${safeTitle}-${safeYear}.${extension}`;
}

function downloadBlob(content: BlobPart, type: string, name: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadExcel(
  reportTitle: string,
  schoolYear: string,
  tables: ReportTable[],
) {
  const workbook = XLSX.utils.book_new();
  const rows: (string | number)[][] = [];

  rows.push([SCHOOL_NAME]);
  rows.push([`Address: ${SCHOOL_ADDRESS}`]);
  rows.push([`Phone: ${SCHOOL_PHONE}`]);
  rows.push([reportTitle]);
  rows.push([`S.Y. ${schoolYear}`]);
  rows.push([]);

  tables.forEach((table, tableIndex) => {
    if (tables.length > 1) rows.push([table.title]);
    rows.push(table.columns);
    table.rows.forEach((row) => rows.push(row.map((value) => value ?? "") as (string | number)[]));
    if (tableIndex < tables.length - 1) rows.push([]);
  });

  const sheet = XLSX.utils.aoa_to_sheet(rows);

  sheet["!cols"] = Array.from(
    { length: Math.max(...tables.map((table) => table.columns.length), 1) },
    (_, columnIndex) => ({
      wch: Math.max(
        14,
        ...tables.flatMap((table) =>
          [table.columns[columnIndex], ...table.rows.map((row) => row[columnIndex])]
            .filter((value): value is string | number => value !== null && value !== undefined)
            .map((value) => String(value).length + 2),
        ),
      ),
    }),
  );

  sheet["!merges"] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: Math.max((tables[0]?.columns.length ?? 1) - 1, 0) } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: Math.max((tables[0]?.columns.length ?? 1) - 1, 0) } },
    { s: { r: 2, c: 0 }, e: { r: 2, c: Math.max((tables[0]?.columns.length ?? 1) - 1, 0) } },
    { s: { r: 3, c: 0 }, e: { r: 3, c: Math.max((tables[0]?.columns.length ?? 1) - 1, 0) } },
    { s: { r: 4, c: 0 }, e: { r: 4, c: Math.max((tables[0]?.columns.length ?? 1) - 1, 0) } },
  ];

  sheet["A1"].s = { font: { bold: true, sz: 16, color: { rgb: "1E5B3A" } }, alignment: { horizontal: "center" } };
  sheet["A4"].s = { font: { bold: true, sz: 14 }, alignment: { horizontal: "center" } };
  sheet["A5"].s = { alignment: { horizontal: "center" } };

  workbook.Props = {
    Title: reportTitle,
    Subject: `S.Y. ${schoolYear}`,
    Author: "KITA — Gulayan ng Paaralan",
    Company: SCHOOL_NAME,
  };

  XLSX.utils.book_append_sheet(workbook, sheet, "Report");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array", compression: true });
  downloadBlob(buffer, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", fileName(reportTitle, schoolYear, "xlsx"));
}

export function downloadWord(
  reportTitle: string,
  schoolYear: string,
  tables: ReportTable[],
) {
  const tableHtml = tables.map((table) => {
    const header = table.columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("");
    const rows = table.rows.map((row) => `<tr>${row.map((value) => `<td>${escapeHtml(value)}</td>`).join("")}</tr>`).join("");
    const sectionTitle = tables.length > 1 ? `<h2>${escapeHtml(table.title)}</h2>` : "";
    return `${sectionTitle}<table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table>`;
  }).join("");

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${escapeHtml(reportTitle)}</title>
<style>
@page { size: A4 portrait; margin: 18mm; }
body { font-family: Arial, sans-serif; color: #2b2118; }
.header { display: grid; grid-template-columns: 70px 1fr 70px; align-items: center; border-bottom: 2px solid #000; padding-bottom: 10px; text-align: center; }
.header h1 { margin: 0; font-size: 17px; } .header p { margin: 3px 0; font-size: 11px; }
.title { text-align: center; margin: 16px 0 12px; }
.title h2 { margin: 0; font-size: 15px; }
table { border-collapse: collapse; width: 100%; margin: 10px 0 18px; }
th { background: #1e5b3a; color: #fff; font-weight: bold; } th, td { border: 1px solid #c9d3c4; padding: 7px; font-size: 11px; }
td { vertical-align: top; } h2 { font-size: 13px; color: #1e5b3a; }
</style>
</head>
<body>
<div class="header"><div></div><div><h1>${escapeHtml(SCHOOL_NAME)}</h1><p>Address: ${escapeHtml(SCHOOL_ADDRESS)}</p><p>Phone: ${escapeHtml(SCHOOL_PHONE)}</p></div><div></div></div>
<div class="title"><h2>${escapeHtml(reportTitle)}</h2><p>S.Y. ${escapeHtml(schoolYear)}</p></div>
${tableHtml}
</body>
</html>`;

  downloadBlob(html, "application/msword;charset=utf-8", fileName(reportTitle, schoolYear, "doc"));
}

function escapeHtml(value: string | number | null) {
  if (value === null) return "";
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
