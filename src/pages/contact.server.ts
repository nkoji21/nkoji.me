import { defineHead } from "void";

import { pageHead } from "@/lib/seo";

export const head = defineHead(() =>
  pageHead({
    title: "Contact",
    description: "お仕事のご相談・お問い合わせはこちらから。",
    path: "/contact",
  }),
);
