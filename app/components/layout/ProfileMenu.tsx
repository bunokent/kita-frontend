import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { ChevronDown, LogOut } from "lucide-react";
import { DriedLeafMark, FreshLeafMark, LeafBadge } from "./LeafMark";

interface ProfileMenuProps {
  username: string;
  displayName: string | null;
  online: boolean;
  onLogout: () => void;
}

/**
 * The account chip in the topbar. It carries the connection leaf on the avatar
 * and opens a small menu with the signed-in name, the online/offline reading,
 * and the single action that ends the session.
 */
export function ProfileMenu({ username, displayName, online, onLogout }: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const logoutRef = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const profileName = displayName?.trim() || username;
  const initial = profileName.trim().charAt(0).toUpperCase() || "K";

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    const frame = window.requestAnimationFrame(() => logoutRef.current?.focus());

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="profile-menu"
        aria-label={`Account menu for ${profileName}, ${online ? "online" : "offline"}`}
        data-connection={online ? "online" : "offline"}
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-10 items-center gap-2 rounded-full border border-transparent p-0.5 text-left transition-colors hover:bg-pechay-tint/50 sm:gap-2.5 sm:border sm:border-rule sm:bg-surface sm:py-1 sm:pl-1 sm:pr-2.5 sm:hover:border-pechay/25 sm:hover:bg-surface ${
          online
            ? "sm:border-rule"
            : "border-[#9a5f14] ring-2 ring-[#9a5f14]/30 sm:border-[#9a5f14]"
        } ${
          open
            ? online
              ? "sm:border-pechay/30 sm:bg-surface"
              : "border-[#9a5f14] ring-2 ring-[#9a5f14]/30 sm:border-[#9a5f14]"
            : ""
        }`}
      >
        <span className="relative inline-flex">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-kalabasa font-display text-[15px] font-bold leading-none text-ink shadow-[inset_0_-2px_0_rgba(31,42,33,0.14)]">
            {initial}
          </span>
          <LeafBadge
            online={online}
            className="absolute -bottom-0.5 -right-0.5 h-[17px] w-[17px]"
          />
        </span>
        <span className="hidden max-w-[8.5rem] truncate text-sm font-medium text-ink lg:block">
          {profileName}
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`hidden shrink-0 text-ink-soft transition-transform lg:block ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id="profile-menu"
          role="menu"
          aria-label="Account"
          className="absolute right-0 top-[calc(100%+0.55rem)] z-40 w-[20rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-sheet border border-rule bg-surface shadow-[0_22px_54px_rgba(31,42,33,0.2)]"
        >
          <div className="flex items-center gap-3 px-4 pb-3.5 pt-4">
            <span className="relative inline-flex">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-kalabasa font-display text-base font-bold leading-none text-ink shadow-[inset_0_-2px_0_rgba(31,42,33,0.14)]">
                {initial}
              </span>
              <LeafBadge
                online={online}
                className="absolute -bottom-0.5 -right-0.5 h-[19px] w-[19px]"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-[15px] font-semibold leading-tight text-ink">
                {profileName}
              </p>
              <p className="mt-0.5 truncate text-xs text-ink-soft">
                {displayName?.trim() && displayName.trim() !== username
                  ? `@${username}`
                  : "Signed in"}
              </p>
            </div>
          </div>

          <div
            data-connection={online ? "online" : "offline"}
            className={`mx-4 flex items-start gap-3 rounded-control border px-3 py-2.5 ${
              online
                ? "border-pechay/15 bg-pechay-tint/60"
                : "border-kalabasa/35 bg-kalabasa/10"
            }`}
          >
            <span
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white ${
                online ? "text-pechay" : "text-[#9a5f14]"
              }`}
            >
              {online ? (
                <FreshLeafMark className="h-[18px] w-[18px]" />
              ) : (
                <DriedLeafMark className="h-[18px] w-[18px]" />
              )}
            </span>
            <div className="min-w-0">
              <p
                className={`text-sm font-semibold leading-tight ${
                  online ? "text-pechay" : "text-[#8a5310]"
                }`}
              >
                {online ? "Online" : "Offline"}
              </p>
              <p className="mt-0.5 text-xs leading-snug text-ink-soft">
                {online
                  ? "Connected — changes save as you go."
                  : "No connection — changes can't be saved right now."}
              </p>
            </div>
          </div>

          <div className="mt-3 border-t border-rule p-1.5">
            <button
              ref={logoutRef}
              type="button"
              role="menuitem"
              onClick={onLogout}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-control px-3 text-sm font-medium text-sili transition-colors hover:bg-sili/5 focus-visible:bg-sili/5"
            >
              <LogOut size={17} aria-hidden="true" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
