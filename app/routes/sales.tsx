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
import { currentMonthISO, monthLabel, peso, plainAmount, shortDate, todayISO } from "../lib/format";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { Button } from "../components/ui/Button";
import { Field, Input, Select } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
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
  const { data: allSales } = useSales(selectedId, null);
  const { data: vegetables } = useVegetables();
  const { data: units } = useUnits();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<VegetableSale | null>(null);
  const [deleting, setDeleting] = useState<VegetableSale | null>(null);
  const { showToast } = useToast();

  const createSale = useCreateSale();
  const updateSale = useUpdateSale();
  const deleteSale = useDeleteSale();

  const total = (sales ?? []).reduce((sum, sale) => sum + sale.amount, 0);
  const pageSize = 10;
  const pagedSales = (sales ?? []).slice((page - 1) * pageSize, page * pageSize);

  const purchaserSuggestions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sale of allSales ?? []) {
      counts.set(sale.purchaser, (counts.get(sale.purchaser) ?? 0) + 1);
    }
    const byFrequency = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name)
      .filter((name) => name !== "Canteen");
    return ["Canteen", ...byFrequency];
  }, [allSales]);

  const emptyMessage = month
    ? `No sales in ${monthLabel(month)} yet. Add the first sale.`
    : `No sales in S.Y. ${selected?.label ?? ""} yet. Add the first sale.`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-page font-bold">Sales</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
          <Plus size={18} aria-hidden="true" />
          Add sale
        </Button>
      </div>

      <label className="flex w-fit items-center gap-2 text-step-0">
        <span className="text-ink-soft">Month</span>
        <select
          value={month ?? ""}
          onChange={(event) => setMonth(event.target.value || null)}
          className="min-h-10 rounded-sm border border-rule bg-surface px-2 text-body text-ink"
        >
          <option value="">All</option>
          {months.map((value) => (
            <option key={value} value={value}>
              {monthLabel(value)}
            </option>
          ))}
        </select>
      </label>

      {isLoading && <p className="text-ink-soft">Loading…</p>}
      {isError && (
        <p role="alert" className="text-sili">
          Could not load the sales. Check your internet connection and try
          again.
        </p>
      )}

      {sales && sales.length === 0 && (
        <EmptyState
          message={emptyMessage}
          action={
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
              <Plus size={18} aria-hidden="true" />
              Add sale
            </Button>
          }
        />
      )}

      {sales && sales.length > 0 && (
        <>
          {/* Desktop: the columnar pad */}
          <div className="hidden overflow-x-auto border border-rule bg-surface sm:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[12%]">Date</th>
                  <th scope="col" className="w-[19%]">Vegetable</th>
                  <th scope="col" className="w-[15%] pr-6 text-right">Quantity</th>
                  <th scope="col" className="w-[18%] pr-6 text-right">Amount (₱)</th>
                  <th scope="col" className="w-[22%]">Purchaser</th>
                  <th scope="col" className="w-[14%]"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {pagedSales.map((sale) => (
                  <tr key={sale.id} className="group">
                    <td className="whitespace-nowrap">{shortDate(sale.sale_date)}</td>
                    <td>
                      {sale.vegetable_name}
                      {sale.warnings?.map((warning) => (
                        <p key={warning} className="text-step-0 text-ink-soft">
                          {warning}
                        </p>
                      ))}
                    </td>
                    <td className="num pr-6 whitespace-nowrap">
                      {sale.quantity} {sale.unit_abbreviation}
                    </td>
                    <td className="num pr-6 whitespace-nowrap">{plainAmount(sale.amount)}</td>
                    <td className="truncate">{sale.purchaser}</td>
                    <td className="whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => { setEditing(sale); setFormOpen(true); }}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-ink"
                      >
                        <Pencil size={16} aria-hidden="true" />
                        <span className="sr-only">Edit sale</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleting(sale)}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center text-ink-soft hover:text-sili"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        <span className="sr-only">Delete sale</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="totals">
                  <td className="font-semibold">Total</td>
                  <td />
                  <td />
                  <td className="num pr-6 whitespace-nowrap font-semibold">{peso(total)}</td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Phones: each row becomes a two-line block */}
          <ul className="sm:hidden">
            {pagedSales.map((sale) => (
              <li key={sale.id} className="border-b border-rule py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">
                    {sale.vegetable_name}
                    <span className="text-ink-soft">
                      {" "}
                      · {sale.quantity} {sale.unit_abbreviation}
                    </span>
                  </p>
                  <p className="num whitespace-nowrap">{plainAmount(sale.amount)}</p>
                </div>
                <div className="mt-0.5 flex items-baseline justify-between gap-3 text-step-0 text-ink-soft">
                  <p>
                    {shortDate(sale.sale_date)} · {sale.purchaser}
                  </p>
                  <p className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => { setEditing(sale); setFormOpen(true); }}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center"
                    >
                      <Pencil size={16} aria-hidden="true" />
                      <span className="sr-only">Edit sale</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(sale)}
                      className="inline-flex min-h-10 min-w-10 items-center justify-center"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      <span className="sr-only">Delete sale</span>
                    </button>
                  </p>
                </div>
                {sale.warnings?.map((warning) => (
                  <p key={warning} className="mt-1 text-step-0 text-ink-soft">
                    {warning}
                  </p>
                ))}
              </li>
            ))}
            <li className="flex items-baseline justify-between gap-3 pt-3 font-semibold">
              <p>Total</p>
              <p className="num">{peso(total)}</p>
            </li>
          </ul>
          <Pagination
            page={page}
            pageSize={pageSize}
            total={sales?.length ?? 0}
            onPageChange={setPage}
          />
        </>
      )}

      {formOpen && selectedId !== null && (
        <SaleFormModal
          key={editing?.id ?? "new"}
          sale={editing}
          schoolYearId={selectedId}
          onClose={() => { setFormOpen(false); setEditing(null); }}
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
        errorMessage(err, "Could not save the sale. Check your internet connection and try again."),
      );
    }
  }

  const submit = handleSubmit((data) => onSubmit(data, false));
  const submitAndAnother = handleSubmit((data) => onSubmit(data, true));

  return (
    <Modal title={sale ? "Edit sale" : "Add sale"} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Date" htmlFor="sale_date" error={errors.sale_date?.message ?? apiFieldErrors.sale_date}>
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
            <p className="text-step-0 text-ink-soft">
              No plantings are currently harvesting. Move a planting to Harvesting first.
            </p>
          )}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Quantity" htmlFor="quantity" error={errors.quantity?.message ?? apiFieldErrors.quantity}>
            <Input id="quantity" type="number" step="0.25" min="0" inputMode="decimal" {...register("quantity")} />
          </Field>
          <Field label="Unit" htmlFor="unit_id" error={errors.unit_id?.message ?? apiFieldErrors.unit_id}>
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
          <Input id="amount" type="number" step="0.01" min="0" inputMode="decimal" {...register("amount")} />
        </Field>

        <Field label="Purchaser" htmlFor="purchaser" error={errors.purchaser?.message ?? apiFieldErrors.purchaser}>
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

        {formError && (
          <p role="alert" className="text-step-0 text-sili">
            {formError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {!sale && (
            <Button variant="outline" onClick={submitAndAnother} disabled={isSubmitting}>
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
