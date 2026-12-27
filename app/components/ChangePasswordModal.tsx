import { useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { api, errorMessage, fieldErrors } from "../lib/api";
import { Button } from "./ui/Button";
import { ErrorAlert } from "./ui/ErrorAlert";
import { Field, Input } from "./ui/Field";
import { Modal } from "./ui/Modal";
import { OtpInput } from "./ui/OtpInput";
import type { PasswordChangeVerification } from "../types/api";

interface ChangePasswordModalProps {
  /** The signed-in user's email, shown as the code destination. */
  email: string;
  onClose: () => void;
  onSaved: () => void;
}

type Stage = "verify" | "password";

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Password change with identity verification up front: the emailed 6-digit
 * code must verify before the new password form appears. Stage one mirrors
 * the sign-in two-factor step; stage two collects the new password.
 */
export function ChangePasswordModal({
  email,
  onClose,
  onSaved,
}: ChangePasswordModalProps) {
  const [stage, setStage] = useState<Stage>("verify");
  const [busy, setBusy] = useState(false);

  // Stage 1: the emailed code.
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [resent, setResent] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(600);

  // Stage 2: the new password.
  const [changeToken, setChangeToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Countdown while the verify stage is showing.
  useEffect(() => {
    if (stage === "verify" && secondsLeft > 0) {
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
  }, [stage, secondsLeft > 0]);

  async function onResend() {
    setBusy(true);
    setCodeError(null);
    try {
      await api.post("/auth/password/request-otp");
      setResent(true);
      setSecondsLeft(600);
      setCode("");
      setTimeout(() => setResent(false), 3000);
    } catch (err) {
      setCodeError(
        errorMessage(err, "Could not resend the code. Check your internet connection and try again."),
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
      const { data } = await api.post<PasswordChangeVerification>(
        "/auth/password/verify-otp",
        { code },
      );
      setChangeToken(data.change_token);
      setStage("password");
    } catch (err) {
      setCodeError(
        errorMessage(err, "That code is invalid or has expired. Request a new one."),
      );
      setCode("");
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/password/change", {
        change_token: changeToken,
        new_password: newPassword,
      });
      onSaved();
    } catch (err) {
      const fields = fieldErrors(err);
      if (fields.change_token) {
        // The grant expired: return to verification with a fresh code.
        setStage("verify");
        setCode("");
        setNewPassword("");
        setConfirmPassword("");
        setSecondsLeft(600);
        setCodeError(fields.change_token);
        try {
          await api.post("/auth/password/request-otp");
        } catch {
          // The expiry message above already tells the user what happened.
        }
      } else {
        setPasswordError(
          fields.new_password ??
            errorMessage(err, "Could not change the password. Check your internet connection and try again."),
        );
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={stage === "verify" ? "Verify it's you" : "Set a new password"}
      onClose={onClose}
    >
      {stage === "verify" ? (
        <div className="flex flex-col">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pechay-tint">
              <ShieldCheck size={20} className="text-pechay" aria-hidden="true" />
            </div>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              We sent a 6-digit code to{" "}
              <span className="font-medium text-ink">{email}</span>. Enter it to
              confirm this is you before changing the password.
            </p>
          </div>

          {resent && (
            <div className="mt-4 flex items-center gap-2 rounded-control border border-pechay/20 bg-pechay-tint px-3.5 py-2.5 text-sm text-pechay">
              <Check size={16} aria-hidden="true" />
              <span>New code sent</span>
            </div>
          )}

          <div className="mt-6">
            <OtpInput
              value={code}
              onChange={setCode}
              disabled={busy}
              error={!!codeError}
              onComplete={onVerify}
            />
          </div>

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

          <div className="mt-6 flex flex-col gap-3">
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
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-pechay-tint">
              <KeyRound size={20} className="text-pechay" aria-hidden="true" />
            </div>
            <p className="text-[15px] leading-relaxed text-ink-soft">
              Identity confirmed. Choose a new password with at least 8
              characters.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-4">
            <Field label="New password" htmlFor="new_password">
              <div className="relative">
                <Input
                  id="new_password"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  autoComplete="new-password"
                  style={{ paddingRight: "2.75rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  aria-label={showNew ? "Hide password" : "Show password"}
                  title={showNew ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-paper hover:text-ink"
                >
                  {showNew ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>

            <Field label="Confirm password" htmlFor="confirm_password">
              <div className="relative">
                <Input
                  id="confirm_password"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  style={{ paddingRight: "2.75rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                  title={showConfirm ? "Hide password" : "Show password"}
                  className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-ink-soft transition-colors hover:bg-paper hover:text-ink"
                >
                  {showConfirm ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </Field>
          </div>

          {passwordError && (
            <div className="mt-4">
              <ErrorAlert>{passwordError}</ErrorAlert>
            </div>
          )}

          <Button
            type="button"
            disabled={busy || newPassword.length === 0 || confirmPassword.length === 0}
            onClick={onSave}
            className="mt-6 min-h-12 w-full"
          >
            {busy ? "Saving…" : "Save password"}
          </Button>
        </div>
      )}
    </Modal>
  );
}