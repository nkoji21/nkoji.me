import { integer, sqliteTable, text } from "void/schema-d1";

export const likes = sqliteTable("likes", {
  slug: text("slug").primaryKey(),
  count: integer("count").notNull().default(0),
});
