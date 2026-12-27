import { useEffect, useState } from "react";
import {
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router";
import {
  CalendarDays,
  Carrot,
  ChevronDown,
  Coins,
  FileSignature,
  FileText,
  LayoutDashboard,
  MoreHorizontal,
  Receipt,
  Settings,
  ShoppingBasket,
  Sprout,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "../lib/auth";
import { useOnlineStatus } from "../lib/online-status";
import { SchoolYearProvider, useSchoolYear } from "../lib/school-year";
import { KitaLogo } from "../components/KitaLogo";
import { SCHOOL_NAME } from "../components/PrintHeader";
import { ProfileMenu } from "../components/layout/ProfileMenu";
import { SidebarClock } from "../components/layout/SidebarClock";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone bottom bar; the rest live under "More". */
  bottom?: boolean;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Overview",
    items: [
      {
        to: "/app",
        label: "Dashboard",
        icon: LayoutDashboard,
        bottom: true,
      },
      { to: "/app/balance", label: "Balance", icon: Wallet },
    ],
  },
  {
    label: "Garden",
    items: [
      { to: "/app/sales", label: "Sales", icon: ShoppingBasket, bottom: true },
      { to: "/app/other-income", label: "Other income", icon: Coins },
      { to: "/app/expenses", label: "Expenses", icon: Receipt, bottom: true },
      { to: "/app/plantings", label: "Plantings", icon: Sprout, bottom: true },
      { to: "/app/vegetables", label: "Vegetables", icon: Carrot },
    ],
  },
  {
    label: "School",
    items: [
      { to: "/app/reports", label: "Reports", icon: FileText, bottom: true },
      { to: "/app/school-years", label: "School Year", icon: CalendarDays },
      { to: "/app/signatures", label: "Signatures", icon: FileSignature },
      { to: "/app/settings", label: "Settings", icon: Settings },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

/**
 * Protected layout: a deep-green ledger sidebar on desktop, a bottom bar and
 * More sheet on phones, the school year selector in the header.
 */
export default function LayoutRoute() {
  const { email, displayName, ready, logout } = useAuth();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);

  if (!ready) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-paper">
        <p className="text-sm text-ink-soft">Loading…</p>
      </main>
    );
  }

  if (!email) {
    return <Navigate to="/login" replace />;
  }

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <SchoolYearProvider>
      <Shell
        email={email}
        displayName={displayName}
        moreOpen={moreOpen}
        setMoreOpen={setMoreOpen}
        onLogout={handleLogout}
      />
    </SchoolYearProvider>
  );
}

interface ShellProps {
  email: string;
  displayName: string | null;
  moreOpen: boolean;
  setMoreOpen: (open: boolean) => void;
  onLogout: () => void;
}

function Shell({ email, displayName, moreOpen, setMoreOpen, onLogout }: ShellProps) {
  const { years, selectedId, setSelectedId } = useSchoolYear();
  const online = useOnlineStatus();
  const location = useLocation();

  const bottomItems = ALL_ITEMS.filter((item) => item.bottom);
  const moreItems = ALL_ITEMS.filter((item) => !item.bottom);
  const moreActive = moreItems.some((item) => item.to === location.pathname);

  useEffect(() => {
    setMoreOpen(false);
  }, [location.pathname, setMoreOpen]);

  useEffect(() => {
    if (!moreOpen) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMoreOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [moreOpen, setMoreOpen]);

  return (
    <div className="app-frame flex min-h-screen bg-paper md:pl-[252px]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col bg-pechay text-white md:flex">
        <div className="shrink-0 px-5 pb-3 pt-4">
          <NavLink to="/app" className="flex items-center gap-3">
            <KitaLogo size={36} tone="light" />
            <div>
              <p className="font-display text-[1.35rem] font-bold leading-none tracking-tight">
                KITA
              </p>
              <p className="mt-1 text-[11px] font-medium text-white/60">
                Gulayan ng Paaralan
              </p>
            </div>
          </NavLink>
        </div>

        <nav className="flex-1 overflow-hidden px-3 pb-3" aria-label="Main">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-3 last:mb-0">
              <p className="px-3 pb-1 text-[11px] font-medium text-white/45">
                {group.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/app"}
                    className={({ isActive }) =>
                      `flex min-h-10 items-center gap-3 rounded-control px-3 text-[15px] transition-colors ${
                        isActive
                          ? "bg-white font-semibold text-pechay"
                          : "text-white/80 hover:bg-white/10 hover:text-white"
                      }`
                    }
                  >
                    <item.icon size={19} aria-hidden="true" />
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/10 p-2.5">
          <SidebarClock />
        </div>
      </aside>

      <div className="app-frame flex min-h-screen w-full flex-col">
        {/* Header with the school year selector */}
        <header className="no-print sticky top-0 z-20 border-b border-rule/80 bg-paper/90 backdrop-blur">
          <div className="mx-auto flex h-16 w-full max-w-[1180px] items-center justify-between gap-3 px-4 md:px-8">
            <div className="min-w-0">
              <p className="hidden truncate text-sm font-medium text-ink-soft md:block">
                {SCHOOL_NAME}
              </p>
              <NavLink
                to="/app"
                className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-ink md:hidden"
              >
                <KitaLogo size={26} />
                KITA
              </NavLink>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <label className="flex shrink-0 items-center gap-2.5">
                <span className="hidden text-xs font-medium text-ink-soft min-[360px]:inline">
                  School year
                </span>
                <span className="relative">
                  <select
                    aria-label="School year"
                    value={selectedId ?? ""}
                    onChange={(event) => setSelectedId(Number(event.target.value))}
                    className="min-h-10 appearance-none rounded-control border border-rule bg-surface pl-3 pr-8 text-sm font-medium text-ink transition-colors focus:border-pechay focus:outline-none focus:ring-2 focus:ring-pechay/15"
                  >
                    {years.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={15}
                    aria-hidden="true"
                    className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-soft"
                  />
                </span>
              </label>
              <ProfileMenu
                email={email}
                displayName={displayName}
                online={online}
                onLogout={onLogout}
              />
            </div>
          </div>
        </header>

        <main className="app-main mx-auto w-full max-w-[1180px] flex-1 px-4 pb-28 pt-5 md:px-8 md:pb-12 md:pt-8">
          <Outlet />
        </main>
      </div>

      {/* Phone bottom bar */}
      <nav
        className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-rule bg-surface/95 backdrop-blur md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Main"
      >
        {bottomItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/app"}
            className={({ isActive }) =>
              `flex min-h-16 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap px-0 text-[9.5px] transition-colors min-[360px]:text-[10px] min-[400px]:text-[11px] ${
                isActive
                  ? "font-semibold text-pechay"
                  : "font-medium text-ink-soft hover:text-ink"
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
          aria-controls="mobile-more"
          className={`flex min-h-16 flex-1 flex-col items-center justify-center gap-1 whitespace-nowrap px-0 text-[9.5px] transition-colors min-[360px]:text-[10px] min-[400px]:text-[11px] ${
            moreOpen || moreActive
              ? "font-semibold text-pechay"
              : "font-medium text-ink-soft hover:text-ink"
          }`}
        >
          <MoreHorizontal size={20} aria-hidden="true" />
          More
        </button>
      </nav>

      {/* More sheet: Balance, Other income, Vegetables, School Year, Signatures, Settings */}
      {moreOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-ink/30 md:hidden"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-more"
            className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 rounded-sheet border border-rule bg-surface p-2 shadow-[0_20px_50px_rgba(31,42,33,0.2)] md:hidden"
          >
            <p className="px-3 pb-1.5 pt-1.5 text-xs font-medium text-ink-soft">
              More
            </p>
            {moreItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-h-11 items-center gap-3 rounded-control px-3 text-[15px] transition-colors ${
                    isActive
                      ? "bg-pechay-tint font-semibold text-pechay"
                      : "text-ink hover:bg-paper"
                  }`
                }
              >
                <item.icon size={19} aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
