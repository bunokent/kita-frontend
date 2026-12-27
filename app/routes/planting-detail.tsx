import { useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Calendar, MapPin, Package, Pencil, Split } from "lucide-react";
import { usePlantingDetail } from "../hooks";
import { longDate } from "../lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { LoadingState } from "../components/ui/LoadingState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Pagination } from "../components/Pagination";
import { MoveQuantitiesModal } from "../components/MoveQuantitiesModal";
import { PlantingFormModal } from "./plantings";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  STATUS_TONES,
} from "../components/Stake";
import type { PlantingStatus } from "../types/api";

const HISTORY_PAGE_SIZE = 5;

/** Statuses that can still give quantity away (finished/failed are final). */
const MOVABLE_FROM: PlantingStatus[] = ["planted", "growing", "harvesting"];

/** Premium pill-style back link with a tinted icon chip that nudges on hover. */
function BackToPlantings() {
  return (
    <Link
      to="/app/plantings"
      className="group mb-6 inline-flex items-center gap-2.5 rounded-full border border-rule bg-surface py-1.5 pl-1.5 pr-4 text-sm font-medium text-ink-soft shadow-sm transition-all hover:border-pechay/35 hover:text-ink hover:shadow-md"
    >
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-pechay-tint text-pechay transition-transform group-hover:-translate-x-0.5">
        <ArrowLeft size={15} aria-hidden="true" />
      </span>
      Back to plantings
    </Link>
  );
}

export default function PlantingDetailPage() {
  const { id } = useParams();
  const plantingId = id ? parseInt(id, 10) : null;
  const { data: planting, isLoading, isError } = usePlantingDetail(plantingId);
  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [moveFrom, setMoveFrom] = useState<PlantingStatus | undefined>();
  const [historyPage, setHistoryPage] = useState(1);
  const queryClient = useQueryClient();

  const currentStatusIndex = useMemo(() => {
    if (!planting) return 0;
    return STATUS_ORDER.indexOf(planting.status);
  }, [planting]);

  // Current quantity per status, ordered by the growth progression.
  const allocationsByStatus = useMemo(() => {
    const map = new Map<PlantingStatus, number>();
    for (const allocation of planting?.allocations ?? []) {
      map.set(allocation.status, allocation.quantity);
    }
    return STATUS_ORDER.filter((status) => (map.get(status) ?? 0) > 0).map(
      (status) => ({ status, quantity: map.get(status)! }),
    );
  }, [planting]);

  // History is newest-first for the log table.
  const historyNewestFirst = useMemo(() => {
    if (!planting) return [];
    return [...planting.history].reverse();
  }, [planting]);

  const historyPageCount = Math.max(
    1,
    Math.ceil(historyNewestFirst.length / HISTORY_PAGE_SIZE),
  );
  const safeHistoryPage = Math.min(historyPage, historyPageCount);
  const pagedHistory = historyNewestFirst.slice(
    (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
    safeHistoryPage * HISTORY_PAGE_SIZE,
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <LoadingState label="Loading planting details…" />
      </div>
    );
  }

  if (isError || !planting) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <ErrorAlert>Planting not found or failed to load.</ErrorAlert>
        <BackToPlantings />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <BackToPlantings />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-display text-[2.5rem] font-bold leading-tight tracking-[-0.025em] text-ink">
                {planting.vegetable_name}
              </h1>
              <Badge tone={STATUS_TONES[planting.status as keyof typeof STATUS_TONES]}>
                {STATUS_LABELS[planting.status as PlantingStatus]}
              </Badge>
            </div>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Planted on {longDate(planting.planted_on)}
              {planting.location && ` · ${planting.location}`}
              {planting.quantity !== null && planting.quantity !== undefined && (
                <> · {planting.quantity} {planting.unit ?? ""}</>
              )}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2.5">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setMoveFrom(undefined);
                setMoveOpen(true);
              }}
              disabled={!planting.allocations?.some(
                (a) => a.quantity > 0 && MOVABLE_FROM.includes(a.status),
              )}
              title={
                planting.allocations?.some(
                  (a) => a.quantity > 0 && MOVABLE_FROM.includes(a.status),
                )
                  ? "Move plants between stages"
                  : "No plants available to move"
              }
              className="min-h-10 px-4"
            >
              <Split size={16} aria-hidden="true" />
              Update status
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditOpen(true)}
              className="min-h-10 px-4"
            >
              <Pencil size={16} aria-hidden="true" />
              Edit
            </Button>
          </div>
        </div>
      </div>

      {/* Premium Progress Timeline */}
      <div className="mb-8 rounded-sheet border border-rule bg-surface p-8">
        <h2 className="mb-6 font-display text-xl font-bold text-ink">Growth Progress</h2>
        <div className="relative">
          {/* Progress bar background */}
          <div className="absolute left-0 top-6 h-1 w-full bg-rule" />
          
          {/* Progress bar fill */}
          <div
            className="absolute left-0 top-6 h-1 bg-pechay transition-all duration-500"
            style={{
              width: `${(currentStatusIndex / (STATUS_ORDER.length - 1)) * 100}%`,
            }}
          />

          {/* Status nodes */}
          <div className="relative flex justify-between">
            {STATUS_ORDER.map((status, index) => {
              const isCompleted = index <= currentStatusIndex;
              const isCurrent = index === currentStatusIndex;
              const reachedAt = planting.history.find((h) => h.status === status)?.changed_at;
              const heldNow = allocationsByStatus.find((a) => a.status === status)?.quantity;

              return (
                <div key={status} className="flex flex-col items-center" style={{ flex: 1 }}>
                  {/* Node circle */}
                  <div
                    className={`
                      relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-4 transition-all duration-300
                      ${
                        isCurrent
                          ? "border-pechay bg-pechay text-white shadow-lg shadow-pechay/30"
                          : isCompleted
                            ? "border-pechay bg-pechay text-white"
                            : "border-rule bg-surface text-ink-soft"
                      }
                    `}
                  >
                    {isCompleted ? (
                      <Package size={20} />
                    ) : (
                      <span className="text-sm font-semibold">{index + 1}</span>
                    )}
                  </div>

                  {/* Label */}
                  <div className="mt-3 text-center">
                    <p
                      className={`
                        text-sm font-semibold
                        ${isCurrent ? "text-pechay" : isCompleted ? "text-ink" : "text-ink-soft"}
                      `}
                    >
                      {STATUS_LABELS[status]}
                    </p>
                    {reachedAt && (
                      <p className="mt-1 text-xs text-ink-soft">
                        {longDate(reachedAt.split("T")[0])}
                      </p>
                    )}
                    {heldNow !== undefined && (
                      <p className="mt-0.5 text-xs font-semibold tabular-nums text-ink">
                        {heldNow} {planting.unit ?? ""}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Current State — quantity per status with per-stage move buttons */}
      <div className="mb-8 overflow-hidden rounded-sheet border border-rule bg-surface">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-rule px-6 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-ink">Current State</h3>
            <p className="mt-0.5 text-sm text-ink-soft">
              Where every plant sits right now.
            </p>
          </div>
          {planting.quantity !== null && planting.quantity !== undefined && (
            <p className="text-sm tabular-nums text-ink-soft">
              <span className="font-semibold text-ink">{planting.quantity}</span>{" "}
              {planting.unit ?? ""} total
            </p>
          )}
        </div>
        {allocationsByStatus.length === 0 ? (
          <p className="px-6 py-8 text-sm text-ink-soft">
            No quantity recorded. Edit the planting to add one.
          </p>
        ) : (
          <ul className="divide-y divide-rule">
            {allocationsByStatus.map(({ status, quantity }) => {
              const canMove = MOVABLE_FROM.includes(status);
              return (
                <li
                  key={status}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-pechay-tint/30"
                >
                  <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>
                  <div className="flex items-center gap-4">
                    <p className="min-w-20 text-right text-[15px] font-semibold tabular-nums text-ink">
                      {quantity}{" "}
                      <span className="font-normal text-ink-soft">{planting.unit ?? ""}</span>
                    </p>
                    {canMove ? (
                      <button
                        type="button"
                        onClick={() => {
                          setMoveFrom(status);
                          setMoveOpen(true);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rule bg-surface px-3 text-xs font-semibold text-ink-soft transition-all hover:border-pechay/40 hover:bg-pechay-tint hover:text-pechay"
                      >
                        <Split size={13} aria-hidden="true" />
                        Move
                      </button>
                    ) : (
                      <span className="inline-flex h-8 w-[68px] items-center justify-center text-xs text-ink-soft">
                        final
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Details Grid */}
      <div className="mb-8 grid gap-6 md:grid-cols-2">
        {/* Planting Information */}
        <div className="rounded-sheet border border-rule bg-surface p-6">
          <h3 className="mb-4 font-display text-lg font-bold text-ink">Planting Details</h3>
          <dl className="space-y-3">
            <div className="flex items-start gap-3">
              <Calendar size={18} className="mt-0.5 shrink-0 text-ink-soft" />
              <div>
                <dt className="text-sm font-medium text-ink-soft">Planted on</dt>
                <dd className="mt-0.5 text-[15px] text-ink">{longDate(planting.planted_on)}</dd>
              </div>
            </div>
            {planting.expected_harvest_on && (
              <div className="flex items-start gap-3">
                <Calendar size={18} className="mt-0.5 shrink-0 text-ink-soft" />
                <div>
                  <dt className="text-sm font-medium text-ink-soft">Expected harvest</dt>
                  <dd className="mt-0.5 text-[15px] text-ink">
                    {longDate(planting.expected_harvest_on)}
                  </dd>
                </div>
              </div>
            )}
            {planting.location && (
              <div className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-ink-soft" />
                <div>
                  <dt className="text-sm font-medium text-ink-soft">Location</dt>
                  <dd className="mt-0.5 text-[15px] text-ink">{planting.location}</dd>
                </div>
              </div>
            )}
            {planting.quantity && (
              <div className="flex items-start gap-3">
                <Package size={18} className="mt-0.5 shrink-0 text-ink-soft" />
                <div>
                  <dt className="text-sm font-medium text-ink-soft">Quantity</dt>
                  <dd className="mt-0.5 text-[15px] text-ink">
                    {planting.quantity} {planting.unit ?? ""}
                  </dd>
                </div>
              </div>
            )}
          </dl>
          {planting.notes && (
            <div className="mt-4 rounded-control bg-paper p-4">
              <p className="text-sm leading-relaxed text-ink">{planting.notes}</p>
            </div>
          )}
        </div>

        {/* Sales Summary */}
        <div className="rounded-sheet border border-rule bg-surface p-6">
          <h3 className="mb-4 font-display text-lg font-bold text-ink">Sales Summary</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-control bg-pechay-tint p-4">
              <p className="text-sm font-medium text-ink-soft">Total Quantity</p>
              <p className="mt-1 font-display text-2xl font-bold text-pechay">
                {planting.total_sales_quantity.toFixed(2)}
              </p>
            </div>
            <div className="rounded-control bg-pechay-tint p-4">
              <p className="text-sm font-medium text-ink-soft">Total Amount</p>
              <p className="mt-1 font-display text-2xl font-bold text-pechay">
                ₱{planting.total_sales_amount.toFixed(2)}
              </p>
            </div>
          </div>
          {planting.sales.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium text-ink-soft">
                {planting.sales.length} sale{planting.sales.length !== 1 ? "s" : ""} recorded
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Status History — paginated log table with quantity per stage */}
      <div className="mb-8 overflow-hidden rounded-sheet border border-rule bg-surface">
        <div className="border-b border-rule px-6 py-4">
          <h3 className="font-display text-lg font-bold text-ink">Status History</h3>
          <p className="mt-0.5 text-sm text-ink-soft">
            Every stage change with the quantity at that point.
          </p>
        </div>
        {planting.history.length === 0 ? (
          <p className="px-6 py-8 text-sm text-ink-soft">
            No status changes recorded yet.
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="ledger w-full">
                <thead>
                  <tr>
                    <th scope="col" className="w-[22%]">Status</th>
                    <th scope="col" className="num w-[18%]">Quantity</th>
                    <th scope="col" className="w-[25%]">Date &amp; time</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedHistory.map((entry) => (
                    <tr key={entry.id}>
                      <td>
                        <Badge tone={STATUS_TONES[entry.status as keyof typeof STATUS_TONES]}>
                          {STATUS_LABELS[entry.status as PlantingStatus]}
                        </Badge>
                      </td>
                      <td className="num">
                        {entry.quantity !== null && entry.quantity !== undefined
                          ? `${entry.quantity} ${entry.unit ?? ""}`
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap text-ink-soft">
                        {new Date(entry.changed_at).toLocaleString()}
                      </td>
                      <td className="text-ink-soft">
                        {entry.notes ?? <span className="text-ink-soft">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {historyPageCount > 1 && (
              <Pagination
                page={safeHistoryPage}
                pageSize={HISTORY_PAGE_SIZE}
                total={historyNewestFirst.length}
                onPageChange={setHistoryPage}
              />
            )}
          </>
        )}
      </div>

      {/* Sales List */}
      {planting.sales.length > 0 && (
        <div className="rounded-sheet border border-rule bg-surface p-6">
          <h3 className="mb-4 font-display text-lg font-bold text-ink">Sales Records</h3>
          <div className="overflow-x-auto">
            <table className="ledger w-full">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Quantity</th>
                  <th>Unit</th>
                  <th className="num">Amount</th>
                  <th>Purchaser</th>
                </tr>
              </thead>
              <tbody>
                {planting.sales.map((sale) => (
                  <tr key={sale.id}>
                    <td>{longDate(sale.sale_date)}</td>
                    <td className="num">{sale.quantity.toFixed(2)}</td>
                    <td>{sale.unit_abbreviation}</td>
                    <td className="num">₱{sale.amount.toFixed(2)}</td>
                    <td>{sale.purchaser}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit details modal */}
      {editOpen && (
        <PlantingFormModal
          planting={planting}
          schoolYearId={planting.school_year_id}
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            setEditOpen(false);
            queryClient.invalidateQueries({ queryKey: ["planting-detail", plantingId] });
            queryClient.invalidateQueries({ queryKey: ["plantings"] });
          }}
        />
      )}

      {/* Move quantities modal */}
      {moveOpen && (
        <MoveQuantitiesModal
          planting={planting}
          initialFrom={moveFrom}
          onClose={() => setMoveOpen(false)}
          onMoved={() => setMoveOpen(false)}
        />
      )}
    </div>
  );
}