import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useCreateExpense,
  useDeleteExpense,
  useExpenses,
  useUpdateExpense,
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
import type { Expense } from "../types/api";

const expenseSchema = z.object({
  expense_date: z.string().min(1, "Date is required."),
  particulars: z.string().trim().min(1, "Particulars is required."),
  amount: z
    .string()
    .min(1, "Amount is required.")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) > 0, {
      message: "Amount must be more than 0.",
    }),
});

type ExpenseForm = z.infer<typeof expenseSchema>;

export default function ExpensesPage() {
  const { selected, selectedId } = useSchoolYear();
  const { data: expenses, isLoading, isError } = useExpenses(selectedId);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { showToast } = useToast();
  const deleteExpense = useDeleteExpense();

  const total = (expenses ?? []).reduce((sum, expense) => sum + expense.amount, 0);
  const pagedExpenses = (expenses ?? []).slice((page - 1) * pageSize, page * pageSize);

  // Particulars suggests earlier entries, e.g. "Seeds".
  const particularsSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const expense of expenses ?? []) {
      counts.set(expense.particulars, (counts.get(expense.particulars) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [expenses]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-page font-bold">Expenses</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={18} aria-hidden="true" />
          Add expense
        </Button>
      </div>

      <p className="text-step-0 text-ink-soft">
        The EXPENSES column of her sheet. S.Y. {selected?.label ?? "…"}.
      </p>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && (
        <p role="alert" className="text-sili">
          Could not load the expenses. Check your internet connection and try
          again.
        </p>
      )}

      {expenses && expenses.length === 0 && (
        <EmptyState
          message="No expenses yet. Add the first one."
          action={
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={18} aria-hidden="true" />
              Add expense
            </Button>
          }
        />
      )}

      {expenses && expenses.length > 0 && (
        <div className="overflow-x-auto border border-rule bg-surface">
          <table className="ledger">
            <thead>
              <tr>
                <th scope="col" className="w-[16%]">Date</th>
                <th scope="col" className="w-[44%]">Particulars</th>
                <th scope="col" className="w-[22%] text-right">Amount (₱)</th>
                <th scope="col" className="w-[18%]"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {pagedExpenses.map((expense) => (
                <tr key={expense.id}>
                  <td className="whitespace-nowrap">{shortDate(expense.expense_date)}</td>
                  <td>
                    {expense.particulars}
                    {expense.warnings?.map((warning) => (
                      <p key={warning} className="text-step-0 text-ink-soft">
                        {warning}
                      </p>
                    ))}
                  </td>
                  <td className="num whitespace-nowrap text-sili">−{plainAmount(expense.amount)}</td>
                  <td className="whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={() => { setEditing(expense); setFormOpen(true); }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-ink"
                    >
                      <Pencil size={16} aria-hidden="true" />
                      <span className="sr-only">Edit expense</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(expense)}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-sili"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span className="sr-only">Delete expense</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="totals">
                <td colSpan={2}>Total</td>
                <td className="num whitespace-nowrap">−{peso(total)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={expenses?.length ?? 0}
            onPageChange={setPage}
          />
        </div>
      )}

      {formOpen && selectedId !== null && (
        <ExpenseFormModal
          key={editing?.id ?? "new"}
          expense={editing}
          schoolYearId={selectedId}
          suggestions={particularsSuggestions}
          onClose={() => { setFormOpen(false); setEditing(null); }}
          onSaved={() => {
            showToast("Expense saved");
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete the ${peso(deleting.amount)} expense "${deleting.particulars}" on ${longDate(deleting.expense_date)}?`}
          confirmLabel="Delete expense"
          busy={deleteExpense.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteExpense.mutateAsync(deleting.id);
              showToast("Expense deleted");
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

interface ExpenseFormModalProps {
  expense: Expense | null;
  schoolYearId: number;
  suggestions: string[];
  onClose: () => void;
  onSaved: () => void;
}

function ExpenseFormModal({
  expense,
  schoolYearId,
  suggestions,
  onClose,
  onSaved,
}: ExpenseFormModalProps) {
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseForm>({
    resolver: zodResolver(expenseSchema),
    defaultValues: expense
      ? {
          expense_date: expense.expense_date,
          particulars: expense.particulars,
          amount: String(expense.amount),
        }
      : { expense_date: todayISO(), particulars: "", amount: "" },
  });

  async function onSubmit(data: ExpenseForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      const body = {
        school_year_id: schoolYearId,
        expense_date: data.expense_date,
        particulars: data.particulars.trim(),
        amount: Number(data.amount),
      };
      if (expense) {
        await updateExpense.mutateAsync({ id: expense.id, body });
      } else {
        await createExpense.mutateAsync(body);
      }
      onSaved();
    } catch (err) {
      setApiFieldErrors(fieldErrors(err));
      setFormError(
        errorMessage(err, "Could not save the expense. Check your internet connection and try again."),
      );
    }
  }

  const submit = handleSubmit(onSubmit);

  return (
    <Modal title={expense ? "Edit expense" : "Add expense"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Date" htmlFor="expense_date" error={errors.expense_date?.message ?? apiFieldErrors.expense_date}>
          <Input id="expense_date" type="date" {...register("expense_date")} />
        </Field>

        <Field
          label="Particulars"
          htmlFor="particulars"
          error={errors.particulars?.message ?? apiFieldErrors.particulars}
        >
          <Input id="particulars" list="expense-particulars-suggestions" {...register("particulars")} />
          <datalist id="expense-particulars-suggestions">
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
            {isSubmitting ? "Saving…" : "Save expense"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
