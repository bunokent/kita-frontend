/**
 * The twelve months of a school year, June to May, as YYYY-MM keys.
 * Returns an empty list when the label does not start with a year.
 */
export function schoolYearMonths(label: string | undefined): string[] {
  if (!label) {
    return [];
  }
  const startYear = Number(label.split("-")[0]);
  if (!Number.isInteger(startYear)) {
    return [];
  }
  const months: string[] = [];
  for (let i = 0; i < 12; i++) {
    const raw = 6 + i;
    const month = raw > 12 ? raw - 12 : raw;
    const year = raw > 12 ? startYear + 1 : startYear;
    months.push(`${year}-${String(month).padStart(2, "0")}`);
  }
  return months;
}
