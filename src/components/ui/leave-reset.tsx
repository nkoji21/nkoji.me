import { useRouter } from "@void/react";
import { useEffect } from "react";

export function LeaveReset() {
  const { pathname } = useRouter().url;
  useEffect(() => {
    delete document.documentElement.dataset.leaving;
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- 遷移の検知が目的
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
