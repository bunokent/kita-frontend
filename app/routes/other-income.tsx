import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useCreateOtherIncome,
  useDeleteOtherIncome,
  useOtherIncomes,
  useUpdateOtherIncome,
} from "../hooks";
import { longDate, peso, plainAmount, shortDate, todayISO } from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { Pagination } from "../components/Pagination";
import type { OtherIncome } from "../types/api";

const incomeSchema = z.object({
  income_date: z.string().min(1, "Date is required."),
  particulars: z.string().trim().min(1, "Particulars is required."),
  amount: z
    .string()
    .min(1, "Amount is required.")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) > 0, {
      message: "Amount must be more than 0.",
    }),
});

type IncomeForm = z.infer<typeof incomeSchema>;

export default function OtherIncomePage() {
  const { selected, selectedId } = useSchoolYear();
  const { data: incomes, isLoading, isError } = useOtherIncomes(selectedId);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OtherIncome | null>(null);
  const [deleting, setDeleting] = useState<OtherIncome | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { showToast } = useToast();
  const deleteIncome = useDeleteOtherIncome();

  const total = (incomes ?? []).reduce((sum, income) => sum + income.amount, 0);
  const pagedIncomes = (incomes ?? []).slice((page - 1) * pageSize, page * pageSize);

  // Particulars suggests earlier entries, e.g. "Bank interest".
  const particularsSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const income of incomes ?? []) {
      counts.set(income.particulars, (counts.get(income.particulars) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [incomes]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-page font-bold">Other income</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={18} aria-hidden="true" />
          Add income
        </Button>
      </div>

      <p className="text-step-0 text-ink-soft">
        Prize, bank interest, donation — anything in the INCOME column that is
        not a vegetable sale. S.Y. {selected?.label ?? "…"}.
      </p>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && (
        <p role="alert" className="text-sili">
          Could not load the income entries. Check your internet connection and
          try again.
        </p>
      )}

      {incomes && incomes.length === 0 && (
        <EmptyState
          message="No other income yet. Add the first one."
          action={
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={18} aria-hidden="true" />
              Add income
            </Button>
          }
        />
      )}

      {incomes && incomes.length > 0 && (
        <div className="overflow-x-auto border border-rule bg-surface">
          <table className="ledger">
            <thead>
              <tr>
                <th scope="col" className="w-[16%]">Date</th>
                <th scope="col" className="w-[46%]">Particulars</th>
                <th scope="col" className="w-[22%] text-right">Amount (₱)</th>
                <th scope="col" className="w-[16%]"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pagedIncomes.map((income) => (
                <tr key={income.id}>
                  <td className="whitespace-nowrap">{shortDate(income.income_date)}</td>
                  <td>
                    {income.particulars}
                    {income.warnings?.map((warning) => (
                      <p key={warning} className="text-step-0 text-ink-soft">
                        {warning}
                      </p>
                    ))}
                  </td>
                  <td className="num">{plainAmount(income.amount)}</td>
                  <td className="whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => { setEditing(income); setFormOpen(true); }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-ink"
                    >
                      <Pencil size={16} aria-hidden="true" />
                      <span className="sr-only">Edit income entry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(income)}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-sili"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span className="sr-only">Delete income entry</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="totals">
                <td colSpan={2}>Total</td>
                <td className="num">{peso(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={incomes?.length ?? 0}
            onPageChange={setPage}
          />
        </div>
      )}

      {formOpen && selectedId !== null && (
        <IncomeFormModal
          key={editing?.id ?? "new"}
          income={editing}
          schoolYearId={selectedId}
          suggestions={particularsSuggestions}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSaved={() => {
            showToast("Income saved");
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete the ${peso(deleting.amount)} income "${deleting.particulars}" on ${longDate(deleting.income_date)}?`}
          confirmLabel="Delete income"
          busy={deleteIncome.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteIncome.mutateAsync(deleting.id);
              showToast("Income deleted");
            } catch {
              // The dialog closes either way; a failed delete stays on screen.
            }
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

interface IncomeFormModalProps {
  income: OtherIncome | null;
  schoolYearId: number;
  suggestions: string[];
  onClose: () => void;
  onSaved: () => void;
}

function IncomeFormModal({
  income,
  schoolYearId,
  suggestions,
  onClose,
  onSaved,
}: IncomeFormModalProps) {
  const createIncome = useCreateOtherIncome();
  const updateIncome = useUpdateOtherIncome();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<IncomeForm>({
    resolver: zodResolver(incomeSchema),
    defaultValues: income
      ? {
          income_date: income.income_date,
          particulars: income.particulars,
          amount: String(income.amount),
        }
      : { income_date: todayISO(), particulars: "", amount: "" },
  });

  async function onSubmit(data: IncomeForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      const body = {
        school_year_id: schoolYearId,
        income_date: data.income_date,
        particulars: data.particulars.trim(),
        amount: Number(data.amount),
      };
      if (income) {
        await updateIncome.mutateAsync({ id: income.id, body });
      } else {
        await createIncome.mutateAsync(body);
      }
      onSaved();
    } catch (err) {
      setApiFieldErrors(fieldErrors(err));
      setFormError(
        errorMessage(err, "Could not save the income. Check your internet connection and try again."),
      );
    }
  }

  const submit = handleSubmit(onSubmit);

  return (
    <Modal title={income ? "Edit income" : "Add income"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Date" htmlFor="income_date" error={errors.income_date?.message ?? apiFieldErrors.income_date}>
          <Input id="income_date" type="date" {...register("income_date")} />
        </Field>

        <Field
          label="Particulars"
          htmlFor="particulars"
          error={errors.particulars?.message ?? apiFieldErrors.particulars}
        >
          <Input id="particulars" list="particulars-suggestions" {...register("particulars")} />
          <datalist id="particulars-suggestions">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        <Field label="Amount (₱)" htmlFor="amount" error={errors.amount?.message ?? apiFieldErrors.amount}>
          <Input id="amount" type="number" step="0.01" min="0" inputMode="decimal" {...register("amount")} />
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
            {isSubmitting ? "Saving…" : "Save income"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
