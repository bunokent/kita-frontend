import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Link } from "react-router";
import { ChevronDown, Eye, Pencil, Plus, Split, Trash2 } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useCreatePlanting,
  useDeletePlanting,
  usePlantings,
  useUpdatePlanting,
  useVegetables,
} from "../hooks";
import { longDate, todayISO } from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { MoveQuantitiesModal } from "../components/MoveQuantitiesModal";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { IconButton } from "../components/ui/IconButton";
import { Field, Input, Select, TextArea } from "../components/ui/Field";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import { Pagination } from "../components/Pagination";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  STATUS_TONES,
} from "../components/Stake";
import type { Planting, PlantingStatus } from "../types/api";

/** Planting units: pieces (seedlings) or plots (area). */
const PLANTING_UNITS = [
  { value: "pc", label: "pc (piece)" },
  { value: "plot", label: "plot" },
] as const;

/** Month names for the planted-date filter, keyed by their zero-padded number. */
const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

type StatusFilter = PlantingStatus | "all";

/** Filter-bar selects wear the same uniform as the header's year picker. */
const FILTER_SELECT_CLASS =
  "min-h-10 appearance-none rounded-control border border-rule bg-surface pl-3 pr-8 text-sm font-medium text-ink transition-colors focus:border-pechay focus:outline-none focus:ring-2 focus:ring-pechay/15";

/**
 * Add/edit form fields only. Status is never chosen here: a new planting is
 * always "Planted", and moving quantities between stages happens in the
 * dedicated move-quantities modal.
 */
const plantingSchema = z.object({
  vegetable_id: z.string().min(1, "Choose a vegetable."),
  planted_on: z
    .string()
    .min(1, "Planted date is required.")
    .refine(
      (value) => value <= todayISO(),
      "Planted date cannot be in the future.",
    ),
  location: z.string().trim().max(100, "Location must be 100 characters or less."),
  quantity: z
    .string()
    .refine(
      (value) =>
        value === "" ||
        (!Number.isNaN(Number(value)) && Number(value) > 0),
      "Quantity must be more than 0.",
    ),
  unit: z.string(),
  expected_harvest_on: z.string(),
  notes: z.string().trim().max(2000, "Notes must be 2000 characters or less."),
});

type PlantingForm = z.infer<typeof plantingSchema>;

export default function PlantingsPage() {
  const { selected, selectedId } = useSchoolYear();
  const { data: plantings, isLoading, isError } = usePlantings(selectedId, null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Planting | null>(null);
  const [deleting, setDeleting] = useState<Planting | null>(null);
  const [moving, setMoving] = useState<Planting | null>(null);
  const [page, setPage] = useState(1);
  const [yearFilter, setYearFilter] = useState("all");
  const [monthFilter, setMonthFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const pageSize = 10;
  const { showToast } = useToast();

  const deletePlanting = useDeletePlanting();
  const hasAny = (plantings?.length ?? 0) > 0;

  // Year options come from the data itself: only years a planting actually
  // sits in are offered, sorted oldest first.
  const filterYears = useMemo(() => {
    const years = new Set<string>();
    for (const planting of plantings ?? []) {
      years.add(planting.planted_on.slice(0, 4));
    }
    return [...years].sort();
  }, [plantings]);

  const filteredPlantings = useMemo(
    () =>
      (plantings ?? []).filter((planting) => {
        if (
          yearFilter !== "all" &&
          !planting.planted_on.startsWith(`${yearFilter}-`)
        ) {
          return false;
        }
        if (
          monthFilter !== "all" &&
          planting.planted_on.slice(5, 7) !== monthFilter
        ) {
          return false;
        }
        if (statusFilter !== "all" && planting.status !== statusFilter) {
          return false;
        }
        return true;
      }),
    [plantings, yearFilter, monthFilter, statusFilter],
  );

  const filtersActive =
    yearFilter !== "all" || monthFilter !== "all" || statusFilter !== "all";
  const matchCount = filteredPlantings.length;

  const pageCount = Math.max(1, Math.ceil(matchCount / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedPlantings = filteredPlantings.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  function clearFilters() {
    setYearFilter("all");
    setMonthFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(planting: Planting) {
    setEditing(planting);
    setFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Plantings"
        description={`Follow every plot for S.Y. ${selected?.label ?? "…"} from planting through harvest, with a note whenever a crop fails.`}
        actions={
          <Button onClick={openAdd}>
            <Plus size={18} aria-hidden="true" />
            Add planting
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading plantings…" rows={5} />}
      {isError && (
        <ErrorAlert>
          Could not load the plantings. Check your internet connection and try
          again.
        </ErrorAlert>
      )}

      {plantings && !hasAny && (
        <EmptyState
          message="No plantings yet. Add the first planting."
          action={
            <Button onClick={openAdd}>
              <Plus size={18} aria-hidden="true" />
              Add planting
            </Button>
          }
        />
      )}

      {plantings && hasAny && (
        <>
          {/* Filters sit where the status tally used to: the planted date's
              year and month, plus the planting's current stage. */}
          <section
            aria-label="Filter plantings"
            className="flex flex-wrap items-end gap-x-3 gap-y-2.5 px-1"
          >
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-soft">Year</span>
              <span className="relative">
                <select
                  value={yearFilter}
                  onChange={(event) => {
                    setYearFilter(event.target.value);
                    setPage(1);
                  }}
                  className={FILTER_SELECT_CLASS}
                >
                  <option value="all">All years</option>
                  {filterYears.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-soft">Month</span>
              <span className="relative">
                <select
                  value={monthFilter}
                  onChange={(event) => {
                    setMonthFilter(event.target.value);
                    setPage(1);
                  }}
                  className={FILTER_SELECT_CLASS}
                >
                  <option value="all">All months</option>
                  {MONTH_LABELS.map((name, index) => {
                    const value = String(index + 1).padStart(2, "0");
                    return (
                      <option key={value} value={value}>
                        {name}
                      </option>
                    );
                  })}
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-ink-soft">Status</span>
              <span className="relative">
                <select
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value as StatusFilter);
                    setPage(1);
                  }}
                  className={FILTER_SELECT_CLASS}
                >
                  <option value="all">All statuses</option>
                  {STATUS_ORDER.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
                />
              </span>
            </label>

            {filtersActive && (
              <div className="ml-auto flex items-center gap-3 pb-0.5">
                <p className="text-sm text-ink-soft">
                  <span className="font-semibold tabular-nums text-ink">
                    {matchCount}
                  </span>{" "}
                  of {plantings?.length ?? 0} shown
                </p>
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-control px-2.5 py-1.5 text-sm font-semibold text-pechay transition-colors hover:bg-pechay-tint"
                >
                  Clear filters
                </button>
              </div>
            )}
          </section>

          {matchCount > 0 && (
          <section
            aria-label="Planting ledger"
            className="overflow-hidden rounded-sheet border border-rule bg-surface"
          >
            <div className="hidden overflow-x-auto xl:block">
              <table className="ledger">
                <thead>
                  <tr>
                    <th scope="col" className="w-[14%]">
                      Vegetable
                    </th>
                    <th scope="col" className="w-[12%]">
                      Location
                    </th>
                    <th scope="col" className="w-[13%]">
                      Planted
                    </th>
                    <th scope="col" className="w-[13%]">
                      Harvest
                    </th>
                    <th scope="col" className="w-[14%]">
                      Status
                    </th>
                    <th scope="col" className="w-[22%]">
                      Notes
                    </th>
                    <th scope="col" className="w-[12%]">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pagedPlantings.map((planting) => (
                    <tr key={planting.id}>
                      <td className="font-medium text-ink">
                        {planting.vegetable_name}
                      </td>
                      <td>
                        {planting.location ?? (
                          <span className="text-ink-soft">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-ink-soft">
                        {longDate(planting.planted_on)}
                      </td>
                      <td className="whitespace-nowrap text-ink-soft">
                        {planting.expected_harvest_on
                          ? longDate(planting.expected_harvest_on)
                          : "—"}
                      </td>
                      <td>
                        <Badge tone={STATUS_TONES[planting.status]}>
                          {STATUS_LABELS[planting.status]}
                        </Badge>
                      </td>
                      <td>
                        {planting.notes ? (
                          <span
                            className="block truncate"
                            title={planting.notes}
                          >
                            {planting.notes}
                          </span>
                        ) : (
                          <span className="text-ink-soft">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/app/plantings/${planting.id}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-pechay-tint hover:text-ink"
                            aria-label={`View ${planting.vegetable_name} planting details`}
                          >
                            <Eye size={17} aria-hidden="true" />
                          </Link>
                          <IconButton
                            label={`Move plants for ${planting.vegetable_name} planting`}
                            onClick={() => setMoving(planting)}
                          >
                            <Split size={17} aria-hidden="true" />
                          </IconButton>
                          <IconButton
                            label={`Edit ${planting.vegetable_name} planting`}
                            onClick={() => openEdit(planting)}
                          >
                            <Pencil size={17} aria-hidden="true" />
                          </IconButton>
                          <IconButton
                            label={`Delete ${planting.vegetable_name} planting`}
                            tone="danger"
                            onClick={() => setDeleting(planting)}
                          >
                            <Trash2 size={17} aria-hidden="true" />
                          </IconButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-rule xl:hidden">
              {pagedPlantings.map((planting) => (
                <li key={planting.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <p className="font-medium leading-snug text-ink">
                          {planting.vegetable_name}
                        </p>
                        <Badge tone={STATUS_TONES[planting.status]}>
                          {STATUS_LABELS[planting.status]}
                        </Badge>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                        {planting.location ? `${planting.location} · ` : ""}
                        Planted {longDate(planting.planted_on)}
                      </p>
                      <p className="text-sm leading-relaxed text-ink-soft">
                        {planting.expected_harvest_on
                          ? `Expected harvest ${longDate(planting.expected_harvest_on)}`
                          : "No expected harvest date"}
                      </p>
                      {planting.notes && (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">
                          {planting.notes}
                        </p>
                      )}
                    </div>
                    <div className="-mr-2 flex shrink-0 items-center">
                      <IconButton
                        label={`Move plants for ${planting.vegetable_name} planting`}
                        onClick={() => setMoving(planting)}
                      >
                        <Split size={17} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={`Edit ${planting.vegetable_name} planting`}
                        onClick={() => openEdit(planting)}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label={`Delete ${planting.vegetable_name} planting`}
                        tone="danger"
                        onClick={() => setDeleting(planting)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <Pagination
              page={safePage}
              pageSize={pageSize}
              total={matchCount}
              onPageChange={setPage}
            />
          </section>
          )}

          {matchCount === 0 && (
            <EmptyState
              message="No plantings match these filters."
              action={
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              }
            />
          )}
        </>
      )}

      {formOpen && selectedId !== null && (
        <PlantingFormModal
          key={editing?.id ?? "new"}
          planting={editing}
          schoolYearId={selectedId}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={() => {
            showToast("Planting saved");
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete the ${deleting.vegetable_name} planting${deleting.location ? ` in ${deleting.location}` : ""} from ${longDate(deleting.planted_on)}?`}
          confirmLabel="Delete planting"
          busy={deletePlanting.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deletePlanting.mutateAsync(deleting.id);
              showToast("Planting deleted");
            } catch {
              // The dialog closes either way.
            }
            setDeleting(null);
          }}
        />
      )}

      {moving && (
        <MoveQuantitiesModal
          key={moving.id}
          planting={moving}
          onClose={() => setMoving(null)}
          onMoved={() => {
            showToast("Quantities moved");
            setMoving(null);
          }}
        />
      )}
    </div>
  );
}

interface PlantingFormModalProps {
  planting: Planting | null;
  schoolYearId: number;
  onClose: () => void;
  onSaved: () => void;
}

export function PlantingFormModal({
  planting,
  schoolYearId,
  onClose,
  onSaved,
}: PlantingFormModalProps) {
  const { data: vegetables } = useVegetables();
  const createPlanting = useCreatePlanting();
  const updatePlanting = useUpdatePlanting();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isValid, isDirty },
  } = useForm<PlantingForm>({
    resolver: zodResolver(plantingSchema),
    // Validate on every keystroke so Save lights up as soon as the form is complete.
    mode: "onChange",
    defaultValues: planting
      ? {
          vegetable_id: String(planting.vegetable_id),
          planted_on: planting.planted_on,
          location: planting.location ?? "",
          quantity:
            planting.quantity !== null && planting.quantity !== undefined
              ? String(planting.quantity)
              : "",
          unit: planting.unit ?? "",
          expected_harvest_on: planting.expected_harvest_on ?? "",
          notes: planting.notes ?? "",
        }
      : {
          vegetable_id: "",
          planted_on: todayISO(),
          location: "",
          quantity: "",
          unit: "",
          expected_harvest_on: "",
          notes: "",
        },
  });

  async function onSubmit(data: PlantingForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      const body = {
        school_year_id: schoolYearId,
        vegetable_id: Number(data.vegetable_id),
        planted_on: data.planted_on,
        location: data.location.trim() === "" ? null : data.location.trim(),
        quantity: data.quantity.trim() === "" ? null : Number(data.quantity),
        unit: data.unit === "" ? null : (data.unit as "pc" | "plot"),
        expected_harvest_on:
          data.expected_harvest_on === "" ? null : data.expected_harvest_on,
        // New plantings are always "Planted"; edits never change status here —
        // that happens in the move-quantities modal.
        status: planting ? null : "planted",
        notes: data.notes.trim() === "" ? null : data.notes.trim(),
      };
      if (planting) {
        await updatePlanting.mutateAsync({ id: planting.id, body });
      } else {
        await createPlanting.mutateAsync(body);
      }
      onSaved();
    } catch (err) {
      setApiFieldErrors(fieldErrors(err));
      setFormError(
        errorMessage(
          err,
          "Could not save the planting. Check your internet connection and try again.",
        ),
      );
    }
  }

  const submit = handleSubmit(onSubmit);

  return (
    <Modal
      title={planting ? "Edit planting" : "Add planting"}
      onClose={onClose}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Vegetable"
          htmlFor="vegetable_id"
          error={errors.vegetable_id?.message ?? apiFieldErrors.vegetable_id}
        >
          <Select id="vegetable_id" {...register("vegetable_id")}>
            <option value="">Choose…</option>
            {(vegetables ?? []).map((vegetable) => (
              <option key={vegetable.id} value={String(vegetable.id)}>
                {vegetable.name}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Planted on"
          htmlFor="planted_on"
          error={errors.planted_on?.message ?? apiFieldErrors.planted_on}
        >
          <Input id="planted_on" type="date" max={todayISO()} {...register("planted_on")} />
        </Field>

        <Field
          label="Location"
          htmlFor="location"
          hint="Optional, like Plot 3 or Trellis A."
          error={errors.location?.message ?? apiFieldErrors.location}
        >
          <Input id="location" {...register("location")} />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Quantity"
            htmlFor="quantity"
            hint={
              planting
                ? "Locked once plants are split across stages."
                : "Optional."
            }
            error={errors.quantity?.message ?? apiFieldErrors.quantity}
          >
            <Input
              id="quantity"
              type="number"
              step="0.25"
              min="0"
              inputMode="decimal"
              {...register("quantity")}
            />
          </Field>
          <Field label="Unit" htmlFor="unit">
            <Select id="unit" {...register("unit")}>
              <option value="">—</option>
              {PLANTING_UNITS.map((u) => (
                <option key={u.value} value={u.value}>
                  {u.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Expected harvest"
          htmlFor="expected_harvest_on"
          hint="Optional."
          error={
            errors.expected_harvest_on?.message ??
            apiFieldErrors.expected_harvest_on
          }
        >
          <Input
            id="expected_harvest_on"
            type="date"
            {...register("expected_harvest_on")}
          />
        </Field>

        {/* Notes live in the edit form only; a new planting starts clean. */}
        {planting && (
          <Field
            label="Notes"
            htmlFor="notes"
            hint="Optional."
            error={errors.notes?.message ?? apiFieldErrors.notes}
          >
            <TextArea id="notes" rows={3} {...register("notes")} />
          </Field>
        )}

        {formError && <ErrorAlert>{formError}</ErrorAlert>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || !isValid}
            title={!isValid ? "Choose a vegetable and a planted date to continue." : undefined}
          >
            {isSubmitting ? "Saving…" : "Save planting"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
