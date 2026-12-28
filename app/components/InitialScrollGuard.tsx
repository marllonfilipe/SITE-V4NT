"use client";

import { useLayoutEffect } from "react";

export function InitialScrollGuard() {
  useLayoutEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    const hash = window.location.hash;
    const isStaleAcademyHash =
      window.location.pathname === "/" &&
      (hash.startsWith("#academy-") || Boolean(document.querySelector(".academy-page-embedded :target")));

    if (isStaleAcademyHash) {
      window.location.hash = "inicio";
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    } else if (hash) {
      return () => {
        window.history.scrollRestoration = previousRestoration;
      };
    }

    const resetScroll = () => window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    const frame = window.requestAnimationFrame(resetScroll);
    const timeout = window.setTimeout(resetScroll, 0);
    resetScroll();

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      window.history.scrollRestoration = previousRestoration;
    };
  }, []);

  return null;
}
