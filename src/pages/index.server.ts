import { defineHead } from "void";

import { pageHead } from "@/lib/seo";

export const head = defineHead(() => pageHead({ path: "/" }));
