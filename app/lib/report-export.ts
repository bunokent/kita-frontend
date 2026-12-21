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

function downloadBlob(content: string, type: string, name: string) {
  const blob = new Blob(["\uFEFF", content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function excelXmlText(value: string | number | null) {
  if (value === null) return "";
  if (typeof value === "number") {
    return `<Cell><Data ss:Type="Number">${value}</Data></Cell>`;
  }
  return `<Cell><Data ss:Type="String">${escapeXml(String(value))}</Data></Cell>`;
}

export async function downloadExcel(
  reportTitle: string,
  schoolYear: string,
  tables: ReportTable[],
) {
  const tableXml = tables.map((table) => {
    const header = table.columns
      .map((column) => `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(column)}</Data></Cell>`)
      .join("");
    const rows = table.rows
      .map((row) => `<Row>${row.map(excelXmlText).join("")}</Row>`)
      .join("");
    return `${tables.length > 1 ? `<Row><Cell ss:MergeAcross="${Math.max(table.columns.length - 1, 0)}" ss:StyleID="Section"><Data ss:Type="String">${escapeXml(table.title)}</Data></Cell></Row>` : ""}
<Row>${header}</Row>${rows}`;
  }).join("<Row></Row>");

  const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Bottom"/><Borders/><Font ss:FontName="Calibri" ss:Size="11"/><Interior/><NumberFormat/><Protection/></Style>
  <Style ss:ID="Header"><Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E5B3A" ss:Pattern="Solid"/><Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1"/></Borders></Style>
  <Style ss:ID="Section"><Font ss:FontName="Calibri" ss:Size="12" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#1E5B3A" ss:Pattern="Solid"/><Alignment ss:Horizontal="Left"/></Style>
 </Styles>
 <Worksheet ss:Name="Report">
  <Table>
   ${tableColumnsXml(tables[0]?.columns.length ?? 1)}
   <Row><Cell ss:MergeAcross="${Math.max((tables[0]?.columns.length ?? 1) - 1, 0)}" ss:StyleID="Title"><Data ss:Type="String">${escapeXml(SCHOOL_NAME)}</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="${Math.max((tables[0]?.columns.length ?? 1) - 1, 0)}"><Data ss:Type="String">Address: ${escapeXml(SCHOOL_ADDRESS)} • Phone: ${escapeXml(SCHOOL_PHONE)}</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="${Math.max((tables[0]?.columns.length ?? 1) - 1, 0)}" ss:StyleID="Section"><Data ss:Type="String">${escapeXml(reportTitle)}</Data></Cell></Row>
   <Row><Cell ss:MergeAcross="${Math.max((tables[0]?.columns.length ?? 1) - 1, 0)}"><Data ss:Type="String">S.Y. ${escapeXml(schoolYear)}</Data></Cell></Row>
   ${tableXml}
  </Table>
  <WorksheetOptions xmlns="urn:schemas-microsoft-com:office:excel"><PageSetup><Layout x:Orientation="Portrait"/><PageMargins x:Bottom="0.5" x:Left="0.5" x:Right="0.5" x:Top="0.5"/></PageSetup><FitToPage/><Print><FitWidth>1</FitWidth><FitHeight>0</FitHeight></Print></WorksheetOptions>
 </Worksheet>
</Workbook>`;

  downloadBlob(xml, "application/vnd.ms-excel;charset=utf-8", fileName(reportTitle, schoolYear, "xls"));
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

function tableColumnsXml(count: number) {
  return `<Column ss:Width="110"/>`.repeat(Math.max(count, 1));
}

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function escapeHtml(value: string | number | null) {
  if (value === null) return "";
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
