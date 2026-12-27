import { useRef, useEffect, useCallback } from "react";
import type { ClipboardEvent, KeyboardEvent } from "react";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  error?: boolean;
  onComplete?: (code: string) => void;
}

/**
 * Premium 6-digit OTP input. Each digit lives in its own box with the
 * garden-ledger styling: pechay-green focus ring, rounded corners, and
 * generous touch targets. Supports auto-advance, backspace-to-prev,
 * paste of a full code, and arrow-key navigation.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  error = false,
  onComplete,
}: OtpInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  // Keep refs array in sync with length.
  useEffect(() => {
    inputsRef.current.length = length;
  }, [length]);

  const focusInput = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, length - 1));
      inputsRef.current[clamped]?.focus();
      inputsRef.current[clamped]?.select();
    },
    [length],
  );

  const setDigit = useCallback(
    (index: number, digit: string) => {
      const chars = value.split("");
      // Ensure array is at least `length` long.
      while (chars.length < length) chars.push("");
      chars[index] = digit;
      const next = chars.slice(0, length).join("");
      onChange(next);

      // Auto-advance on digit entry.
      if (digit && index < length - 1) {
        focusInput(index + 1);
      }

      // Fire onComplete when all digits are filled.
      if (next.length === length && !next.includes("") && onComplete) {
        onComplete(next);
      }
    },
    [value, onChange, length, focusInput, onComplete],
  );

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
      const raw = e.target.value;
      // Take only the last typed character (handles paste into a single box).
      const digit = raw.replace(/\D/g, "").slice(-1);
      setDigit(index, digit);
    },
    [setDigit],
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLInputElement>, index: number) => {
      if (e.key === "Backspace") {
        e.preventDefault();
        if (value[index]) {
          // Clear current box.
          setDigit(index, "");
        } else if (index > 0) {
          // Move back and clear previous.
          focusInput(index - 1);
          setDigit(index - 1, "");
        }
      } else if (e.key === "ArrowLeft" && index > 0) {
        e.preventDefault();
        focusInput(index - 1);
      } else if (e.key === "ArrowRight" && index < length - 1) {
        e.preventDefault();
        focusInput(index + 1);
      }
    },
    [value, length, focusInput, setDigit],
  );

  const handlePaste = useCallback(
    (e: ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
      if (pasted) {
        onChange(pasted);
        // Focus the box after the last pasted digit, or the last box.
        focusInput(Math.min(pasted.length, length - 1));
        if (pasted.length === length && onComplete) {
          onComplete(pasted);
        }
      }
    },
    [length, onChange, focusInput, onComplete],
  );

  const handleFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => {
      // Select existing content on focus for easy replacement.
      e.target.select();
    },
    [],
  );

  return (
    <div className="flex items-center justify-center gap-2.5" role="group" aria-label={`${length}-digit verification code`}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={value[i] ?? ""}
          onChange={(e) => handleInput(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          onPaste={handlePaste}
          onFocus={handleFocus}
          disabled={disabled}
          aria-label={`Digit ${i + 1} of ${length}`}
          className={`
            h-14 w-12 rounded-control border-2 bg-surface text-center text-xl font-semibold text-ink
            transition-all duration-150
            focus:outline-none focus:ring-2 focus:ring-pechay/20
            disabled:cursor-not-allowed disabled:opacity-50
            ${
              error
                ? "border-sili/40 focus:border-sili focus:ring-sili/15"
                : "border-rule focus:border-pechay"
            }
          `}
        />
      ))}
    </div>
  );
}