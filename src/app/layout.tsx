import type { Metadata } from "next";
import localFont from "next/font/local";
import { HeaderBar } from "@/components/layout/header-bar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { LeaveReset } from "@/components/ui/leave-reset";
import "@fontsource-variable/m-plus-1/wght.css";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const titanOne = localFont({
  src: "../../node_modules/@fontsource/titan-one/files/titan-one-latin-400-normal.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-titan-one",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "nkoji",
    template: "%s / nkoji",
  },
  description: "Personal website of nkoji.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    url: "/",
    siteName: "nkoji",
    locale: "ja_JP",
    type: "website",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
  twitter: {
    card: "summary",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja" className={titanOne.variable}>
      <body className="flex min-h-dvh flex-col">
        <HeaderBar>
          <SiteHeader />
        </HeaderBar>
        <main className="flex flex-1 flex-col pb-28 md:pb-16">{children}</main>
        <LeaveReset />
        <MobileNav />
      </body>
    </html>
  );
}
