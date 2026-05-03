import { db, accountsTable, transactionsTable, investmentsTable } from "@workspace/db";
import { logger } from "../lib/logger";

export async function seedSampleData() {
  try {
    const existing = await db.select().from(accountsTable).limit(1);
    if (existing.length > 0) {
      logger.info("Sample data already seeded, skipping");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const [mainAccount] = await db.insert(accountsTable).values({
      name: "Main Current Account",
      nameAr: "الحساب الجاري الرئيسي",
      type: "current",
      currency: "SAR",
      balance: "42500.00",
      institution: "Al Rajhi Bank",
    }).returning();

    const [savingsAccount] = await db.insert(accountsTable).values({
      name: "Savings Account",
      nameAr: "حساب التوفير",
      type: "savings",
      currency: "SAR",
      balance: "85000.00",
      institution: "Alinma Bank",
    }).returning();

    await db.insert(transactionsTable).values([
      {
        accountId: mainAccount.id,
        categoryId: 11, // Income
        type: "income",
        amount: "18000.00",
        description: "Monthly Salary",
        descriptionAr: "الراتب الشهري",
        date: lastMonth,
      },
      {
        accountId: mainAccount.id,
        categoryId: 1, // Necessities
        type: "expense",
        amount: "2200.00",
        description: "Apartment Rent",
        descriptionAr: "إيجار الشقة",
        date: lastMonth,
      },
      {
        accountId: mainAccount.id,
        categoryId: 2, // Food
        type: "expense",
        amount: "650.00",
        description: "Groceries & Dining",
        descriptionAr: "مشتريات ومطاعم",
        date: today,
      },
      {
        accountId: mainAccount.id,
        categoryId: 6, // Sadaqah
        type: "expense",
        amount: "500.00",
        description: "Monthly Charity",
        descriptionAr: "الصدقة الشهرية",
        date: today,
      },
      {
        accountId: mainAccount.id,
        categoryId: 3, // Education
        type: "expense",
        amount: "1200.00",
        description: "Online Courses",
        descriptionAr: "دورات تعليمية",
        date: today,
      },
    ]);

    await db.insert(investmentsTable).values([
      {
        name: "Saudi Government Sukuk",
        nameAr: "الصكوك الحكومية السعودية",
        type: "sukuk",
        quantity: "5",
        purchasePrice: "10000.00",
        currentPrice: "10350.00",
        currency: "SAR",
        institution: "Saudi Capital Market Authority",
      },
      {
        name: "Physical Gold",
        nameAr: "الذهب المادي",
        type: "gold",
        quantity: "50",
        purchasePrice: "280.00",
        currentPrice: "305.00",
        currency: "SAR",
        institution: "SABB",
        notes: "50 grams allocated gold",
      },
    ]);

    logger.info("Sample data seeded successfully");
  } catch (err) {
    logger.error({ err }, "Failed to seed sample data");
  }
}
