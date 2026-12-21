import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MonthPoint } from "../../lib/dashboard-data";
import { latestActiveMonthIndex } from "../../lib/dashboard-data";
import { currentMonthISO, peso, signedPeso } from "../../lib/format";
import { CHART_COLORS, formatAxisPeso, paddedScale } from "./chart-utils";

interface BalanceTrendPanelProps {
  points: MonthPoint[];
  beginningBalance: number;
}

const GRADIENT_ID = "balance-area-gradient";

function defaultMonthIndex(points: MonthPoint[]): number {
  const latest = latestActiveMonthIndex(points);
  if (latest >= 0) {
    return latest;
  }
  const current = currentMonthISO();
  const index = points.findIndex((point) => point.month === current);
  return index >= 0 ? index : Math.max(0, points.length - 1);
}

function netTextClass(net: number): string {
  return net < 0 ? "text-sili" : net > 0 ? "text-pechay" : "text-ink";
}

/**
 * The running cash balance after each month, starting from the beginning
 * balance. The SVG is drawn at the measured pixel width so labels stay crisp,
 * with a column of real buttons over the plot for pointer and keyboard use.
 */
export function BalanceTrendPanel({
  points,
  beginningBalance,
}: BalanceTrendPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const defaultIndex = defaultMonthIndex(points);
  const [selected, setSelected] = useState(defaultIndex);
  const [hovered, setHovered] = useState<number | null>(null);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }
    const measure = () => setWidth(Math.round(element.getBoundingClientRect().width));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setSelected(defaultIndex);
    setHovered(null);
  }, [defaultIndex]);

  if (points.length === 0) {
    return (
      <section
        aria-labelledby="balance-trend-heading"
        className="flex h-full flex-col rounded-sheet border border-rule bg-surface p-4 sm:p-6"
      >
        <h2
          id="balance-trend-heading"
          className="font-display text-title font-semibold text-ink"
        >
          Cash balance through the year
        </h2>
        <p className="mt-4 rounded-control bg-paper px-4 py-5 text-sm leading-relaxed text-ink-soft">
          No monthly balance data is available for this school year yet.
        </p>
      </section>
    );
  }

  const activeIndex = Math.min(
    points.length - 1,
    Math.max(0, hovered ?? selected),
  );
  const active = points[activeIndex];
  const scale = paddedScale([
    beginningBalance,
    ...points.map((point) => point.balance),
  ]);

  const compact = width > 0 && width < 480;
  const height = compact ? 214 : 250;
  const margin = compact
    ? { top: 14, right: 8, bottom: 28, left: 46 }
    : { top: 16, right: 14, bottom: 30, left: 58 };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = Math.max(1, height - margin.top - margin.bottom);
  const plotBottom = margin.top + plotHeight;
  const columnWidth = plotWidth / points.length;
  const xFor = (index: number) => margin.left + (index + 0.5) * columnWidth;
  const yFor = (value: number) =>
    margin.top +
    (1 - (value - scale.min) / (scale.max - scale.min)) * plotHeight;
  const linePath = points
    .map(
      (point, index) =>
        `${index === 0 ? "M" : "L"}${xFor(index).toFixed(2)},${yFor(point.balance).toFixed(2)}`,
    )
    .join(" ");
  const areaPath = `${linePath} L${xFor(points.length - 1).toFixed(2)},${plotBottom.toFixed(2)} L${xFor(0).toFixed(2)},${plotBottom.toFixed(2)} Z`;
  const lastPoint = points[points.length - 1];

  return (
    <section
      aria-labelledby="balance-trend-heading"
      className="flex h-full flex-col rounded-sheet border border-rule bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="balance-trend-heading"
            className="font-display text-title font-semibold text-ink"
          >
            Cash balance through the year
          </h2>
          <p className="mt-1 max-w-lg text-sm leading-relaxed text-ink-soft">
            Running balance after each month's income and expenses, from{" "}
            {peso(beginningBalance)}. Select a month to inspect it.
          </p>
        </div>
        <ul
          aria-label="Chart legend"
          className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs font-medium text-ink-soft"
        >
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-[3px] w-5 rounded-full bg-talong"
            />
            Cash in bank
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-5 border-t-2 border-dashed border-talong/60"
            />
            Beginning balance
          </li>
        </ul>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-control bg-paper px-4 py-3 text-sm">
        <span className="font-semibold text-ink">{active.longLabel}</span>
        <span className="text-ink-soft">
          Closing balance{" "}
          <span className="ml-1 font-semibold tabular-nums text-talong">
            {peso(active.balance)}
          </span>
        </span>
        <span className="text-ink-soft">
          Month's net{" "}
          <span
            className={`ml-1 font-semibold tabular-nums ${netTextClass(active.net)}`}
          >
            {signedPeso(active.net)}
          </span>
        </span>
      </div>

      <div
        ref={containerRef}
        className="relative mt-4 flex-1"
        onPointerLeave={() => setHovered(null)}
      >
        {width > 0 ? (
          <>
            <svg
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
              role="img"
              aria-label={`Cash balance through ${lastPoint.longLabel}: closes at ${peso(lastPoint.balance)}, starting from ${peso(beginningBalance)}.`}
              className="block"
            >
              <defs>
                <linearGradient
                  id={GRADIENT_ID}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={CHART_COLORS.talong}
                    stopOpacity="0.16"
                  />
                  <stop
                    offset="100%"
                    stopColor={CHART_COLORS.talong}
                    stopOpacity="0.01"
                  />
                </linearGradient>
              </defs>

              <rect
                x={margin.left + activeIndex * columnWidth + 2}
                y={margin.top}
                width={Math.max(1, columnWidth - 4)}
                height={plotHeight}
                rx="6"
                fill={CHART_COLORS.paper}
              />

              {scale.ticks.map((tick) => {
                const y = yFor(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={margin.left}
                      x2={width - margin.right}
                      y1={y}
                      y2={y}
                      stroke={CHART_COLORS.rule}
                      strokeWidth="1"
                      strokeOpacity={tick === scale.min ? 1 : 0.75}
                    />
                    <text
                      x={margin.left - 8}
                      y={y}
                      textAnchor="end"
                      dominantBaseline="middle"
                      fontSize={compact ? 10 : 11}
                      fill={CHART_COLORS.inkSoft}
                    >
                      {formatAxisPeso(tick)}
                    </text>
                  </g>
                );
              })}

              <path d={areaPath} fill={`url(#${GRADIENT_ID})`} />
              <line
                x1={margin.left}
                x2={width - margin.right}
                y1={yFor(beginningBalance)}
                y2={yFor(beginningBalance)}
                stroke={CHART_COLORS.talong}
                strokeOpacity="0.45"
                strokeWidth="1.25"
                strokeDasharray="5 5"
              />
              <path
                d={linePath}
                fill="none"
                stroke={CHART_COLORS.talong}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {points.map((point, index) => {
                const isActive = index === activeIndex;
                return (
                  <circle
                    key={point.month}
                    cx={xFor(index)}
                    cy={yFor(point.balance)}
                    r={isActive ? 5.25 : 3.25}
                    fill={
                      isActive ? CHART_COLORS.talong : CHART_COLORS.surface
                    }
                    stroke={
                      isActive ? CHART_COLORS.surface : CHART_COLORS.talong
                    }
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                );
              })}

              {points.map((point, index) => (
                <text
                  key={point.month}
                  x={xFor(index)}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize={compact ? 10 : 11}
                  fontWeight={index === activeIndex ? 600 : 500}
                  fill={
                    index === activeIndex
                      ? CHART_COLORS.ink
                      : CHART_COLORS.inkSoft
                  }
                >
                  {point.shortLabel}
                </text>
              ))}
            </svg>

            <div
              className="absolute"
              style={{
                left: margin.left,
                top: margin.top,
                width: plotWidth,
                height: plotHeight,
              }}
            >
              <div
                className="grid h-full"
                style={{
                  gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
                }}
              >
                {points.map((point, index) => (
                  <button
                    key={point.month}
                    type="button"
                    aria-label={`${point.longLabel}: closing balance ${peso(point.balance)}, net for the month ${signedPeso(point.net)}`}
                    aria-pressed={index === selected}
                    onPointerEnter={() => setHovered(index)}
                    onFocus={() => setHovered(index)}
                    onBlur={() =>
                      setHovered((current) =>
                        current === index ? null : current,
                      )
                    }
                    onClick={() => setSelected(index)}
                    className="h-full w-full cursor-pointer rounded-control outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pechay/60"
                  />
                ))}
              </div>
            </div>
          </>
        ) : (
          <div aria-hidden="true" className="h-[250px]" />
        )}
      </div>
    </section>
  );
}
