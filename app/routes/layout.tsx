import { useState } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  useNavigate,
} from "react-router";
import {
  CalendarDays,
  Coins,
  FileText,
  Home,
  LogOut,
  MoreHorizontal,
  Receipt,
  Settings,
  ShoppingBasket,
  Sprout,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../lib/auth";
import { SchoolYearProvider, useSchoolYear } from "../lib/school-year";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone bottom bar; the rest live under "More". */
  bottom?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/app", label: "Home", icon: Home, bottom: true },
  { to: "/app/sales", label: "Sales", icon: ShoppingBasket, bottom: true },
  { to: "/app/other-income", label: "Other income", icon: Coins },
  { to: "/app/expenses", label: "Expenses", icon: Receipt, bottom: true },
  { to: "/app/plantings", label: "Plantings", icon: Sprout, bottom: true },
  { to: "/app/reports", label: "Reports", icon: FileText, bottom: true },
  { to: "/app/school-years", label: "School Year", icon: CalendarDays },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

/**
 * Protected layout: sidebar on desktop, bottom bar on phones, the school
 * year selector in the header, and the outlet for every screen.
 */
export default function LayoutRoute() {
  const { username, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-ink-soft">Loading…</p>
      </main>
    );
  }

  if (!username) {
    return <Navigate to="/login" replace />;
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <SchoolYearProvider>
      <Shell
        username={username}
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
        onLogout={handleLogout}
      />
    </SchoolYearProvider>
  );
}

interface ShellProps {
  username: string;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
  onLogout: () => void;
}

function Shell({ username, moreOpen, setMoreOpen, onLogout }: ShellProps) {
  const { years, selected, selectedId, setSelectedId } = useSchoolYear();

  const bottomItems = NAV_ITEMS.filter((item) => item.bottom);
  const moreItems = NAV_ITEMS.filter((item) => !item.bottom);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] flex-col bg-pechay text-white md:flex">
        <div className="px-4 pt-6 pb-4">
          <p className="font-display text-section font-bold">Kita</p>
          <p className="text-step-0 text-white/80">
            S.Y. {selected?.label ?? "…"}
          </p>
        </div>
        <nav className="flex-1" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 border-l-[3px] px-4 py-2 transition-colors ${
                  isActive
                    ? "border-white bg-white/10 font-medium"
                    : "border-transparent text-white/85 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <item.icon size={20} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-white/20 px-4 py-4">
          <p className="truncate text-step-0 text-white/80">{username}</p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 flex min-h-10 items-center gap-2 text-step-0 text-white/85 hover:text-white"
          >
            <LogOut size={16} aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      <div className="flex min-h-screen w-full flex-col md:ml-[220px]">
        {/* Header with the school year selector */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-rule bg-paper px-4 py-3 md:px-8">
          <p className="font-display text-title font-bold md:hidden">Kita</p>
          <label className="ml-auto flex items-center gap-2 text-step-0">
            <span className="text-ink-soft">School year</span>
            <select
              value={selectedId ?? ""}
              onChange={(event) => setSelectedId(Number(event.target.value))}
              className="min-h-10 rounded-sm border border-rule bg-surface px-2 text-body text-ink"
            >
              {years.map((year) => (
                <option key={year.id} value={year.id}>
                  {year.label}
                  {year.is_active ? " (active)" : ""}
                </option>
              ))}
            </select>
          </label>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 md:px-8 md:pt-8 md:pb-8">
          <Outlet />
        </main>

        {/* Phone bottom bar */}
        <nav
          className="fixed inset-x-0 bottom-0 z-30 flex border-t border-rule bg-surface md:hidden"
          aria-label="Main"
        >
          {bottomItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/app"}
              className={({ isActive }) =>
                `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-step-0 ${
                  isActive
                    ? "font-medium text-pechay"
                    : "text-ink-soft"
                }`
              }
            >
              <item.icon size={20} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(!moreOpen)}
            aria-expanded={moreOpen}
            className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 py-1 text-step-0 ${
              moreOpen ? "font-medium text-pechay" : "text-ink-soft"
            }`}
          >
            <MoreHorizontal size={20} aria-hidden="true" />
            More
          </button>
        </nav>

        {/* More panel: Other income, Settings, Log out */}
        {moreOpen && (
          <div className="fixed inset-x-0 bottom-14 z-30 border-t border-rule bg-surface px-4 py-3 md:hidden">
            {moreItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 ${
                    isActive ? "font-medium text-pechay" : "text-ink"
                  }`
                }
              >
                <item.icon size={20} aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
            <button
              type="button"
              onClick={() => {
                setMoreOpen(false);
                onLogout();
              }}
              className="flex min-h-11 w-full items-center gap-3 text-ink"
            >
              <LogOut size={20} aria-hidden="true" />
              Log out
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
