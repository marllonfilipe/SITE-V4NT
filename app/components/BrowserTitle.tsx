"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function BrowserTitle() {
  const pathname = usePathname();

  useEffect(() => {
    document.title = pathname === "/academy/login" ? "VANT Academy | Login" : "VANT";
  }, [pathname]);

  return null;
}
