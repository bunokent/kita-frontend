import axios, { AxiosError } from "axios";

// One shared axios instance. Token in memory is just localStorage here, because
// the app is a client-only SPA; on any 401 we clear it and go to /login.
export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5081/api";

const TOKEN_KEY = "kita_token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Storage unavailable (private mode); the token lives for this page load only.
  }
}

export const api = axios.create({ baseURL: API_URL });

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? "";
    if (error.response?.status === 401 && !url.includes("/auth/login")) {
      setToken(null);
      window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

/** Field-level messages from a ProblemDetails response, e.g. { amount: "Amount must be 0 or more." } */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { errors?: Record<string, string[]> } | undefined;
    if (data?.errors) {
      return Object.fromEntries(
        Object.entries(data.errors).map(([key, messages]) => [key, messages[0] ?? ""]),
      );
    }
  }
  return {};
}

/** Plain-language fallback when the API gives no field message. */
export function errorMessage(error: unknown, fallback = "Could not save. Check your internet connection and try again."): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { title?: string; detail?: string } | undefined;
    if (data?.title && error.response!.status !== 400) {
      return data.title;
    }
  }
  return fallback;
}
