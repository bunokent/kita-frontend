import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  useCreateVegetable,
  useDeleteVegetable,
  useUpdateVegetable,
  useVegetables,
} from "../hooks";
import { longDate } from "../lib/format";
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
import type { Vegetable } from "../types/api";

const vegetableSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vegetable name is required.")
    .max(100, "Name must be 100 characters or less."),
});

type VegetableForm = z.infer<typeof vegetableSchema>;

export default function VegetablesPage() {
  const { data: vegetables, isLoading, isError } = useVegetables();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Vegetable | null>(null);
  const [deleting, setDeleting] = useState<Vegetable | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const { showToast } = useToast();

  const deleteVegetable = useDeleteVegetable();

  const pageCount = Math.max(1, Math.ceil((vegetables?.length ?? 0) / pageSize));
  const safePage = Math.min(page, pageCount);
  const pagedVegetables = (vegetables ?? []).slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Vegetables"
        description="The list of vegetables used across sales and plantings. Names appear in those forms once added here."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={18} aria-hidden="true" />
            Add vegetable
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading vegetables…" rows={4} />}
      {isError && <ErrorAlert>Could not load vegetables.</ErrorAlert>}

      {vegetables && vegetables.length === 0 && (
        <EmptyState
          message="No vegetables yet. Add the first one to use it in sales and plantings."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={18} aria-hidden="true" />
              Add vegetable
            </Button>
          }
        />
      )}

      {vegetables && vegetables.length > 0 && (
        <section
          aria-label="Vegetables"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          <div className="hidden overflow-x-auto lg:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[32%]">
                    Vegetable
                  </th>
                  <th scope="col" className="w-[14%]">
                    Times planted
                  </th>
                  <th scope="col" className="w-[14%]">
                    Sales
                  </th>
                  <th scope="col" className="w-[22%]">
                    Date created
                  </th>
                  <th scope="col" className="w-[18%]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedVegetables.map((vegetable) => (
                  <tr key={vegetable.id}>
                    <td className="font-medium text-ink">{vegetable.name}</td>
                    <td className="text-ink-soft">
                      {vegetable.planting_count === 1
                        ? "1 time"
                        : `${vegetable.planting_count} times`}
                    </td>
                    <td className="text-ink-soft">
                      {vegetable.sales_count === 1
                        ? "1 sale"
                        : `${vegetable.sales_count} sales`}
                    </td>
                    <td className="whitespace-nowrap text-ink-soft">
                      {longDate(vegetable.created_at.slice(0, 10))}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label={`Edit ${vegetable.name}`}
                          onClick={() => setEditing(vegetable)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label={`Delete ${vegetable.name}`}
                          tone="danger"
                          onClick={() => setDeleting(vegetable)}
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

          <ul className="divide-y divide-rule lg:hidden">
            {pagedVegetables.map((vegetable) => (
              <li key={vegetable.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {vegetable.name}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {vegetable.planting_count === 1
                        ? "Planted 1 time"
                        : `Planted ${vegetable.planting_count} times`}{" "}
                      · {vegetable.sales_count === 1
                        ? "1 sale"
                        : `${vegetable.sales_count} sales`}{" "}
                      · Created {longDate(vegetable.created_at.slice(0, 10))}
                    </p>
                  </div>
                  <div className="-mr-2 flex shrink-0 items-center">
                    <IconButton
                      label={`Edit ${vegetable.name}`}
                      onClick={() => setEditing(vegetable)}
                    >
                      <Pencil size={17} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Delete ${vegetable.name}`}
                      tone="danger"
                      onClick={() => setDeleting(vegetable)}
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
            total={vegetables.length}
            onPageChange={setPage}
          />
        </section>
      )}

      {addOpen && (
        <VegetableModal
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            showToast("Vegetable added");
            setAddOpen(false);
          }}
        />
      )}

      {editing && (
        <VegetableModal
          key={editing.id}
          vegetable={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            showToast("Vegetable updated");
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete ${deleting.name} from the vegetable list? It can be added again later.`}
          confirmLabel="Delete vegetable"
          busy={deleteVegetable.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteVegetable.mutateAsync(deleting.id);
              showToast("Vegetable deleted");
            } catch (error) {
              // Vegetables used in sales or plantings are protected by the API.
              showToast(errorMessage(error, "Could not delete the vegetable."));
            }
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

interface VegetableModalProps {
  /** When set, the modal renames this vegetable instead of creating one. */
  vegetable?: Vegetable;
  onClose: () => void;
  onSaved: () => void;
}

function VegetableModal({ vegetable, onClose, onSaved }: VegetableModalProps) {
  const createVegetable = useCreateVegetable();
  const updateVegetable = useUpdateVegetable();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<VegetableForm>({
    resolver: zodResolver(vegetableSchema),
    defaultValues: { name: vegetable?.name ?? "" },
  });

  async function onSubmit(data: VegetableForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      if (vegetable) {
        await updateVegetable.mutateAsync({ id: vegetable.id, name: data.name });
      } else {
        await createVegetable.mutateAsync(data.name);
      }
      onSaved();
    } catch (error) {
      setApiFieldErrors(fieldErrors(error));
      setFormError(errorMessage(error, "Could not save the vegetable."));
    }
  }

  return (
    <Modal
      title={vegetable ? `Edit ${vegetable.name}` : "Add vegetable"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field
          label="Vegetable name"
          htmlFor="vegetable_name"
          hint="For example: Pechay, Tomatoes, or Okra."
          error={errors.name?.message ?? apiFieldErrors.name}
        >
          <Input
            id="vegetable_name"
            placeholder="Pechay"
            {...register("name")}
          />
        </Field>
        {formError && <ErrorAlert>{formError}</ErrorAlert>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Saving…"
              : vegetable
                ? "Save changes"
                : "Save vegetable"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}