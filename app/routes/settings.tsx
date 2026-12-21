import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api, errorMessage, fieldErrors } from "../lib/api";
import { useAuth } from "../lib/auth";
import { useToast } from "../components/Toast";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import type { MeResponse } from "../types/api";

const nameSchema = z.object({
  display_name: z.string().trim().max(100, "Name must be 100 characters or less."),
});

const usernameSchema = z.object({
  username: z.string().trim().min(3, "Username must be 3 to 100 characters.").max(100, "Username must be 3 to 100 characters."),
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
  const { username } = useAuth();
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
    <div className="flex max-w-3xl flex-col gap-8">
      <div>
        <p className="text-step-0 text-ink-soft">Account</p>
        <h1 className="font-display text-page font-bold">Settings</h1>
      </div>

      {loadingProfile ? (
        <p className="text-ink-soft">Loading account…</p>
      ) : (
        <>
          <section className="border border-rule bg-surface p-5">
            <h2 className="font-display text-title font-bold">Display name</h2>
            <p className="mt-1 mb-5 text-step-0 text-ink-soft">
              This name appears as the prepared-by name on reports when configured.
            </p>
            <DisplayNameForm
              initialName={profile?.display_name ?? ""}
              onSaved={(displayName) => {
                setProfile((current) => current ? { ...current, display_name: displayName } : current);
                showToast("Name updated");
              }}
            />
          </section>

          <section className="border border-rule bg-surface p-5">
            <h2 className="font-display text-title font-bold">Username</h2>
            <p className="mt-1 mb-5 text-step-0 text-ink-soft">
              Current username: <strong>{profile?.username ?? username}</strong>
            </p>
            <UsernameForm
              initialUsername={profile?.username ?? username ?? ""}
              onSaved={(nextUsername) => {
                setProfile((current) => current ? { ...current, username: nextUsername } : current);
                showToast("Username updated");
              }}
            />
          </section>

          <section className="border border-rule bg-surface p-5">
            <h2 className="font-display text-title font-bold">Password</h2>
            <p className="mt-1 mb-5 text-step-0 text-ink-soft">
              Use at least 8 characters. You must enter your current password first.
            </p>
            <PasswordForm onSaved={() => showToast("Password updated")} />
          </section>
        </>
      )}
    </div>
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
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ display_name: string }>({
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
          onSaved(me.display_name ?? "");
        } catch (err) {
          setError(errorMessage(err, "Could not update the name."));
        }
      })}
      className="flex flex-col gap-4"
    >
      <Field label="Name" htmlFor="display_name" error={errors.display_name?.message}>
        <Input id="display_name" {...register("display_name")} />
      </Field>
      {error && <p role="alert" className="text-step-0 text-sili">{error}</p>}
      <div><Button type="submit" disabled={isSubmitting}>Save name</Button></div>
    </form>
  );
}

function UsernameForm({
  initialUsername,
  onSaved,
}: {
  initialUsername: string;
  onSaved: (username: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ username: string }>({
    resolver: zodResolver(usernameSchema),
    defaultValues: { username: initialUsername },
  });

  return (
    <form
      onSubmit={handleSubmit(async (data) => {
        setError(null);
        setFieldError(undefined);
        try {
          const { data: me } = await api.put<MeResponse>("/auth/username", {
            username: data.username,
          });
          onSaved(me.username);
        } catch (err) {
          setFieldError(fieldErrors(err).username);
          setError(errorMessage(err, "Could not update the username."));
        }
      })}
      className="flex flex-col gap-4"
    >
      <Field label="Username" htmlFor="account_username" error={errors.username?.message ?? fieldError}>
        <Input id="account_username" autoComplete="username" {...register("username")} />
      </Field>
      {error && <p role="alert" className="text-step-0 text-sili">{error}</p>}
      <div><Button type="submit" disabled={isSubmitting}>Save username</Button></div>
    </form>
  );
}

function PasswordForm({ onSaved }: { onSaved: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<z.infer<typeof passwordSchema>>({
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
      className="flex flex-col gap-4"
    >
      <Field label="Current password" htmlFor="current_password" error={errors.current_password?.message ?? fieldError}>
        <Input id="current_password" type="password" autoComplete="current-password" {...register("current_password")} />
      </Field>
      <Field label="New password" htmlFor="new_password" error={errors.new_password?.message}>
        <Input id="new_password" type="password" autoComplete="new-password" {...register("new_password")} />
      </Field>
      <Field label="Confirm new password" htmlFor="confirm_password" error={errors.confirm_password?.message}>
        <Input id="confirm_password" type="password" autoComplete="new-password" {...register("confirm_password")} />
      </Field>
      {error && <p role="alert" className="text-step-0 text-sili">{error}</p>}
      <div><Button type="submit" disabled={isSubmitting}>Save password</Button></div>
    </form>
  );
}
