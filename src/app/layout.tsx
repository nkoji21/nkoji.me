import type { Metadata } from "next";
import { M_PLUS_1, Titan_One } from "next/font/google";
import { HeaderBar } from "@/components/layout/header-bar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { LeaveReset } from "@/components/ui/leave-reset";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const mplus = M_PLUS_1({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mplus",
});

const titanOne = Titan_One({
  weight: "400",
  subsets: ["latin"],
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
  // metadataBase からの相対解決。各ページで上書きすれば個別の正規 URL になる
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
  // OGP はアイコンそのものなので正方形。X では小さいサムネイルと
  // テキストが並ぶ summary で出したい（既定の large_image だと余白が出る）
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
    // フォント変数は html に置く。Tailwind の preflight が html で参照するため
    <html lang="ja" className={`${mplus.variable} ${titanOne.variable}`}>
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
