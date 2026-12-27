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
  const pageCount = Math.max(1, Math.ceil((incomes?.length ?? 0) / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedIncomes = (incomes ?? []).slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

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

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(income: OtherIncome) {
    setEditing(income);
    setFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Other income"
        description="Prize, bank interest, donation, or anything in the income column that is not a vegetable sale."
        actions={
          <Button onClick={openAdd}>
            <Plus size={18} aria-hidden="true" />
            Add income
          </Button>
        }
      />

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <p className="text-ink-soft">S.Y. {selected?.label ?? "…"}</p>
        {incomes && incomes.length > 0 && (
          <p className="text-ink-soft">
            {incomes.length} {incomes.length === 1 ? "entry" : "entries"}
            <span className="mx-1.5 text-rule" aria-hidden="true">
              ·
            </span>
            Total{" "}
            <span className="font-semibold tabular-nums text-pechay">
              {peso(total)}
            </span>
          </p>
        )}
      </div>

      {isLoading && <LoadingState label="Loading other income…" rows={4} />}
      {isError && (
        <ErrorAlert>
          Could not load the income entries. Check your internet connection and
          try again.
        </ErrorAlert>
      )}

      {incomes && incomes.length === 0 && (
        <EmptyState
          message="No other income yet. Add the first one."
          action={
            <Button onClick={openAdd}>
              <Plus size={18} aria-hidden="true" />
              Add income
            </Button>
          }
        />
      )}

      {incomes && incomes.length > 0 && (
        <section
          aria-label="Other income ledger"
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
                {pagedIncomes.map((income) => (
                  <tr key={income.id}>
                    <td className="whitespace-nowrap text-ink-soft">
                      {shortDate(income.income_date)}
                    </td>
                    <td>
                      <p className="font-medium text-ink">
                        {income.particulars}
                      </p>
                      {income.warnings?.map((warning) => (
                        <p
                          key={warning}
                          className="mt-0.5 text-xs leading-snug text-ink-soft"
                        >
                          {warning}
                        </p>
                      ))}
                    </td>
                    <td className="num font-medium text-pechay">
                      {plainAmount(income.amount)}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label="Edit income entry"
                          onClick={() => openEdit(income)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label="Delete income entry"
                          tone="danger"
                          onClick={() => setDeleting(income)}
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
                  <td className="num whitespace-nowrap text-pechay">
                    {peso(total)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <ul className="divide-y divide-rule lg:hidden">
            {pagedIncomes.map((income) => (
              <li key={income.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {income.particulars}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {shortDate(income.income_date)}
                    </p>
                    {income.warnings?.map((warning) => (
                      <p
                        key={warning}
                        className="mt-1 text-xs leading-relaxed text-ink-soft"
                      >
                        {warning}
                      </p>
                    ))}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <p className="num whitespace-nowrap font-semibold text-pechay">
                      {plainAmount(income.amount)}
                    </p>
                    <div className="-mr-2 flex items-center">
                      <IconButton
                        label="Edit income entry"
                        onClick={() => openEdit(income)}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label="Delete income entry"
                        tone="danger"
                        onClick={() => setDeleting(income)}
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
              <span className="num whitespace-nowrap text-pechay">
                {peso(total)}
              </span>
            </li>
          </ul>

          <Pagination
            page={safePage}
            pageSize={pageSize}
            total={incomes?.length ?? 0}
            onPageChange={setPage}
          />
        </section>
      )}

      {formOpen && selectedId !== null && (
        <IncomeFormModal
          key={editing?.id ?? "new"}
          income={editing}
          schoolYearId={selectedId}
          suggestions={particularsSuggestions}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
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
        errorMessage(
          err,
          "Could not save the income. Check your internet connection and try again.",
        ),
      );
    }
  }

  const submit = handleSubmit(onSubmit);

  return (
    <Modal title={income ? "Edit income" : "Add income"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Date"
          htmlFor="income_date"
          error={errors.income_date?.message ?? apiFieldErrors.income_date}
        >
          <Input id="income_date" type="date" {...register("income_date")} />
        </Field>

        <Field
          label="Particulars"
          htmlFor="particulars"
          error={errors.particulars?.message ?? apiFieldErrors.particulars}
        >
          <Input
            id="particulars"
            list="particulars-suggestions"
            {...register("particulars")}
          />
          <datalist id="particulars-suggestions">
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
            {isSubmitting ? "Saving…" : "Save income"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
