import { pgTable, serial, text, timestamp, varchar, index } from "drizzle-orm/pg-core";

/** Pesan dari form feedback di halaman Info. */
export const feedback = pgTable(
  "feedback",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 120 }),
    email: varchar("email", { length: 320 }),
    message: text("message").notNull(),
    page: varchar("page", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("feedback_created_at_idx").on(t.createdAt)],
);

/** Penghitung pemakaian tool; dipakai untuk bagian "Terakhir dipakai". */
export const toolEvents = pgTable(
  "tool_events",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("tool_events_slug_idx").on(t.slug)],
);

export type Feedback = typeof feedback.$inferSelect;
export type NewFeedback = typeof feedback.$inferInsert;
