import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useCreatePlanting,
  useDeletePlanting,
  usePatchPlantingStatus,
  usePlantings,
  useUnits,
  useUpdatePlanting,
  useVegetables,
} from "../hooks";
import { longDate, todayISO } from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { Button } from "../components/ui/Button";
import { Field, Input, Select, TextArea } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { Pagination } from "../components/Pagination";
import { STATUS_LABELS, Stake } from "../components/Stake";
import type { Planting, PlantingStatus } from "../types/api";

const plantingSchema = z.object({
  vegetable_id: z.string().min(1, "Choose a vegetable."),
  planted_on: z.string().min(1, "Planted date is required."),
  location: z.string().trim().max(100, "Location must be 100 characters or less."),
  quantity: z
    .string()
    .refine(
      (value) =>
        value === "" ||
        (!Number.isNaN(Number(value)) && Number(value) > 0),
      "Quantity must be more than 0.",
    ),
  unit_id: z.string(),
  expected_harvest_on: z.string(),
  status: z.enum(["planted", "growing", "harvesting", "finished", "failed"]),
  notes: z.string().trim().max(2000, "Notes must be 2000 characters or less."),
}).superRefine((data, ctx) => {
  if (data.status === "failed" && data.notes.trim() === "") {
    ctx.addIssue({
      code: "custom",
      path: ["notes"],
      message: "Notes are required when a planting is marked failed.",
    });
  }
});

type PlantingForm = z.infer<typeof plantingSchema>;

const OPEN_STATUSES: PlantingStatus[] = ["planted", "growing", "harvesting"];

export default function PlantingsPage() {
  const { selectedId } = useSchoolYear();
  const { data: plantings, isLoading, isError } = usePlantings(selectedId, null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Planting | null>(null);
  const [deleting, setDeleting] = useState<Planting | null>(null);
  const [closedOpen, setClosedOpen] = useState(false);
  const [justMovedId, setJustMovedId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { showToast } = useToast();

  const patchStatus = usePatchPlantingStatus();
  const deletePlanting = useDeletePlanting();

  const byStatus = useMemo(() => {
    const map = new Map<PlantingStatus, Planting[]>();
    const allStatuses: PlantingStatus[] = [
      "planted", "growing", "harvesting", "finished", "failed",
    ];
    for (const status of allStatuses) {
      map.set(status, []);
    }
    for (const planting of plantings ?? []) {
      map.get(planting.status)?.push(planting);
    }
    return map;
  }, [plantings]);

  const closedCount =
    (byStatus.get("finished")?.length ?? 0) + (byStatus.get("failed")?.length ?? 0);

  const hasAny = (plantings?.length ?? 0) > 0;

  async function handleStatusChange(planting: Planting, status: PlantingStatus) {
    try {
      await patchStatus.mutateAsync({ id: planting.id, status });
      setJustMovedId(planting.id);
      showToast(`Moved to ${STATUS_LABELS[status]}`);
    } catch {
      // Keep the old status on screen; the stake refetches anyway.
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-page font-bold">Plantings</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={18} aria-hidden="true" />
          Add planting
        </Button>
      </div>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && (
        <p role="alert" className="text-sili">
          Could not load the plantings. Check your internet connection and try
          again.
        </p>
      )}

      {plantings && !hasAny && (
        <EmptyState
          message="No plantings yet. Add the first planting."
          action={
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={18} aria-hidden="true" />
              Add planting
            </Button>
          }
        />
      )}

      {/* Stakes sit in columns, left to right in growing order. */}
      <div className="grid gap-6 md:grid-cols-3">
        {OPEN_STATUSES.map((status) => (
          <section key={status} aria-label={STATUS_LABELS[status]}>
            <h2 className="mb-3 font-display text-title font-semibold">
              {STATUS_LABELS[status]} ({byStatus.get(status)?.length ?? 0})
            </h2>
            <div className="flex flex-col items-start gap-4">
              {(byStatus.get(status) ?? []).length === 0 && (
                <p className="text-step-0 text-ink-soft">
                  No plantings in this status.
                </p>
              )}
              {(byStatus.get(status) ?? []).map((planting) => (
                <Stake
                  key={planting.id}
                  planting={planting}
                  justMoved={justMovedId === planting.id}
                  onStatusChange={(status) => handleStatusChange(planting, status)}
                  onEdit={() => { setEditing(planting); setFormOpen(true); }}
                  onDelete={() => setDeleting(planting)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Finished and failed live in a collapsed "Closed" section. */}
      {plantings && plantings.length > 0 && (
        <section aria-label="Planting table" className="border border-rule bg-surface">
          <div className="overflow-x-auto">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[18%]">Vegetable</th>
                  <th scope="col" className="w-[15%]">Location</th>
                  <th scope="col" className="w-[12%]">Planted</th>
                  <th scope="col" className="w-[14%]">Harvest</th>
                  <th scope="col" className="w-[12%]">Status</th>
                  <th scope="col" className="w-[21%]">Notes</th>
                  <th scope="col" className="w-[8%]"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {(plantings ?? [])
                  .slice((page - 1) * pageSize, page * pageSize)
                  .map((planting) => (
                    <tr key={planting.id}>
                      <td>{planting.vegetable_name}</td>
                      <td>{planting.location ?? "—"}</td>
                      <td className="whitespace-nowrap">{longDate(planting.planted_on)}</td>
                      <td className="whitespace-nowrap">
                        {planting.expected_harvest_on ? longDate(planting.expected_harvest_on) : "—"}
                      </td>
                      <td>{STATUS_LABELS[planting.status]}</td>
                      <td>{planting.notes ?? "—"}</td>
                      <td className="whitespace-nowrap text-right">
                        <button
                          type="button"
                          onClick={() => { setEditing(planting); setFormOpen(true); }}
                          className="min-h-10 underline underline-offset-2"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={plantings.length}
            onPageChange={setPage}
          />
        </section>
      )}

      {closedCount > 0 && (
        <section aria-label="Closed">
          <button
            type="button"
            onClick={() => setClosedOpen(!closedOpen)}
            aria-expanded={closedOpen}
            className="flex min-h-11 items-center gap-2 font-display text-title font-semibold"
          >
            {closedOpen ? (
              <ChevronDown size={20} aria-hidden="true" />
            ) : (
              <ChevronRight size={20} aria-hidden="true" />
            )}
            Closed ({closedCount})
          </button>
          {closedOpen && (
            <div className="mt-3 grid gap-6 sm:grid-cols-2">
              {(["finished", "failed"] as PlantingStatus[]).map((status) => (
                <div key={status}>
                  <h3 className="mb-3 font-medium">
                    {STATUS_LABELS[status]} ({byStatus.get(status)?.length ?? 0})
                  </h3>
                  <div className="flex flex-col items-start gap-4">
                    {(byStatus.get(status) ?? []).map((planting) => (
                      <Stake
                        key={planting.id}
                        planting={planting}
                        justMoved={justMovedId === planting.id}
                        onStatusChange={(status) => handleStatusChange(planting, status)}
                        onEdit={() => { setEditing(planting); setFormOpen(true); }}
                        onDelete={() => setDeleting(planting)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {formOpen && selectedId !== null && (
        <PlantingFormModal
          key={editing?.id ?? "new"}
          planting={editing}
          schoolYearId={selectedId}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSaved={() => {
            showToast(editing ? "Planting saved" : "Planting saved");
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
    </div>
  );
}

interface PlantingFormModalProps {
  planting: Planting | null;
  schoolYearId: number;
  onClose: () => void;
  onSaved: () => void;
}

function PlantingFormModal({
  planting,
  schoolYearId,
  onClose,
  onSaved,
}: PlantingFormModalProps) {
  const { data: vegetables } = useVegetables();
  const { data: units } = useUnits();
  const createPlanting = useCreatePlanting();
  const updatePlanting = useUpdatePlanting();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PlantingForm>({
    resolver: zodResolver(plantingSchema),
    defaultValues: planting
      ? {
          vegetable_id: String(planting.vegetable_id),
          planted_on: planting.planted_on,
          location: planting.location ?? "",
          quantity: planting.quantity !== null && planting.quantity !== undefined
            ? String(planting.quantity)
            : "",
          unit_id: planting.unit_id !== null && planting.unit_id !== undefined
            ? String(planting.unit_id)
            : "",
          expected_harvest_on: planting.expected_harvest_on ?? "",
          status: planting.status,
          notes: planting.notes ?? "",
        }
      : {
          vegetable_id: "",
          planted_on: todayISO(),
          location: "",
          quantity: "",
          unit_id: "",
          expected_harvest_on: "",
          status: "planted",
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
        unit_id: data.unit_id === "" ? null : Number(data.unit_id),
        expected_harvest_on: data.expected_harvest_on === "" ? null : data.expected_harvest_on,
        status: data.status,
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
        errorMessage(err, "Could not save the planting. Check your internet connection and try again."),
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
          <Input id="planted_on" type="date" {...register("planted_on")} />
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
            hint="Optional."
            error={errors.quantity?.message ?? apiFieldErrors.quantity}
          >
            <Input id="quantity" type="number" step="0.25" min="0" inputMode="decimal" {...register("quantity")} />
          </Field>
          <Field label="Unit" htmlFor="unit_id">
            <Select id="unit_id" {...register("unit_id")}>
              <option value="">—</option>
              {(units ?? []).map((unit) => (
                <option key={unit.id} value={String(unit.id)}>
                  {unit.abbreviation}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Expected harvest"
          htmlFor="expected_harvest_on"
          hint="Optional."
          error={errors.expected_harvest_on?.message ?? apiFieldErrors.expected_harvest_on}
        >
          <Input id="expected_harvest_on" type="date" {...register("expected_harvest_on")} />
        </Field>

        <Field
          label="Status"
          htmlFor="status"
          error={errors.status?.message ?? apiFieldErrors.status}
        >
          <Select id="status" {...register("status")}>
            {(["planted", "growing", "harvesting", "finished", "failed"] as PlantingStatus[]).map((status) => (
              <option key={status} value={status}>{STATUS_LABELS[status]}</option>
            ))}
          </Select>
        </Field>

        <Field
          label="Notes"
          htmlFor="notes"
          hint="Required when status is Failed. Optional otherwise."
          error={errors.notes?.message ?? apiFieldErrors.notes}
        >
          <TextArea id="notes" rows={3} {...register("notes")} />
        </Field>

        {formError && (
          <p role="alert" className="text-step-0 text-sili">
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save planting"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
