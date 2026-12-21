import {
  isRouteErrorResponse,
  Link,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Route } from "./+types/root";
import "./app.css";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/Toast";
import { KitaLogo } from "./components/KitaLogo";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const links: Route.LinksFunction = () => [
  { rel: "icon", type: "image/svg+xml", href: "/kita-logo.svg" },
  { rel: "apple-touch-icon", href: "/kita-logo.svg" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600..800&family=IBM+Plex+Sans:wght@400;500;600&display=swap",
  },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta
          name="description"
          content="KITA — income and expense tracker for the school garden (GPP) at President Carlos P. Garcia Memorial High School."
        />
        <title>KITA · Gulayan ng Paaralan</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <Outlet />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let message = "Something went wrong";
  let details = "An unexpected error occurred. Please try again.";
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
    if (error.status === 404) {
      message = "Page not found";
      details = "The page you're looking for doesn't exist or has moved.";
    } else {
      message = `Error ${error.status}`;
      details = error.statusText || details;
    }
  } else if (import.meta.env.DEV && error && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-5 py-16 text-ink">
      <div className="w-full max-w-lg rounded-sheet border border-rule bg-surface p-6 text-center sm:p-10">
        <KitaLogo size={52} className="mx-auto" />
        <h1 className="mt-5 font-display text-page font-bold tracking-[-0.025em]">
          {message}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[15px] leading-relaxed text-ink-soft">
          {details}
        </p>
        {stack && (
          <pre className="mt-5 w-full overflow-x-auto rounded-control border border-rule bg-paper p-4 text-left text-xs leading-relaxed text-ink-soft">
            <code>{stack}</code>
          </pre>
        )}
        <Link
          to="/welcome"
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-control bg-pechay px-5 text-sm font-semibold text-white transition-colors hover:bg-pechay-dark"
        >
          Back to KITA
        </Link>
      </div>
    </main>
  );
}
