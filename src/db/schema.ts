import { integer, primaryKey, sqliteTable, text } from "void/schema-d1";

export const likes = sqliteTable("likes", {
  slug: text("slug").primaryKey(),
  count: integer("count").notNull().default(0),
});

export const views = sqliteTable("views", {
  slug: text("slug").primaryKey(),
  count: integer("count").notNull().default(0),
});

export const comments = sqliteTable(
  "comments",
  {
    slug: text("slug").notNull(),
    number: integer("number").notNull(),
    authorId: text("author_id").notNull(),
    body: text("body"),
    createdAt: integer("created_at").notNull(),
  },
  (table) => [primaryKey({ columns: [table.slug, table.number] })],
);
