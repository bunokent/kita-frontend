import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  useCreateSignature,
  useDeleteSignature,
  useSignatures,
  useUpdateSignature,
} from "../hooks";
import { errorMessage, fieldErrors } from "../lib/api";
import { useToast } from "../components/Toast";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { IconButton } from "../components/ui/IconButton";
import { Field, Input } from "../components/ui/Field";
import { Badge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState } from "../components/ui/EmptyState";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import type { Signature } from "../types/api";

const signatureSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must be 100 characters or less."),
  position: z
    .string()
    .trim()
    .min(1, "Position is required.")
    .max(100, "Position must be 100 characters or less."),
  label: z
    .string()
    .trim()
    .min(1, "Label is required.")
    .max(50, "Label must be 50 characters or less."),
});

type SignatureForm = z.infer<typeof signatureSchema>;

export default function SignaturesPage() {
  const { data: signatures, isLoading, isError } = useSignatures();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Signature | null>(null);
  const [deleting, setDeleting] = useState<Signature | null>(null);
  const { showToast } = useToast();

  const deleteSignature = useDeleteSignature();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Signatures"
        description="The names printed under the Word and Excel exports, each with its position and the label above the signature line."
        actions={
          <Button onClick={() => setAddOpen(true)}>
            <Plus size={18} aria-hidden="true" />
            Add signature
          </Button>
        }
      />

      {isLoading && <LoadingState label="Loading signatures…" rows={3} />}
      {isError && <ErrorAlert>Could not load signatures.</ErrorAlert>}

      {signatures && signatures.length === 0 && (
        <EmptyState
          message="No signatures yet. Add the first one so the exports have a signature block."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={18} aria-hidden="true" />
              Add signature
            </Button>
          }
        />
      )}

      {signatures && signatures.length > 0 && (
        <section
          aria-label="Signatures"
          className="overflow-hidden rounded-sheet border border-rule bg-surface"
        >
          <div className="hidden overflow-x-auto sm:block">
            <table className="ledger">
              <thead>
                <tr>
                  <th scope="col" className="w-[34%]">
                    Name
                  </th>
                  <th scope="col" className="w-[34%]">
                    Position
                  </th>
                  <th scope="col" className="w-[18%]">
                    Label
                  </th>
                  <th scope="col" className="w-[14%]">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {signatures.map((signature) => (
                  <tr key={signature.id}>
                    <td className="font-medium text-ink">{signature.name}</td>
                    <td className="text-ink-soft">{signature.position}</td>
                    <td>
                      <Badge tone={signature.label === "Prepared by" ? "pechay" : "neutral"}>
                        {signature.label}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <IconButton
                          label={`Edit ${signature.name}`}
                          onClick={() => setEditing(signature)}
                        >
                          <Pencil size={17} aria-hidden="true" />
                        </IconButton>
                        <IconButton
                          label={`Delete ${signature.name}`}
                          tone="danger"
                          onClick={() => setDeleting(signature)}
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

          <ul className="divide-y divide-rule sm:hidden">
            {signatures.map((signature) => (
              <li key={signature.id} className="px-4 py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium leading-snug text-ink">
                      {signature.name}
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      {signature.position} · {signature.label}
                    </p>
                  </div>
                  <div className="-mr-2 flex shrink-0 items-center">
                    <IconButton
                      label={`Edit ${signature.name}`}
                      onClick={() => setEditing(signature)}
                    >
                      <Pencil size={17} aria-hidden="true" />
                    </IconButton>
                    <IconButton
                      label={`Delete ${signature.name}`}
                      tone="danger"
                      onClick={() => setDeleting(signature)}
                    >
                      <Trash2 size={17} aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {addOpen && (
        <SignatureModal
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            showToast("Signature added");
            setAddOpen(false);
          }}
        />
      )}

      {editing && (
        <SignatureModal
          key={editing.id}
          signature={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            showToast("Signature updated");
            setEditing(null);
          }}
        />
      )}

      {deleting && (
        <ConfirmDialog
          message={`Delete ${deleting.name} from the signature list? It can be added again later.`}
          confirmLabel="Delete signature"
          busy={deleteSignature.isPending}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteSignature.mutateAsync(deleting.id);
              showToast("Signature deleted");
            } catch (error) {
              showToast(errorMessage(error, "Could not delete the signature."));
            }
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

interface SignatureModalProps {
  /** When set, the modal edits this signature instead of creating one. */
  signature?: Signature;
  onClose: () => void;
  onSaved: () => void;
}

function SignatureModal({ signature, onClose, onSaved }: SignatureModalProps) {
  const createSignature = useCreateSignature();
  const updateSignature = useUpdateSignature();
  const [formError, setFormError] = useState<string | null>(null);
  const [apiFieldErrors, setApiFieldErrors] = useState<Record<string, string>>({});
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignatureForm>({
    resolver: zodResolver(signatureSchema),
    defaultValues: {
      name: signature?.name ?? "",
      position: signature?.position ?? "",
      label: signature?.label ?? "",
    },
  });

  async function onSubmit(data: SignatureForm) {
    setFormError(null);
    setApiFieldErrors({});
    try {
      if (signature) {
        await updateSignature.mutateAsync({ id: signature.id, body: data });
      } else {
        await createSignature.mutateAsync(data);
      }
      onSaved();
    } catch (error) {
      setApiFieldErrors(fieldErrors(error));
      setFormError(errorMessage(error, "Could not save the signature."));
    }
  }

  return (
    <Modal
      title={signature ? `Edit ${signature.name}` : "Add signature"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <Field
          label="Name"
          htmlFor="signature_name"
          hint="For example: BEDA E. BUNO."
          error={errors.name?.message ?? apiFieldErrors.name}
        >
          <Input
            id="signature_name"
            placeholder="BEDA E. BUNO"
            {...register("name")}
          />
        </Field>
        <Field
          label="Position"
          htmlFor="signature_position"
          hint="Printed under the name, for example: GPP Coordinator."
          error={errors.position?.message ?? apiFieldErrors.position}
        >
          <Input
            id="signature_position"
            placeholder="GPP Coordinator"
            {...register("position")}
          />
        </Field>
        <Field
          label="Label"
          htmlFor="signature_label"
          hint="The text above the signature line on the exports, for example: Prepared by."
          error={errors.label?.message ?? apiFieldErrors.label}
        >
          <Input
            id="signature_label"
            placeholder="Prepared by"
            {...register("label")}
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
              : signature
                ? "Save changes"
                : "Save signature"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}