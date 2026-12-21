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
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { IconButton } from "../components/ui/IconButton";
import { Field, Input } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { Badge } from "../components/ui/Badge";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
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

  const pageCount = Math.max(1, Math.ceil((years?.length ?? 0) / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedYears = (years ?? []).slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  async function activate(year: SchoolYear) {
    try {
      await activateYear.mutateAsync(year.id);
      showToast(`S.Y. ${year.label} is now active`);
    } catch {
      // The API error remains visible through the global state.
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="School years"
        description="Each school year keeps its own beginning balance and records. Only one year can be active at a time."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={18} aria-hidden="true" />
            Add year
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading school years…" rows={4} />}
      {isError && <ErrorAlert>Could not load school years.</ErrorAlert>}

      {years && years.length === 0 && (
        <EmptyState
          message="No school years yet. Add the first year to open its ledger."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={18} aria-hidden="true" />
              Add year
            </Button>
          }
        />
      )}

      {years && years.length > 0 && (
        <section
          aria-label="School years"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          <div className="hidden overflow-x-auto lg:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[26%]">
                    School year
                  </th>
                  <th scope="col" className="w-[26%] text-right">
                    Beginning balance
                  </th>
                  <th scope="col" className="w-[18%]">
                    Status
                  </th>
                  <th scope="col" className="w-[30%]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedYears.map((year) => (
                  <tr key={year.id}>
                    <td className="font-medium text-ink">
                      S.Y. {year.label}
                    </td>
                    <td className="num whitespace-nowrap">
                      {peso(year.beginning_balance)}
                    </td>
                    <td>
                      {year.is_active ? (
                        <Badge tone="pechay">Active</Badge>
                      ) : (
                        <Badge tone="neutral">Not active</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {!year.is_active && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={activateYear.isPending}
                            onClick={() => activate(year)}
                          >
                            Make active
                          </Button>
                        )}
                        <IconButton
                          label={`Edit S.Y. ${year.label}`}
                          onClick={() => setEditing(year)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-rule lg:hidden">
            {pagedYears.map((year) => (
              <li key={year.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="font-medium leading-snug text-ink">
                        S.Y. {year.label}
                      </p>
                      {year.is_active ? (
                        <Badge tone="pechay">Active</Badge>
                      ) : (
                        <Badge tone="neutral">Not active</Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">
                      Beginning balance{" "}
                      <span className="font-medium tabular-nums text-ink">
                        {peso(year.beginning_balance)}
                      </span>
                    </p>
                  </div>
                  <IconButton
                    label={`Edit S.Y. ${year.label}`}
                    onClick={() => setEditing(year)}
                    className="-mr-2 -mt-1"
                  >
                    <Pencil size={17} aria-hidden="true" />
                  </IconButton>
                </div>
                {!year.is_active && (
                  <div className="mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={activateYear.isPending}
                      onClick={() => activate(year)}
                    >
                      Make active
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>

          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={years.length}
            onPageChange={setPage}
          />
        </section>
      )}

      {addOpen && (
        <YearModal
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            showToast("School year added");
            setAddOpen(false);
          }}
        />
      )}
      {editing && (
        <YearModal
          year={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            showToast("School year updated");
            setEditing(null);
          }}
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
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<YearForm>({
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
        await updateYear.mutateAsync({
          id: year.id,
          beginningBalance: Number(data.beginning_balance),
        });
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
          <Input
            id="year_label"
            placeholder="2027-2028"
            disabled={Boolean(year)}
            {...register("label")}
          />
        </Field>
        <Field
          label="Beginning balance (₱)"
          htmlFor="beginning_balance"
          hint="Enter the BEG.BALANCE carried into this school year."
          error={
            errors.beginning_balance?.message ??
            apiFieldErrors.beginning_balance
          }
        >
          <Input
            id="beginning_balance"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            {...register("beginning_balance")}
          />
        </Field>
        {formError && <ErrorAlert>{formError}</ErrorAlert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save year"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
