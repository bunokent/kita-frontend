import { useEffect, useState } from "react";

/**
 * Tracks the browser's network status. `navigator.onLine` is the source of
 * truth; the online/offline events fire when the device joins or leaves a
 * network. Re-reading on focus keeps the leaf honest after sleep or a quick
 * network switch.
 */
export function useOnlineStatus(): boolean {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    const sync = () => setOnline(navigator.onLine);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return online;
}
