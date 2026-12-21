import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import type { MonthPoint } from "../../lib/dashboard-data";
import { latestActiveMonthIndex } from "../../lib/dashboard-data";
import { peso, signedPeso } from "../../lib/format";
import { buttonClass } from "../ui/Button";
import { formatAxisPeso, zeroBasedScale } from "./chart-utils";

interface MonthlyFlowPanelProps {
  points: MonthPoint[];
  rangeLabel: string;
  hasEntries: boolean;
}

const PLOT_HEIGHT = "h-[220px] sm:h-[250px]";

function netTextClass(net: number): string {
  return net < 0 ? "text-sili" : net > 0 ? "text-pechay" : "text-ink";
}

/**
 * Grouped monthly bars for recorded income against garden costs. Hovering,
 * focusing or selecting a month moves the highlight and updates the readout
 * directly above the chart, so exact figures never hide behind a tooltip.
 */
export function MonthlyFlowPanel({
  points,
  rangeLabel,
  hasEntries,
}: MonthlyFlowPanelProps) {
  const defaultIndex = Math.max(0, latestActiveMonthIndex(points));
  const [selected, setSelected] = useState(defaultIndex);
  const [hovered, setHovered] = useState<number | null>(null);

  useEffect(() => {
    setSelected(defaultIndex);
    setHovered(null);
  }, [defaultIndex]);

  const showEmpty = !hasEntries || points.length === 0;
  const columnCount = Math.max(1, points.length);
  const activeIndex = Math.min(
    columnCount - 1,
    Math.max(0, hovered ?? selected),
  );
  const active = points[activeIndex];
  const { top, ticks } = zeroBasedScale(
    Math.max(...points.map((point) => Math.max(point.income, point.expense)), 0),
  );
  const columns = {
    gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
  };

  return (
    <section
      aria-labelledby="monthly-flow-heading"
      className="flex h-full flex-col rounded-sheet border border-rule bg-surface p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2
            id="monthly-flow-heading"
            className="font-display text-title font-semibold text-ink"
          >
            Income and expenses by month
          </h2>
          <p className="mt-1 max-w-lg text-sm leading-relaxed text-ink-soft">
            Recorded income against garden costs, {rangeLabel}. Select a month
            to inspect it.
          </p>
        </div>
        <ul
          aria-label="Chart legend"
          className="flex shrink-0 items-center gap-4 pt-1 text-xs font-medium text-ink-soft"
        >
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] bg-pechay"
            />
            Income
          </li>
          <li className="flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-[3px] bg-sili"
            />
            Expenses
          </li>
        </ul>
      </div>

      {showEmpty ? (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center gap-3 rounded-control border border-dashed border-rule bg-paper/50 px-4 py-10 text-center">
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            No income or expenses recorded for this school year yet. Add a sale
            or an expense and this chart will fill in.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link to="/app/sales" className={buttonClass("primary", "sm")}>
              <Plus size={16} aria-hidden="true" />
              Add sale
            </Link>
            <Link to="/app/expenses" className={buttonClass("outline", "sm")}>
              <Plus size={16} aria-hidden="true" />
              Add expense
            </Link>
          </div>
        </div>
      ) : (
        <>
          {active && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-control bg-paper px-4 py-3 text-sm">
              <span className="font-semibold text-ink">
                {active.longLabel}
              </span>
              <span className="text-ink-soft">
                Income{" "}
                <span className="ml-1 font-semibold tabular-nums text-pechay">
                  {peso(active.income)}
                </span>
              </span>
              <span className="text-ink-soft">
                Expenses{" "}
                <span className="ml-1 font-semibold tabular-nums text-sili">
                  {active.expense > 0 ? `−${peso(active.expense)}` : peso(0)}
                </span>
              </span>
              <span className="text-ink-soft">
                Net{" "}
                <span
                  className={`ml-1 font-semibold tabular-nums ${netTextClass(active.net)}`}
                >
                  {signedPeso(active.net)}
                </span>
              </span>
            </div>
          )}

          <div
            className="mt-5"
            role="group"
            aria-label={`Income and expenses by month, ${rangeLabel}`}
          >
            <div className="grid grid-cols-[3.25rem_minmax(0,1fr)]">
              <div className={`relative ${PLOT_HEIGHT}`} aria-hidden="true">
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    className="absolute right-2 -translate-y-1/2 text-[10px] leading-none tabular-nums text-ink-soft sm:text-[11px]"
                    style={{ top: `${(1 - tick / top) * 100}%` }}
                  >
                    {formatAxisPeso(tick)}
                  </span>
                ))}
              </div>

              <div
                className={`relative ${PLOT_HEIGHT}`}
                onPointerLeave={() => setHovered(null)}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 rounded-t-control bg-paper transition-[left] duration-150"
                  style={{
                    left: `${(activeIndex / columnCount) * 100}%`,
                    width: `${100 / columnCount}%`,
                  }}
                />
                {ticks.map((tick) => (
                  <span
                    key={tick}
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 border-t ${
                      tick === 0 ? "border-rule" : "border-rule/70"
                    }`}
                    style={{ top: `${(1 - tick / top) * 100}%` }}
                  />
                ))}

                <div className="absolute inset-0 grid" style={columns}>
                  {points.map((point, index) => (
                    <button
                      key={point.month}
                      type="button"
                      aria-label={`${point.longLabel}: income ${peso(point.income)}, expenses ${peso(point.expense)}, net ${signedPeso(point.net)}`}
                      aria-pressed={index === selected}
                      onPointerEnter={() => setHovered(index)}
                      onFocus={() => setHovered(index)}
                      onBlur={() =>
                        setHovered((current) =>
                          current === index ? null : current,
                        )
                      }
                      onClick={() => setSelected(index)}
                      className="flex h-full cursor-pointer items-end justify-center gap-[2px] rounded-t-control outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-pechay/60 lg:gap-1"
                    >
                      {point.income > 0 && (
                        <span
                          aria-hidden="true"
                          className="w-[7px] rounded-t-[3px] bg-pechay sm:w-[12px] lg:w-[16px]"
                          style={{
                            height: `${Math.max(1.5, (point.income / top) * 100)}%`,
                          }}
                        />
                      )}
                      {point.expense > 0 && (
                        <span
                          aria-hidden="true"
                          className="w-[7px] rounded-t-[3px] bg-sili sm:w-[12px] lg:w-[16px]"
                          style={{
                            height: `${Math.max(1.5, (point.expense / top) * 100)}%`,
                          }}
                        />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div aria-hidden="true" />
              <div className="mt-2 grid" style={columns} aria-hidden="true">
                {points.map((point, index) => (
                  <span
                    key={point.month}
                    className={`text-center text-[10px] leading-none sm:text-[11px] ${
                      index === activeIndex
                        ? "font-semibold text-ink"
                        : "font-medium text-ink-soft"
                    }`}
                  >
                    {point.shortLabel}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
