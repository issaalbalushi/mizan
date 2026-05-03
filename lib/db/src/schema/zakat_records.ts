import { pgTable, serial, text, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const zakatRecordsTable = pgTable("zakat_records", {
  id: serial("id").primaryKey(),
  zakatYear: text("zakat_year"),
  inputs: jsonb("inputs").notNull(),
  result: jsonb("result").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertZakatRecordSchema = createInsertSchema(zakatRecordsTable).omit({ id: true, createdAt: true });
export type InsertZakatRecord = z.infer<typeof insertZakatRecordSchema>;
export type ZakatRecord = typeof zakatRecordsTable.$inferSelect;
