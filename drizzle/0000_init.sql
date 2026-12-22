-- Skema awal Nano Tool+ (sama dengan lib/schema.ts).
-- Sudah diterapkan ke database nano_tool_plus; berkas ini untuk reproduksi.

CREATE TABLE IF NOT EXISTS "feedback" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" varchar(120),
  "email" varchar(320),
  "message" text NOT NULL,
  "page" varchar(64),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "feedback_created_at_idx" ON "feedback" USING btree ("created_at");

CREATE TABLE IF NOT EXISTS "tool_events" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(64) NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "tool_events_slug_idx" ON "tool_events" USING btree ("slug");
