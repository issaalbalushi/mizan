import { pgTable, serial, text, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const halalProductsTable = pgTable("halal_products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nameAr: text("name_ar").notNull().default(""),
  type: text("type").notNull(), // bank | sukuk | etf | gold | real_estate | other
  description: text("description").notNull(),
  descriptionAr: text("description_ar").notNull().default(""),
  country: text("country").notNull(),
  currency: text("currency"),
  minimumInvestment: numeric("minimum_investment", { precision: 18, scale: 2 }),
  expectedReturn: text("expected_return"),
  shariahCertified: boolean("shariah_certified").notNull().default(true),
  certifyingBody: text("certifying_body"),
  link: text("link"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertHalalProductSchema = createInsertSchema(halalProductsTable).omit({ id: true, createdAt: true });
export type InsertHalalProduct = z.infer<typeof insertHalalProductSchema>;
export type HalalProduct = typeof halalProductsTable.$inferSelect;
