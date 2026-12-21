import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus } from "lucide-react";
import {
  useActivateSchoolYear,
  useCreateSchoolYear,
  useSchoolYearsQuery,
  useUpdateSchoolYear,
} from "../hooks";
import { peso } from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { Badge } from "../components/ui/Badge";
import { Pagination } from "../components/Pagination";
import type { SchoolYear } from "../types/api";

const yearSchema = z.object({
  label: z.string().trim().regex(/^\d{4}-\d{4}$/, "Use a label like 2027-2028."),
  beginning_balance: z
    .string()
    .min(1, "Beginning balance is required.")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) >= 0, {
      message: "Beginning balance must be 0 or more.",
    }),
});

type YearForm = z.infer<typeof yearSchema>;

export default function SchoolYearsPage() {
  const { data: years, isLoading, isError } = useSchoolYearsQuery();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolYear | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { showToast } = useToast();
  const activateYear = useActivateSchoolYear();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-step-0 text-ink-soft">Ledger</p>
          <h1 className="font-display text-page font-bold">School years</h1>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus size={18} aria-hidden="true" />
          Add year
        </Button>
      </div>

      <p className="max-w-2xl text-ink-soft">
        Each school year keeps its own beginning balance and records. Only one
        year can be active at a time.
      </p>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && <p role="alert" className="text-sili">Could not load school years.</p>}

      {years && (
        <div className="overflow-x-auto border border-rule bg-surface">
          <table className="ledger">
            <thead>
              <tr>
                <th>School year</th>
                <th className="text-right">Beginning balance</th>
                <th>Status</th>
                <th><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {(years ?? []).slice((page - 1) * pageSize, page * pageSize).map((year) => (
                <tr key={year.id}>
                  <td className="font-medium">S.Y. {year.label}</td>
                  <td className="num">{peso(year.beginning_balance)}</td>
                  <td>
                    {year.is_active
                      ? <Badge tone="pechay">Active</Badge>
                      : <span className="text-step-0 text-ink-soft">Not active</span>}
                  </td>
                  <td className="whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => setEditing(year)}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-ink"
                      aria-label={`Edit S.Y. ${year.label}`}
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    {!year.is_active && (
                      <Button
                        variant="outline"
                        className="ml-2"
                        disabled={activateYear.isPending}
                        onClick={async () => {
                          try {
                            await activateYear.mutateAsync(year.id);
                            showToast(`S.Y. ${year.label} is now active`);
                          } catch {
                            // The API error remains visible through the global state.
                          }
                        }}
                      >
                        Make active
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={years?.length ?? 0}
            onPageChange={setPage}
          />
        </div>
      )}

      {addOpen && (
        <YearModal
          onClose={() => setAddOpen(false)}
          onSaved={() => { showToast("School year added"); setAddOpen(false); }}
        />
      )}
      {editing && (
        <YearModal
          year={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { showToast("School year updated"); setEditing(null); }}
        />
      )}
    </div>
  );
}

function YearModal({
  year,
  onClose,
  onSaved,
}: {
  year?: SchoolYear;
  onClose: () => void;
  onSaved: () => void;
}) {
  const createYear = useCreateSchoolYear();
  const updateYear = useUpdateSchoolYear();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<YearForm>({
    resolver: zodResolver(yearSchema),
    defaultValues: year
      ? { label: year.label, beginning_balance: String(year.beginning_balance) }
      : { label: "", beginning_balance: "" },
  });

  async function onSubmit(data: YearForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      if (year) {
        await updateYear.mutateAsync({ id: year.id, beginningBalance: Number(data.beginning_balance) });
      } else {
        await createYear.mutateAsync({
          label: data.label,
          beginning_balance: Number(data.beginning_balance),
        });
      }
      onSaved();
    } catch (error) {
      setApiFieldErrors(fieldErrors(error));
      setFormError(errorMessage(error, "Could not save the school year."));
    }
  }

  return (
    <Modal title={year ? "Edit school year" : "Add school year"} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field
          label="School year"
          htmlFor="year_label"
          hint="Use the form 2027-2028."
          error={errors.label?.message ?? apiFieldErrors.label}
        >
          <Input id="year_label" placeholder="2027-2028" disabled={Boolean(year)} {...register("label")} />
        </Field>
        <Field
          label="Beginning balance (₱)"
          htmlFor="beginning_balance"
          hint="Enter the BEG.BALANCE carried into this school year."
          error={errors.beginning_balance?.message ?? apiFieldErrors.beginning_balance}
        >
          <Input id="beginning_balance" type="number" step="0.01" min="0" inputMode="decimal" {...register("beginning_balance")} />
        </Field>
        {formError && <p role="alert" className="text-step-0 text-sili">{formError}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save year"}</Button>
        </div>
      </form>
    </Modal>
  );
}
