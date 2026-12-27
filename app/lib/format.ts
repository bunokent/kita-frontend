import { format, parseISO } from "date-fns";

// Dates travel as YYYY-MM-DD strings and are never passed through toISOString(),
// which would shift the day for the user in Asia/Manila (UTC+8).

const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

export function peso(amount: number): string {
  return pesoFormatter.format(amount);
}

/** Plain two-decimal number for table cells: the peso sign lives only in
 *  the header or the total row, to reduce noise. */
export function plainAmount(amount: number): string {
  return new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** '2026-06-18' -> 'Jun 18', parsed as a local date (no time-zone shift). */
export function shortDate(dateStr: string): string {
  return format(parseISO(dateStr), "MMM d");
}

/** '2026-06-18' -> '18 Jun 2026' for forms and confirmations. */
export function longDate(dateStr: string): string {
  return format(parseISO(dateStr), "d MMM yyyy");
}

/**
 * '2026-06-18' -> '06/18/2026' (MM/DD/YYYY) for the Word and Excel exports.
 * Pure string surgery on the backend's YYYY-MM-DD, so no time zone can shift
 * the day. Anything already in another shape passes through untouched.
 */
export function exportDate(dateStr: string): string {
  const parts = dateStr.split("-");
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  return `${month}/${day}/${year}`;
}

/** '2026-07' -> 'July 2026' for the month filter. */
export function monthLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMMM yyyy");
}

/** '2026-07' -> 'Jul' for compact chart axes. */
export function shortMonthLabel(month: string): string {
  return format(parseISO(`${month}-01`), "MMM");
}

/** '+₱1,200.00', '−₱300.00', or '₱0.00' for signed changes. */
export function signedPeso(amount: number): string {
  if (amount > 0) {
    return `+${peso(amount)}`;
  }
  if (amount < 0) {
    return `−${peso(Math.abs(amount))}`;
  }
  return peso(0);
}

/** Today as YYYY-MM-DD in the user's own time zone (never toISOString). */
export function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/** This month of the selected school year, or the current month, as YYYY-MM. */
export function currentMonthISO(): string {
  return todayISO().slice(0, 7);
}

/** Whole days since a YYYY-MM-DD date, counted in the user's time zone. */
export function daysSince(dateStr: string): number {
  const then = parseISO(dateStr);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((startOfToday.getTime() - then.getTime()) / 86_400_000));
}
