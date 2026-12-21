import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useSchoolYear } from "../lib/school-year";
import {
  useCreateSale,
  useDeleteSale,
  usePlantings,
  useSales,
  useUnits,
  useUpdateSale,
  useVegetables,
} from "../hooks";
import {
  currentMonthISO,
  monthLabel,
  peso,
  plainAmount,
  shortDate,
  todayISO,
} from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { IconButton } from "../components/ui/IconButton";
import { Field, Input, Select } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import { Pagination } from "../components/Pagination";
import type { VegetableSale } from "../types/api";

const saleSchema = z.object({
  sale_date: z.string().min(1, "Date is required."),
  vegetable_id: z.string().min(1, "Choose a vegetable."),
  new_vegetable_name: z.string().trim().optional(),
  quantity: z
    .string()
    .min(1, "Quantity is required.")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) > 0, {
      message: "Quantity must be more than 0.",
    }),
  unit_id: z.string().min(1, "Choose a unit."),
  amount: z
    .string()
    .min(1, "Amount is required.")
    .refine((value) => !Number.isNaN(Number(value)) && Number(value) >= 0, {
      message: "Amount must be 0 or more.",
    }),
  purchaser: z.string().trim().min(1, "Purchaser is required."),
});

type SaleForm = z.infer<typeof saleSchema>;

/** The twelve months of the school year, June to May, as YYYY-MM. */
function schoolYearMonths(label: string | undefined): string[] {
  if (!label) {
    return [];
  }
  const startYear = Number(label.split("-")[0]);
  const months: string[] = [];
  for (let i = 0; i < 12; i++) {
    const raw = 6 + i;
    const month = raw > 12 ? raw - 12 : raw;
    const year = raw > 12 ? startYear + 1 : startYear;
    months.push(`${year}-${String(month).padStart(2, "0")}`);
  }
  return months;
}

export default function SalesPage() {
  const { selected, selectedId } = useSchoolYear();
  const months = useMemo(() => schoolYearMonths(selected?.label), [selected]);

  const [month, setMonth] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  useEffect(() => {
    const current = currentMonthISO();
    setMonth(months.includes(current) ? current : (months[0] ?? null));
  }, [months]);
  useEffect(() => setPage(1), [month, selectedId]);

  const { data: sales, isLoading, isError } = useSales(selectedId, month);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VegetableSale | null>(null);
  const [deleting, setDeleting] = useState<VegetableSale | null>(null);
  const { showToast } = useToast();

  const deleteSale = useDeleteSale();

  const total = (sales ?? []).reduce((sum, sale) => sum + sale.amount, 0);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil((sales?.length ?? 0) / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedSales = (sales ?? []).slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  const emptyMessage = month
    ? `No sales in ${monthLabel(month)} yet. Add the first sale.`
    : `No sales in S.Y. ${selected?.label ?? ""} yet. Add the first sale.`;

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(sale: VegetableSale) {
    setEditing(sale);
    setFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Sales"
        description={`Vegetable sales for S.Y. ${selected?.label ?? "…"}. A sale can only use a vegetable whose planting is harvesting.`}
        actions={
          <Button onClick={openAdd}>
            <Plus size={18} aria-hidden="true" />
            Add sale
          </Button>
        }
      />

      <div className="flex flex-col gap-3 rounded-sheet border border-rule bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-3 text-sm">
          <span className="font-medium text-ink-soft">Month</span>
          <span className="block w-52">
            <Select
              value={month ?? ""}
              onChange={(event) => setMonth(event.target.value || null)}
              className="min-h-10"
            >
              <option value="">All</option>
              {months.map((value) => (
                <option key={value} value={value}>
                  {monthLabel(value)}
                </option>
              ))}
            </Select>
          </span>
        </label>
        {sales && (
          <p className="text-sm text-ink-soft">
            {sales.length} {sales.length === 1 ? "sale" : "sales"}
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

      {isLoading && <LoadingState label="Loading sales…" rows={5} />}
      {isError && (
        <ErrorAlert>
          Could not load the sales. Check your internet connection and try
          again.
        </ErrorAlert>
      )}

      {sales && sales.length === 0 && (
        <EmptyState
          message={emptyMessage}
          action={
            <Button onClick={openAdd}>
              <Plus size={18} aria-hidden="true" />
              Add sale
            </Button>
          }
        />
      )}

      {sales && sales.length > 0 && (
        <section
          aria-label="Sales ledger"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          {/* Desktop: the columnar pad */}
          <div className="hidden overflow-x-auto xl:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[12%]">
                    Date
                  </th>
                  <th scope="col" className="w-[20%]">
                    Vegetable
                  </th>
                  <th scope="col" className="w-[14%] text-right">
                    Quantity
                  </th>
                  <th scope="col" className="w-[16%] text-right">
                    Amount (₱)
                  </th>
                  <th scope="col" className="w-[21%]">
                    Purchaser
                  </th>
                  <th scope="col" className="w-[17%]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedSales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="whitespace-nowrap text-ink-soft">
                      {shortDate(sale.sale_date)}
                    </td>
                    <td>
                      <p className="font-medium text-ink">
                        {sale.vegetable_name}
                      </p>
                      {sale.warnings?.map((warning) => (
                        <p
                          key={warning}
                          className="mt-0.5 text-xs leading-snug text-ink-soft"
                        >
                          {warning}
                        </p>
                      ))}
                    </td>
                    <td className="num whitespace-nowrap">
                      {sale.quantity} {sale.unit_abbreviation}
                    </td>
                    <td className="num whitespace-nowrap font-medium text-pechay">
                      {plainAmount(sale.amount)}
                    </td>
                    <td className="truncate">{sale.purchaser}</td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label="Edit sale"
                          onClick={() => openEdit(sale)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label="Delete sale"
                          tone="danger"
                          onClick={() => setDeleting(sale)}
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
                  <td>Total</td>
                  <td />
                  <td />
                  <td className="num whitespace-nowrap text-pechay">
                    {peso(total)}
                  </td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Phones and tablets: each row becomes a compact ledger line */}
          <ul className="divide-y divide-rule xl:hidden">
            {pagedSales.map((sale) => (
              <li key={sale.id} className="px-4 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {sale.vegetable_name}
                      <span className="font-normal text-ink-soft">
                        {" "}
                        · {sale.quantity} {sale.unit_abbreviation}
                      </span>
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {shortDate(sale.sale_date)} · {sale.purchaser}
                    </p>
                    {sale.warnings?.map((warning) => (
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
                      {plainAmount(sale.amount)}
                    </p>
                    <div className="-mr-2 flex items-center">
                      <IconButton
                        label="Edit sale"
                        onClick={() => openEdit(sale)}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </IconButton>
                      <IconButton
                        label="Delete sale"
                        tone="danger"
                        onClick={() => setDeleting(sale)}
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
            total={sales?.length ?? 0}
            onPageChange={setPage}
          />
        </section>
      )}

      {formOpen && selectedId !== null && (
        <SaleFormModal
          key={editing?.id ?? "new"}
          sale={editing}
          schoolYearId={selectedId}
          onClose={() => {
            setFormOpen(false);
            setEditing(null);
          }}
          onSaved={(message) => {
            showToast(message);
            setFormOpen(false);
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete the ${peso(deleting.amount)} sale of ${deleting.vegetable_name} to ${deleting.purchaser} on ${shortDate(deleting.sale_date)}?`}
          confirmLabel="Delete sale"
          busy={deleteSale.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteSale.mutateAsync(deleting.id);
              showToast("Sale deleted");
              setDeleting(null);
            } catch {
              setDeleting(null);
            }
          }}
        />
      )}
    </div>
  );
}

interface SaleFormModalProps {
  sale: VegetableSale | null;
  schoolYearId: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function SaleFormModal({
  sale,
  schoolYearId,
  onClose,
  onSaved,
}: SaleFormModalProps) {
  const { data: vegetables } = useVegetables();
  const { data: harvestingPlantings } = usePlantings(schoolYearId, "harvesting");
  const { data: units } = useUnits();
  const { data: allSales } = useSales(schoolYearId, null);
  const createSale = useCreateSale();
  const updateSale = useUpdateSale();

  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});

  const kgUnit = units?.find((unit) => unit.abbreviation === "kg");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SaleForm>({
    resolver: zodResolver(saleSchema),
    defaultValues: sale
      ? {
          sale_date: sale.sale_date,
          vegetable_id: String(sale.vegetable_id),
          new_vegetable_name: "",
          quantity: String(sale.quantity),
          unit_id: String(sale.unit_id),
          amount: String(sale.amount),
          purchaser: sale.purchaser,
        }
      : {
          sale_date: todayISO(),
          vegetable_id: "",
          new_vegetable_name: "",
          quantity: "",
          unit_id: kgUnit ? String(kgUnit.id) : "",
          amount: "",
          purchaser: "",
        },
  });

  // Units arrive asynchronously. Once kg is known, make it the form's real
  // value too — not just the option the browser happens to display first.
  useEffect(() => {
    if (!sale && kgUnit && !getValues("unit_id")) {
      setValue("unit_id", String(kgUnit.id));
    }
  }, [sale, kgUnit, getValues, setValue]);

  const harvestingVegetableIds = new Set(
    (harvestingPlantings ?? []).map((planting) => planting.vegetable_id),
  );
  const harvestingVegetables = (vegetables ?? []).filter((vegetable) =>
    harvestingVegetableIds.has(vegetable.id),
  );
  const quantity = watch("quantity");
  const amount = watch("amount");
  const unitId = watch("unit_id");

  // Purchaser suggestions from past purchasers, "Canteen" first.
  const purchaserSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of allSales ?? []) {
      counts.set(row.purchaser, (counts.get(row.purchaser) ?? 0) + 1);
    }
    const byFrequency = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .filter((name) => name !== "Canteen");
    return ["Canteen", ...byFrequency];
  }, [allSales]);

  // Display-only per-unit price, e.g. "≈ ₱40.00 per kg".
  const unitPrice = useMemo(() => {
    const qty = Number(quantity);
    const amt = Number(amount);
    if (!quantity || !amount || Number.isNaN(qty) || Number.isNaN(amt) || qty <= 0) {
      return null;
    }
    const unit = units?.find((u) => String(u.id) === unitId);
    return `≈ ${peso(amt / qty)} per ${unit?.abbreviation ?? "unit"}`;
  }, [quantity, amount, unitId, units]);

  async function onSubmit(data: SaleForm, keepOpen: boolean) {
    setFormError(null);
    setApiFieldErrors({});

    const vegetableId = Number(data.vegetable_id);

    try {
      const body = {
        school_year_id: schoolYearId,
        sale_date: data.sale_date,
        vegetable_id: vegetableId,
        quantity: Number(data.quantity),
        unit_id: Number(data.unit_id),
        amount: Number(data.amount),
        purchaser: data.purchaser.trim(),
      };
      if (sale) {
        await updateSale.mutateAsync({ id: sale.id, body });
      } else {
        await createSale.mutateAsync(body);
      }

      if (keepOpen) {
        // Keep the date and clear the rest: she enters many sales from one day.
        reset({
          sale_date: data.sale_date,
          vegetable_id: "",
          new_vegetable_name: "",
          quantity: "",
          unit_id: kgUnit ? String(kgUnit.id) : "",
          amount: "",
          purchaser: "",
        });
      } else {
        onSaved("Sale saved");
      }
    } catch (err) {
      setApiFieldErrors(fieldErrors(err));
      setFormError(
        errorMessage(
          err,
          "Could not save the sale. Check your internet connection and try again.",
        ),
      );
    }
  }

  const submit = handleSubmit((data) => onSubmit(data, false));
  const submitAndAnother = handleSubmit((data) => onSubmit(data, true));

  return (
    <Modal title={sale ? "Edit sale" : "Add sale"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field
          label="Date"
          htmlFor="sale_date"
          error={errors.sale_date?.message ?? apiFieldErrors.sale_date}
        >
          <Input id="sale_date" type="date" {...register("sale_date")} />
        </Field>

        <Field
          label="Vegetable"
          htmlFor="vegetable_id"
          error={errors.vegetable_id?.message ?? apiFieldErrors.vegetable_id}
        >
          <Select id="vegetable_id" {...register("vegetable_id")}>
            <option value="">Choose harvesting vegetable…</option>
            {harvestingVegetables.map((vegetable) => (
              <option key={vegetable.id} value={String(vegetable.id)}>
                {vegetable.name}
              </option>
            ))}
          </Select>
          {harvestingVegetables.length === 0 && (
            <p className="text-xs leading-relaxed text-ink-soft">
              No plantings are currently harvesting. Move a planting to
              Harvesting first.
            </p>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            label="Quantity"
            htmlFor="quantity"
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
          <Field
            label="Unit"
            htmlFor="unit_id"
            error={errors.unit_id?.message ?? apiFieldErrors.unit_id}
          >
            <Select id="unit_id" {...register("unit_id")}>
              {(units ?? []).map((unit) => (
                <option key={unit.id} value={String(unit.id)}>
                  {unit.abbreviation}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field
          label="Amount (the amount paid)"
          htmlFor="amount"
          error={errors.amount?.message ?? apiFieldErrors.amount}
          hint={unitPrice ?? undefined}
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

        <Field
          label="Purchaser"
          htmlFor="purchaser"
          error={errors.purchaser?.message ?? apiFieldErrors.purchaser}
        >
          <Input
            id="purchaser"
            list="purchaser-suggestions"
            {...register("purchaser")}
          />
          <datalist id="purchaser-suggestions">
            {purchaserSuggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </Field>

        {formError && <ErrorAlert>{formError}</ErrorAlert>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {!sale && (
            <Button
              variant="outline"
              onClick={submitAndAnother}
              disabled={isSubmitting}
            >
              Save and add another
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Save sale"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
