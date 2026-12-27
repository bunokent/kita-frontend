import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AtSign, Lock, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api, errorMessage, fieldErrors } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../components/Toast";
import { PageHeader } from "../components/PageHeader";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { LoadingState } from "../components/ui/LoadingState";
import type { MeResponse } from "../types/api";

const nameSchema = z.object({
  display_name: z.string().trim().max(100, "Name must be 100 characters or less."),
});

const passwordSchema = z.object({
  current_password: z.string().min(1, "Current password is required."),
  new_password: z.string().min(8, "New password must be at least 8 characters."),
  confirm_password: z.string().min(8, "Confirm your new password."),
}).refine((values) => values.new_password === values.confirm_password, {
  message: "Passwords do not match.",
  path: ["confirm_password"],
});

export default function SettingsPage() {
  const { setDisplayName } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<MeResponse | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    let cancelled = false;
    api.get<MeResponse>("/auth/me")
      .then(({ data }) => { if (!cancelled) setProfile(data); })
      .catch(() => undefined)
      .finally(() => { if (!cancelled) setLoadingProfile(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Manage your display name, sign-in email, and password."
      />

      {loadingProfile ? (
        <LoadingState label="Loading account…" rows={3} />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="grid gap-5 md:grid-cols-2">
            <AccountSection
              icon={User}
              title="Display name"
              description="This name appears as the prepared-by name on reports when configured."
            >
              <DisplayNameForm
                initialName={profile?.display_name ?? ""}
                onSaved={(displayName) => {
                  setDisplayName(displayName || null);
                  setProfile((current) =>
                    current ? { ...current, display_name: displayName } : current,
                  );
                  showToast("Name updated");
                }}
              />
            </AccountSection>

            <AccountSection
              icon={AtSign}
              title="Sign-in email"
              description="The email address you use to sign in and to reset your password."
            >
              <p className="min-h-11 rounded-control border border-rule bg-paper px-3.5 py-2.5 text-[15px] font-medium break-words text-ink">
                {profile?.email ?? "—"}
              </p>
            </AccountSection>
          </div>

          <AccountSection
            icon={Lock}
            title="Password"
            description="Use at least 8 characters. You must enter your current password first."
          >
            <PasswordForm onSaved={() => showToast("Password updated")} />
          </AccountSection>
        </div>
      )}
    </div>
  );
}

interface AccountSectionProps {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  children: ReactNode;
}

function AccountSection({
  icon: Icon,
  title,
  description,
  children,
}: AccountSectionProps) {
  return (
    <section className="rounded-sheet border border-rule bg-surface p-5 sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-pechay-tint text-pechay">
          <Icon size={19} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-title font-semibold leading-tight text-ink">
            {title}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">
            {description}
          </p>
        </div>
      </div>
      <div className="mt-5 border-t border-rule pt-5 sm:pl-[54px]">
        {children}
      </div>
    </section>
  );
}

function DisplayNameForm({
  initialName,
  onSaved,
}: {
  initialName: string;
  onSaved: (name: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<{ display_name: string }>({
    resolver: zodResolver(nameSchema),
    defaultValues: { display_name: initialName },
  });

  return (
    <form
      onSubmit={handleSubmit(async (data) => {
        setError(null);
        try {
          const { data: me } = await api.put<MeResponse>("/auth/display-name", {
            display_name: data.display_name,
          });
          // Sync the form baseline to the saved value so Save stays disabled
          // until the next real change.
          reset({ display_name: me.display_name ?? "" });
          onSaved(me.display_name ?? "");
        } catch (err) {
          setError(errorMessage(err, "Could not update the name."));
        }
      })}
      className="flex max-w-md flex-col gap-4"
    >
      <Field
        label="Display name"
        htmlFor="display_name"
        error={errors.display_name?.message}
      >
        <Input id="display_name" maxLength={100} {...register("display_name")} />
      </Field>
      {error && <ErrorAlert>{error}</ErrorAlert>}
      <div>
        <Button type="submit" disabled={isSubmitting || !isDirty}>
          {isSubmitting ? "Saving…" : "Save name"}
        </Button>
      </div>
    </form>
  );
}

function PasswordForm({ onSaved }: { onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { current_password: "", new_password: "", confirm_password: "" },
  });

  return (
    <form
      onSubmit={handleSubmit(async (data) => {
        setError(null);
        setFieldError(undefined);
        try {
          await api.put("/auth/password", {
            current_password: data.current_password,
            new_password: data.new_password,
          });
          reset();
          onSaved();
        } catch (err) {
          setFieldError(fieldErrors(err).current_password);
          setError(errorMessage(err, "Could not update the password."));
        }
      })}
      className="flex max-w-md flex-col gap-4"
    >
      <Field
        label="Current password"
        htmlFor="current_password"
        error={errors.current_password?.message ?? fieldError}
      >
        <Input
          id="current_password"
          type="password"
          autoComplete="current-password"
          {...register("current_password")}
        />
      </Field>
      <Field
        label="New password"
        htmlFor="new_password"
        error={errors.new_password?.message}
      >
        <Input
          id="new_password"
          type="password"
          autoComplete="new-password"
          {...register("new_password")}
        />
      </Field>
      <Field
        label="Confirm new password"
        htmlFor="confirm_password"
        error={errors.confirm_password?.message}
      >
        <Input
          id="confirm_password"
          type="password"
          autoComplete="new-password"
          {...register("confirm_password")}
        />
      </Field>
      {error && <ErrorAlert>{error}</ErrorAlert>}
      <div>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : "Save password"}
        </Button>
      </div>
    </form>
  );
}