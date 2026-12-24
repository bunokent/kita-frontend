import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { ChevronLeft } from "lucide-react";
import { api, errorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { KitaLogo } from "../components/KitaLogo";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get("token") ?? "";
  const navigate = useNavigate();

  const [token, setToken] = useState(tokenFromUrl);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const hasTokenFromLink = tokenFromUrl.length > 0;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!token.trim()) {
      setError("Enter the reset code from your email.");
      return;
    }
    if (password.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/reset-password", {
        token: token.trim(),
        new_password: password,
      });
      navigate("/login?reset=1", { replace: true });
    } catch (err) {
      setError(
        errorMessage(err, "Could not reset the password. The link may be invalid or expired."),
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

        <h1 className="font-display text-[2rem] font-bold leading-tight tracking-[-0.025em] text-ink">
          Choose a new password
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          {hasTokenFromLink
            ? "Enter your new password below."
            : "Enter the reset code from your email and your new password."}
        </p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
          {!hasTokenFromLink && (
            <Field label="Reset code" htmlFor="token">
              <Input
                id="token"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                autoComplete="one-time-code"
                required
              />
            </Field>
          )}

          <Field label="New password" htmlFor="new_password" hint="At least 8 characters.">
            <Input
              id="new_password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>

          <Field label="Confirm new password" htmlFor="confirm_password">
            <Input
              id="confirm_password"
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              required
            />
          </Field>

          {error && <ErrorAlert>{error}</ErrorAlert>}

          <Button type="submit" disabled={busy} className="min-h-12 w-full">
            {busy ? "Saving…" : "Reset password"}
          </Button>
        </form>

        <Link
          to="/login"
          className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Back to sign in
        </Link>
      </div>
    </main>
  );
}