import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { ChevronLeft, Eye, EyeOff, MailCheck } from "lucide-react";
import { useAuth } from "../lib/auth";
import { errorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { KitaLogo } from "../components/KitaLogo";
import {
  SCHOOL_ADDRESS,
  SCHOOL_NAME,
  SCHOOL_PHONE,
} from "../components/PrintHeader";

export default function LoginPage() {
  const { email, ready, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const justReset = searchParams.get("reset") === "1";

  const [emailInput, setEmailInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="text-sm text-ink-soft">Loading…</p>
      </main>
    );
  }

  if (email) {
    return <Navigate to="/app" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(emailInput, password);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(
        errorMessage(err, "Could not sign in. Check your email and password."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[1.02fr_0.98fr]">
      <section className="hidden flex-col justify-between bg-pechay p-10 text-white lg:flex xl:p-14">
        <Link to="/welcome" className="flex w-fit items-center gap-3">
          <KitaLogo size={40} tone="light" />
          <div>
            <p className="font-display text-[1.35rem] font-bold leading-none tracking-tight">
              KITA
            </p>
            <p className="mt-1 text-[11px] font-medium text-white/60">
              Gulayan ng Paaralan
            </p>
          </div>
        </Link>

        <div className="max-w-lg">
          <p className="text-sm font-medium text-white/65">{SCHOOL_NAME}</p>
          <h1 className="mt-4 font-display text-[clamp(2.5rem,4.4vw,4rem)] font-bold leading-[0.98] tracking-[-0.04em]">
            Every peso and every planting, in one place.
          </h1>
          <p className="mt-5 max-w-md leading-7 text-white/70">
            Sign in to record sales, expenses and plantings for the school garden.
          </p>
        </div>

        <p className="text-xs leading-5 text-white/50">
          {SCHOOL_ADDRESS}
          <br />
          {SCHOOL_PHONE}
        </p>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between gap-4 lg:hidden">
          <Link to="/welcome" className="flex items-center gap-2.5">
            <KitaLogo size={34} />
            <span className="font-display text-xl font-bold tracking-tight">KITA</span>
          </Link>
          <span className="text-xs font-medium text-ink-soft">Gulayan ng Paaralan</span>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">
            <h2 className="font-display text-[2rem] font-bold leading-tight tracking-[-0.025em] text-ink">
              Sign in to KITA
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">
              Use your school account to open the garden ledger.
            </p>

            {justReset && (
              <div className="mt-5 flex items-start gap-2.5 rounded-control border border-pechay/20 bg-pechay-tint px-3.5 py-3 text-sm leading-snug text-pechay">
                <MailCheck size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>Your password has been changed. Sign in with your new password.</span>
              </div>
            )}

            <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5">
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  value={emailInput}
                  onChange={(event) => setEmailInput(event.target.value)}
                  autoComplete="email"
                  inputMode="email"
                  required
                />
              </Field>

              <Field label="Password" htmlFor="password">
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="current-password"
                    required
                    style={{ paddingRight: "2.75rem" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-paper hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff size={18} aria-hidden="true" />
                    ) : (
                      <Eye size={18} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>

              {error && <ErrorAlert>{error}</ErrorAlert>}

              <Button type="submit" disabled={busy} className="min-h-12 w-full">
                {busy ? "Signing in…" : "Sign in"}
              </Button>

              <div className="-mt-1 text-right">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
                >
                  Forgot password?
                </Link>
              </div>
            </form>

            <Link
              to="/welcome"
              className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Back to welcome
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}