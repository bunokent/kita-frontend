// SVG chart colours mirror the @theme tokens in app.css so charts keep the
// same garden palette as the rest of KITA.
export const CHART_COLORS = {
  pechay: "#1c5b3a",
  sili: "#b23a2f",
  talong: "#5b3a72",
  kalabasa: "#e3a82b",
  rule: "#d3ddcf",
  ink: "#1f2a21",
  inkSoft: "#5d6b5f",
  paper: "#f2f5ee",
  surface: "#ffffff",
} as const;

/** Rounds a range up to a readable 1 / 2 / 5 × 10ⁿ step. */
export function niceStep(maxValue: number, targetTicks = 4): number {
  if (maxValue <= 0) {
    return 1;
  }
  const rough = maxValue / targetTicks;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function compactDecimal(value: number): string {
  return String(Number(value.toFixed(2)));
}

/** Compact axis label: ₱0, ₱500, ₱5k, ₱1.5M, −₱2k. */
export function formatAxisPeso(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const abs = Math.abs(rounded);
  const sign = rounded < 0 ? "−" : "";
  if (abs === 0) {
    return "₱0";
  }
  if (abs >= 1_000_000) {
    return `${sign}₱${compactDecimal(abs / 1_000_000)}M`;
  }
  if (abs >= 1_000) {
    return `${sign}₱${compactDecimal(abs / 1_000)}k`;
  }
  return `${sign}₱${abs.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
}

export interface BarScale {
  top: number;
  ticks: number[];
}

/** Zero-based scale for grouped monthly bars. */
export function zeroBasedScale(maxValue: number, targetTicks = 4): BarScale {
  if (maxValue <= 0) {
    return { top: 1000, ticks: [0, 500, 1000] };
  }
  const step = niceStep(maxValue, targetTicks);
  const top = Math.ceil(maxValue / step) * step;
  const intervals = Math.round(top / step);
  const ticks = Array.from(
    { length: intervals + 1 },
    (_, index) => Math.round(index * step * 100) / 100,
  );
  return { top, ticks };
}

export interface LineScale {
  min: number;
  max: number;
  ticks: number[];
}

/** Padded, tidy scale for the running-balance line, which need not start at zero. */
export function paddedScale(values: number[], targetTicks = 4): LineScale {
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  let lo = lowest;
  let hi = highest;

  if (lo === hi) {
    if (lo === 0) {
      lo = 0;
      hi = 1000;
    } else {
      const pad = Math.max(Math.abs(lo) * 0.08, 10);
      lo -= pad;
      hi += pad;
    }
  } else {
    const pad = (hi - lo) * 0.08;
    lo -= pad;
    hi += pad;
  }

  const step = niceStep(hi - lo, targetTicks);
  const min = Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const intervals = Math.max(1, Math.round((max - min) / step));
  const ticks = Array.from(
    { length: intervals + 1 },
    (_, index) => Math.round((min + index * step) * 100) / 100,
  );
  return { min, max, ticks };
}
