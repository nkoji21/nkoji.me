import { defineHead } from "void";

import { pageHead } from "@/lib/seo";

export const head = defineHead(() =>
  pageHead({
    title: "About",
    description:
      "デザインが好きなソフトウェアエンジニア。Webを中心にプロダクトをつくっています。",
    path: "/about",
  }),
);
