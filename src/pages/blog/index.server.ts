import { defineHead } from "void";

import { pageHead } from "@/lib/seo";

export const head = defineHead(() =>
  pageHead({
    title: "Blog",
    description: "つくったものや学んだことの記録。",
    path: "/blog",
  }),
);
