import { z } from "zod";

import type { ResponsiveImage } from "../images";

const dateString = z
  .union([z.iso.date(), z.date()])
  .transform((v) => (typeof v === "string" ? v : v.toISOString().slice(0, 10)));

export const frontmatterSchema = z.object({
  title: z.string().min(1),
  date: dateString,
  updated: dateString.optional(),
  topic: z.string().min(1),
  draft: z.boolean().default(false),
  image: z.string().optional(),
  description: z.string().min(1).optional(),
});

export type Frontmatter = z.infer<typeof frontmatterSchema>;

export type PostMeta = Omit<Frontmatter, "image"> & {
  image?: ResponsiveImage;
  slug: string;
  readingMinutes: number;
};
