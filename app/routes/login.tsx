import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../lib/auth";
import { errorMessage } from "../lib/api";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";

export default function LoginPage() {
  const { username, ready, login } = useAuth();
  const navigate = useNavigate();

  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-ink-soft">Loading…</p>
      </main>
    );
  }

  if (username) {
    return <Navigate to="/app" replace />;
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(user, password);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(
        errorMessage(err, "Could not sign in. Check your username and password."),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm border border-rule bg-surface p-6">
        <h1 className="font-display text-page font-bold">Kita</h1>
        <p className="mt-1 mb-6 text-step-0 text-ink-soft">
          GPP income and expense tracker
        </p>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <Field label="Username" htmlFor="username">
            <Input
              id="username"
              value={user}
              onChange={(event) => setUser(event.target.value)}
              autoComplete="username"
              required
            />
          </Field>

          <Field label="Password" htmlFor="password">
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>

          {error && (
            <p role="alert" className="text-step-0 text-sili">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}
