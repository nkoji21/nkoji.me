"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function LeaveReset() {
  const pathname = usePathname();

  // biome-ignore lint/correctness/useExhaustiveDependencies: 遷移の検知が目的
  useEffect(() => {
    delete document.documentElement.dataset.leaving;
  }, [pathname]);

  useEffect(() => {
    const clear = () => {
      delete document.documentElement.dataset.leaving;
    };
    window.addEventListener("pageshow", clear);
    document.addEventListener("visibilitychange", clear);
    return () => {
      window.removeEventListener("pageshow", clear);
      document.removeEventListener("visibilitychange", clear);
    };
  }, []);

  return null;
}
