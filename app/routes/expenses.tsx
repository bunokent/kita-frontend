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
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { IconButton } from "../components/ui/IconButton";
import { Field, Input } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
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
  const pageCount = Math.max(1, Math.ceil((expenses?.length ?? 0) / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedExpenses = (expenses ?? []).slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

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

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(expense: Expense) {
    setEditing(expense);
    setFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Expenses"
        description="Seeds, tools, water, and other garden costs in the expenses column of the ledger."
        actions={
          <Button onClick={openAdd}>
            <Plus size={18} aria-hidden="true" />
            Add expense
          </Button>
        }
      />

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <p className="text-ink-soft">S.Y. {selected?.label ?? "…"}</p>
        {expenses && expenses.length > 0 && (
          <p className="text-ink-soft">
            {expenses.length} {expenses.length === 1 ? "entry" : "entries"}
            <span className="mx-1.5 text-rule" aria-hidden="true">
              ·
            </span>
            Total{" "}
            <span className="font-semibold tabular-nums text-sili">
              −{peso(total)}
            </span>
          </p>
        )}
      </div>

      {isLoading && <LoadingState label="Loading expenses…" rows={4} />}
      {isError && (
        <ErrorAlert>
          Could not load the expenses. Check your internet connection and try
          again.
        </ErrorAlert>
      )}

      {expenses && expenses.length === 0 && (
        <EmptyState
          message="No expenses yet. Add the first one."
          action={
            <Button onClick={openAdd}>
              <Plus size={18} aria-hidden="true" />
              Add expense
            </Button>
          }
        />
      )}

      {expenses && expenses.length > 0 && (
        <section
          aria-label="Expenses ledger"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          <div className="hidden overflow-x-auto lg:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[16%]">
                    Date
                  </th>
                  <th scope="col" className="w-[44%]">
                    Particulars
                  </th>
                  <th scope="col" className="w-[22%] text-right">
                    Amount (₱)
                  </th>
                  <th scope="col" className="w-[18%]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td className="whitespace-nowrap text-ink-soft">
                      {shortDate(expense.expense_date)}
                    </td>
                    <td>
                      <p className="font-medium text-ink">
                        {expense.particulars}
                      </p>
                      {expense.warnings?.map((warning) => (
                        <p
                          key={warning}
                          className="mt-0.5 text-xs leading-snug text-ink-soft"
                        >
                          {warning}
                        </p>
                      ))}
                    </td>
                    <td className="num whitespace-nowrap font-medium text-sili">
                      −{plainAmount(expense.amount)}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label="Edit expense"
                          onClick={() => openEdit(expense)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label="Delete expense"
                          tone="danger"
                          onClick={() => setDeleting(expense)}
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="totals">
                  <td colSpan={2}>Total</td>
                  <td className="num whitespace-nowrap text-sili">
                    −{peso(total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <ul className="divide-y divide-rule lg:hidden">
            {pagedExpenses.map((expense) => (
              <li key={expense.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {expense.particulars}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {shortDate(expense.expense_date)}
                    </p>
                    {expense.warnings?.map((warning) => (
                      <p
                        key={warning}
                        className="mt-1 text-xs leading-relaxed text-ink-soft"
                      >
                        {warning}
                      </p>
                    ))}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <p className="num whitespace-nowrap font-semibold text-sili">
                      −{plainAmount(expense.amount)}
                    </p>
                    <div className="-mr-2 flex items-center">
                      <IconButton
                        label="Edit expense"
                        onClick={() => openEdit(expense)}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label="Delete expense"
                        tone="danger"
                        onClick={() => setDeleting(expense)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 bg-paper/60 px-4 py-3.5 font-semibold">
              <span>Total</span>
              <span className="num whitespace-nowrap text-sili">
                −{peso(total)}
              </span>
            </li>
          </ul>

          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={expenses?.length ?? 0}
            onPageChange={setPage}
          />
        </section>
      )}

      {formOpen && selectedId !== null && (
        <ExpenseFormModal
          key={editing?.id ?? "new"}
          expense={editing}
          schoolYearId={selectedId}
          suggestions={particularsSuggestions}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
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
        errorMessage(
          err,
          "Could not save the expense. Check your internet connection and try again.",
        ),
      );
    }
  }

  const submit = handleSubmit(onSubmit);

  return (
    <Modal title={expense ? "Edit expense" : "Add expense"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Date"
          htmlFor="expense_date"
          error={errors.expense_date?.message ?? apiFieldErrors.expense_date}
        >
          <Input id="expense_date" type="date" {...register("expense_date")} />
        </Field>

        <Field
          label="Particulars"
          htmlFor="particulars"
          error={errors.particulars?.message ?? apiFieldErrors.particulars}
        >
          <Input
            id="particulars"
            list="expense-particulars-suggestions"
            {...register("particulars")}
          />
          <datalist id="expense-particulars-suggestions">
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        <Field
          label="Amount (₱)"
          htmlFor="amount"
          error={errors.amount?.message ?? apiFieldErrors.amount}
        >
          <Input
            id="amount"
            type="number"
            step="0.01"
            min="0"
            inputMode="decimal"
            {...register("amount")}
          />
        </Field>

        {formError && <ErrorAlert>{formError}</ErrorAlert>}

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
