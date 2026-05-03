import { pgTable, serial, text, numeric, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const investmentsTable = pgTable("investments", {
  id: serial("id").primaryKey(),
  userId: text("user_id"),
  name: text("name").notNull(),
  nameAr: text("name_ar").notNull().default(""),
  type: text("type").notNull(), // sukuk | etf | gold | real_estate | stocks | other
  quantity: numeric("quantity", { precision: 18, scale: 6 }).notNull(),
  purchasePrice: numeric("purchase_price", { precision: 18, scale: 2 }).notNull(),
  currentPrice: numeric("current_price", { precision: 18, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("SAR"),
  institution: text("institution"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index("investments_user_id_idx").on(table.userId),
]);

export const insertInvestmentSchema = createInsertSchema(investmentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertInvestment = z.infer<typeof insertInvestmentSchema>;
export type Investment = typeof investmentsTable.$inferSelect;
