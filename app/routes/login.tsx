import { useState, useRef, useEffect } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { ChevronLeft, Eye, EyeOff, MailCheck, ShieldCheck, Check } from "lucide-react";
import { useAuth } from "../lib/auth";
import { errorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import { ErrorAlert } from "../components/ui/ErrorAlert";
import { OtpInput } from "../components/ui/OtpInput";
import { KitaLogo } from "../components/KitaLogo";
import {
  SCHOOL_ADDRESS,
  SCHOOL_NAME,
  SCHOOL_PHONE,
} from "../components/PrintHeader";

type Step = "credentials" | "verify";

export default function LoginPage() {
  const { email, ready, login, verify2FA } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const justReset = searchParams.get("reset") === "1";

  const [step, setStep] = useState<Step>("credentials");
  const [pendingEmail, setPendingEmail] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // 2FA state
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);

  // Countdown timer for code expiry (10 minutes).
  const [secondsLeft, setSecondsLeft] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (step === "verify" && secondsLeft > 0) {
      timerRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(timerRef.current!);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step, secondsLeft > 0]);

  // Reset resend indicator when moving between steps.
  useEffect(() => {
    if (step === "verify") {
      setResent(false);
      setSecondsLeft(600); // 10 minutes
    }
  }, [step]);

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
      const result = await login(emailInput, password);
      setPendingEmail(result.email);
      setStep("verify");
    } catch (err) {
      setError(
        errorMessage(err, "Could not sign in. Check your email and password."),
      );
    } finally {
      setBusy(false);
    }
  }

  async function onVerify() {
    if (code.length !== 6) return;
    setCodeError(null);
    setBusy(true);
    try {
      await verify2FA(pendingEmail, code);
      navigate("/app", { replace: true });
    } catch (err) {
      setCodeError(
        errorMessage(err, "That code is invalid or has expired. Request a new one."),
      );
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    setBusy(true);
    setCodeError(null);
    try {
      await login(pendingEmail, password);
      setResent(true);
      setSecondsLeft(600);
      setCode("");
      setTimeout(() => setResent(false), 3000);
    } catch (err) {
      setCodeError(
        errorMessage(err, "Could not resend code. Check your password and try again."),
      );
    } finally {
      setBusy(false);
    }
  }

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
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
            {step === "credentials" ? (
              <>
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
              </>
            ) : (
              <>
                {/* 2FA verification step */}
                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pechay-tint">
                    <ShieldCheck size={20} className="text-pechay" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.02em] text-ink">
                      Verify your identity
                    </h2>
                    <p className="text-sm text-ink-soft">
                      Two-factor authentication
                    </p>
                  </div>
                </div>

                <p className="text-[15px] leading-relaxed text-ink-soft">
                  We sent a 6-digit code to{" "}
                  <span className="font-medium text-ink">{pendingEmail}</span>
                </p>

                {/* Resend success indicator */}
                {resent && (
                  <div className="mt-4 flex items-center gap-2 rounded-control border border-pechay/20 bg-pechay-tint px-3.5 py-2.5 text-sm text-pechay">
                    <Check size={16} aria-hidden="true" />
                    <span>New code sent</span>
                  </div>
                )}

                {/* OTP Input */}
                <div className="mt-8">
                  <OtpInput
                    value={code}
                    onChange={setCode}
                    disabled={busy}
                    error={!!codeError}
                    onComplete={() => onVerify()}
                  />
                </div>

                {/* Timer */}
                <p className="mt-4 text-center text-sm text-ink-soft">
                  {secondsLeft > 0 ? (
                    <>
                      Code expires in{" "}
                      <span className="font-medium tabular-nums text-ink">
                        {formatTime(secondsLeft)}
                      </span>
                    </>
                  ) : (
                    <span className="text-sili">Code expired</span>
                  )}
                </p>

                {codeError && (
                  <div className="mt-4">
                    <ErrorAlert>{codeError}</ErrorAlert>
                  </div>
                )}

                <div className="mt-8 flex flex-col gap-3">
                  <Button
                    type="button"
                    disabled={busy || code.length !== 6}
                    onClick={onVerify}
                    className="min-h-12 w-full"
                  >
                    {busy ? "Verifying…" : "Verify"}
                  </Button>

                  <button
                    type="button"
                    disabled={busy || secondsLeft > 0}
                    onClick={onResend}
                    className="text-sm font-medium text-ink-soft transition-colors hover:text-pechay disabled:opacity-50 disabled:pointer-events-none"
                  >
                    {secondsLeft > 0
                      ? `Resend code in ${formatTime(secondsLeft)}`
                      : "Resend code"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep("credentials");
                    setCode("");
                    setCodeError(null);
                  }}
                  className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  Back to sign in
                </button>
              </>
            )}

            {step === "credentials" && (
              <Link
                to="/welcome"
                className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-ink-soft transition-colors hover:text-pechay"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Back to welcome
              </Link>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}