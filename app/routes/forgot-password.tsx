import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router";
import { ChevronLeft, MailCheck } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { KitaLogo } from "../components/KitaLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(
        errorMessage(err, "Could not send the reset email. Check your connection and try again."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-5 py-10">
      <div className="w-full max-w-sm">
        <Link to="/login" className="mb-8 inline-flex items-center gap-2.5">
          <KitaLogo size={34} />
          <span className="font-display text-xl font-bold tracking-tight text-ink">KITA</span>
        </Link>

        {sent ? (
          <div className="rounded-sheet border border-rule bg-surface p-6 sm:p-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-pechay-tint text-pechay">
              <MailCheck size={24} aria-hidden="true" />
            </span>
            <h1 className="mt-4 font-display text-2xl font-bold tracking-[-0.02em] text-ink">
              Check your email
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              If an account exists for <span className="font-medium text-ink">{email}</span>, a
              password reset link is on its way. Follow it to choose a new password.
            </p>
            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-pechay transition-colors hover:text-ink"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-[2rem] font-bold leading-tight tracking-[-0.025em] text-ink">
              Forgot your password?
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Enter the email you sign in with, and we'll send you a link to reset your password.
            </p>

            <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  inputMode="email"
                  required
                />
              </Field>

              {error && <ErrorAlert>{error}</ErrorAlert>}

              <Button type="submit" disabled={busy} className="min-h-12 w-full">
                {busy ? "Sending…" : "Send reset link"}
              </Button>
            </form>

            <Link
              to="/login"
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </main>
  );
}