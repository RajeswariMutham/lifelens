"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((reg) => {
        console.log("[LifeLens SW] Registered, scope:", reg.scope);

        // Check for updates whenever the page gains focus
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") reg.update();
        });
      })
      .catch((err) => {
        // Non-fatal — app still works without the service worker
        console.warn("[LifeLens SW] Registration failed:", err);
      });
  }, []);

  return null;
}
