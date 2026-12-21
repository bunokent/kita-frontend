import { useEffect, useState } from "react";

const INTERNET_CHECK_URL = "https://connectivitycheck.gstatic.com/generate_204";
const CHECK_INTERVAL_MS = 15_000;
const CHECK_TIMEOUT_MS = 4_000;

/**
 * Checks actual internet reachability rather than trusting `navigator.onLine`,
 * which can remain true when Wi-Fi is connected to a network without internet.
 * Browser events provide a quick offline transition; a lightweight no-cors
 * probe and periodic retry keep the indicator current after network changes.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    let disposed = false;
    let activeProbe: AbortController | null = null;

    async function checkInternet() {
      if (disposed || activeProbe) return;
      if (!navigator.onLine) {
        setOnline(false);
        return;
      }

      const controller = new AbortController();
      activeProbe = controller;
      const timeout = window.setTimeout(
        () => controller.abort(),
        CHECK_TIMEOUT_MS,
      );

      try {
        await fetch(INTERNET_CHECK_URL, {
          method: "GET",
          mode: "no-cors",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!disposed && activeProbe === controller) setOnline(true);
      } catch {
        if (!disposed && activeProbe === controller) setOnline(false);
      } finally {
        window.clearTimeout(timeout);
        if (activeProbe === controller) activeProbe = null;
      }
    }

    function onOffline() {
      const probe = activeProbe;
      activeProbe = null;
      probe?.abort();
      setOnline(false);
    }

    function syncWhenVisible() {
      if (document.visibilityState === "visible") void checkInternet();
    }

    window.addEventListener("online", checkInternet);
    window.addEventListener("offline", onOffline);
    window.addEventListener("focus", syncWhenVisible);
    document.addEventListener("visibilitychange", syncWhenVisible);
    const interval = window.setInterval(checkInternet, CHECK_INTERVAL_MS);
    void checkInternet();

    return () => {
      disposed = true;
      activeProbe?.abort();
      window.clearInterval(interval);
      window.removeEventListener("online", checkInternet);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("focus", syncWhenVisible);
      document.removeEventListener("visibilitychange", syncWhenVisible);
    };
  }, []);

  return online;
}
