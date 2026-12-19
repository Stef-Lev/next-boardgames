"use client";

import { useEffect } from "react";

export default function OfflineSupport() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
      console.error("Offline support could not be enabled.", error);
    });

    function handleOfflineNavigation(event: MouseEvent) {
      if (navigator.onLine || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") ||
        (anchor.target && anchor.target !== "_self")) return;

      const url = new URL(anchor.href);
      if (url.origin !== window.location.origin) return;

      event.preventDefault();
      window.location.assign(url.href);
    }

    document.addEventListener("click", handleOfflineNavigation, true);
    return () => document.removeEventListener("click", handleOfflineNavigation, true);
  }, []);

  return null;
}
