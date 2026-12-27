import * as XLSX from "@e965/xlsx";
import {
  AlignmentType,
  BorderStyle,
  Document,
  ImageRun,
  PageOrientation,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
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
  signatures?: ReportSignature[],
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

  // Signature blocks under the tables: label, bold name, title — the same
  // stacked layout the hand-kept forms use.
  const signatureNameRows: number[] = [];
  signatures?.forEach((sig, index) => {
    if (index > 0) rows.push([]);
    rows.push([sig.label]);
    rows.push([sig.name]);
    signatureNameRows.push(rows.length - 1);
    rows.push([sig.title]);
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
  for (const rowIndex of signatureNameRows) {
    const cell = sheet[`A${rowIndex + 1}`];
    if (cell) cell.s = { font: { bold: true } };
  }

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

// --- Word (.docx) export ---
//
// A real Office Open XML document: the school letterhead (PCPGMHS logo left,
// school details center, DepEd logo right), the report title, and clean
// black-and-white tables with a full border grid. No colors anywhere: formal
// school documents stay monochrome. Columns whose values are all numbers are
// right-aligned, and TOTAL-style rows are bolded.

/** Thin single border used on every table edge and divider (size = 1/8 pt). */
const TABLE_BORDER = { style: BorderStyle.SINGLE, size: 4, color: "000000" };

/** Invisible border for the letterhead layout table. */
const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: "auto" };

/** Letterhead logo size in pixels at 96 dpi (≈ 2.1 cm) — a prominent mark. */
const LOGO_SIZE = 80;

/** The letterhead logos, loaded best-effort at export time. */
type LetterheadLogos = {
  /** PCPGMHS logo (JPEG bytes), or null when it could not be loaded. */
  seal: ArrayBuffer | null;
  /** DepEd logo as SVG bytes, or null. */
  depedSvg: Uint8Array | null;
  /** Rasterized PNG fallback for the DepEd logo (Word needs one), or null. */
  depedPng: ArrayBuffer | null;
};

/**
 * Rasterizes an SVG string to PNG bytes. Word requires a raster fallback for
 * SVG pictures, and older viewers only show the fallback.
 */
async function rasterizeSvgToPng(svgText: string, size: number): Promise<ArrayBuffer> {
  const blobUrl = URL.createObjectURL(
    new Blob([svgText], { type: "image/svg+xml" }),
  );
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("SVG rasterization failed"));
      img.src = blobUrl;
    });
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(image, 0, 0, size, size);
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result ? resolve(result) : reject(new Error("PNG export failed")),
        "image/png",
      );
    });
    return await blob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

/**
 * Loads the letterhead logos for the Word export. Both are decorative: any
 * failure (offline, missing file) simply omits that logo — the export never
 * fails because of the letterhead.
 */
async function loadLetterheadLogos(): Promise<LetterheadLogos> {
  const logos: LetterheadLogos = { seal: null, depedSvg: null, depedPng: null };
  try {
    const [sealResponse, svgResponse] = await Promise.all([
      fetch("/pcpgmhs.jpg"),
      fetch("/deped.svg"),
    ]);
    if (sealResponse.ok) {
      logos.seal = await sealResponse.arrayBuffer();
    }
    if (svgResponse.ok) {
      const svgText = await svgResponse.text();
      // The logo may ship without intrinsic dimensions; give the rasterizer a
      // fixed size so the fallback renders crisply at any density.
      const sized = svgText.includes("width=")
        ? svgText
        : svgText.replace("<svg", '<svg width="256" height="256"');
      logos.depedSvg = new TextEncoder().encode(sized);
      logos.depedPng = await rasterizeSvgToPng(sized, 256);
    }
  } catch {
    // Keep whatever loaded; the document builds without the missing marks.
  }
  return logos;
}

/** Builds the three-brand letterhead as a borderless table row. */
function buildLetterhead(logos: LetterheadLogos): Table {
  const sideCell = (children: Paragraph[]) =>
    new TableCell({
      width: { size: 16, type: WidthType.PERCENTAGE },
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 40, bottom: 40, left: 60, right: 60 },
      children,
    });

  const sealImage = logos.seal
    ? new ImageRun({
        type: "jpg",
        data: logos.seal,
        transformation: { width: LOGO_SIZE, height: LOGO_SIZE },
        altText: {
          name: "School seal",
          description: "President Carlos P. Garcia Memorial High School seal",
        },
      })
    : null;

  const depedImage =
    logos.depedSvg && logos.depedPng
      ? new ImageRun({
          type: "svg",
          data: logos.depedSvg,
          fallback: { type: "png", data: logos.depedPng },
          transformation: { width: LOGO_SIZE, height: LOGO_SIZE },
          altText: {
            name: "DepEd logo",
            description: "Department of Education logo",
          },
        })
      : null;

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: NO_BORDER,
      bottom: NO_BORDER,
      left: NO_BORDER,
      right: NO_BORDER,
      insideHorizontal: NO_BORDER,
      insideVertical: NO_BORDER,
    },
    rows: [
      new TableRow({
        children: [
          sideCell([
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: sealImage ? [sealImage] : [],
            }),
          ]),
          new TableCell({
            width: { size: 68, type: WidthType.PERCENTAGE },
            verticalAlign: VerticalAlign.CENTER,
            margins: { top: 40, bottom: 40, left: 60, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { after: 20 },
                children: [
                  new TextRun({ text: SCHOOL_NAME, bold: true, size: 32 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `Address: ${SCHOOL_ADDRESS}`,
                    size: 18,
                  }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: `Phone: ${SCHOOL_PHONE}`, size: 18 }),
                ],
              }),
            ],
          }),
          sideCell([
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: depedImage ? [depedImage] : [],
            }),
          ]),
        ],
      }),
    ],
  });
}

/** Rows whose label matches are emphasized as accountant totals. */
const TOTAL_ROW_LABEL = /^(TOTAL|CASH IN BANK|GRAND TOTAL|MONTHLY TOTAL)$/i;

/**
 * A labeled signature block printed under a report's tables, e.g.
 * "Prepared by:" / "Approved by:". Mirrors the hand-kept forms.
 */
export type ReportSignature = { label: string; name: string; title: string };

/** Cell padding in twips (1/1440 in). */
const CELL_MARGINS = { top: 80, bottom: 80, left: 115, right: 115 };

function formatCellValue(value: string | number | null): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") {
    return value.toLocaleString("en-US", {
      minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
      maximumFractionDigits: 2,
    });
  }
  return String(value);
}

function isTotalRow(row: (string | number | null)[]): boolean {
  return row.some(
    (value) => typeof value === "string" && TOTAL_ROW_LABEL.test(value.trim()),
  );
}

/** True when every non-empty value in the column is a number (at least one). */
function isNumericColumn(
  rows: (string | number | null)[][],
  columnIndex: number,
): boolean {
  let sawNumber = false;
  for (const row of rows) {
    const value = row[columnIndex];
    if (value === null || value === undefined || value === "") continue;
    if (typeof value !== "number") return false;
    sawNumber = true;
  }
  return sawNumber;
}

function buildWordTable(table: ReportTable): Table {
  const numericColumns = table.columns.map((_, index) =>
    isNumericColumn(table.rows, index),
  );

  const headerRow = new TableRow({
    // Repeat the header on every printed page.
    tableHeader: true,
    children: table.columns.map(
      (column) =>
        new TableCell({
          margins: CELL_MARGINS,
          children: [
            new Paragraph({
              children: [new TextRun({ text: column, bold: true, size: 20 })],
            }),
          ],
        }),
    ),
  });

  const bodyRows = table.rows.map((row) => {
    const bold = isTotalRow(row);
    return new TableRow({
      children: row.map((value, index) =>
        new TableCell({
          margins: CELL_MARGINS,
          children: [
            new Paragraph({
              alignment:
                numericColumns[index] === true
                  ? AlignmentType.RIGHT
                  : AlignmentType.LEFT,
              children: [
                new TextRun({ text: formatCellValue(value), bold, size: 20 }),
              ],
            }),
          ],
        }),
      ),
    });
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: TABLE_BORDER,
      bottom: TABLE_BORDER,
      left: TABLE_BORDER,
      right: TABLE_BORDER,
      insideHorizontal: TABLE_BORDER,
      insideVertical: TABLE_BORDER,
    },
    rows: [headerRow, ...bodyRows],
  });
}

function buildWordDocument(
  reportTitle: string,
  schoolYear: string,
  tables: ReportTable[],
  logos: LetterheadLogos,
  signatures?: ReportSignature[],
): Document {
  const children: (Paragraph | Table)[] = [];

  // Letterhead: school seal left, school details center, KITA mark right.
  children.push(buildLetterhead(logos));
  // Rule under the letterhead.
  children.push(
    new Paragraph({
      spacing: { after: 200 },
      border: {
        bottom: {
          color: "000000",
          space: 1,
          style: BorderStyle.SINGLE,
          size: 8,
        },
      },
      children: [],
    }),
  );

  // Report title block.
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [new TextRun({ text: reportTitle, bold: true, size: 26 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: `S.Y. ${schoolYear}`, size: 22 })],
    }),
  );

  // Tables.
  tables.forEach((table, index) => {
    if (tables.length > 1) {
      children.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: table.title, bold: true, size: 22 })],
        }),
      );
    }
    children.push(buildWordTable(table));
    if (index < tables.length - 1) {
      children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    }
  });

  // Signature blocks (e.g. "Prepared by:" / "Approved by:"), when called for.
  signatures?.forEach((sig, index) => {
    children.push(
      new Paragraph({
        spacing: { before: index === 0 ? 480 : 320, after: 40 },
        children: [new TextRun({ text: sig.label, size: 20 })],
      }),
      new Paragraph({
        spacing: { after: 20 },
        children: [new TextRun({ text: sig.name, bold: true, size: 22 })],
      }),
      new Paragraph({
        children: [new TextRun({ text: sig.title, size: 20 })],
      }),
    );
  });

  return new Document({
    creator: "KITA — Gulayan ng Paaralan",
    title: reportTitle,
    subject: `S.Y. ${schoolYear}`,
    styles: {
      default: {
        document: {
          run: { font: "Calibri", size: 22 },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            // A4 portrait with 18 mm margins, matching the printed forms.
            size: {
              width: 11906,
              height: 16838,
              orientation: PageOrientation.PORTRAIT,
            },
            margin: { top: 1020, right: 1020, bottom: 1020, left: 1020 },
          },
        },
        children,
      },
    ],
  });
}

export async function downloadWord(
  reportTitle: string,
  schoolYear: string,
  tables: ReportTable[],
  signatures?: ReportSignature[],
) {
  const logos = await loadLetterheadLogos();
  const document = buildWordDocument(
    reportTitle,
    schoolYear,
    tables,
    logos,
    signatures,
  );
  const blob = await Packer.toBlob(document);
  downloadBlob(
    blob,
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    fileName(reportTitle, schoolYear, "docx"),
  );
}