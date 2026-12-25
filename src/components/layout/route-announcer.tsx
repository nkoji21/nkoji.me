import { useRouter } from "@void/react";
import { useEffect, useRef, useState } from "react";

export function RouteAnnouncer() {
  const { pathname } = useRouter().url;
  const previousPathname = useRef(pathname);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    setAnnouncement(document.title);
  }, [pathname]);

  return (
    <p aria-live="assertive" className="sr-only">
      {announcement}
    </p>
  );
}
