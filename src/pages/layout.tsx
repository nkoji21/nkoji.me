import type { ReactNode } from "react";
import { preload } from "react-dom";
import fontUrls from "virtual:font-urls";

import { Analytics } from "@/components/layout/analytics";
import { HeaderBar } from "@/components/layout/header-bar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { RouteAnnouncer } from "@/components/layout/route-announcer";
import { SiteHeader } from "@/components/layout/site-header";
import { LeaveReset } from "@/components/ui/leave-reset";

import "virtual:fonts.css";
import "@/styles/fonts.css";
import "@/styles/globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  for (const url of fontUrls) {
    preload(url, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <HeaderBar>
        <SiteHeader />
      </HeaderBar>
      <main className="flex flex-1 flex-col pb-28 md:pb-16">{children}</main>
      <Analytics />
      <RouteAnnouncer />
      <LeaveReset />
      <MobileNav />
    </div>
  );
}
