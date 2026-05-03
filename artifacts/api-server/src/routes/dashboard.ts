import { Router, type IRouter } from "express";
import { eq, and, gte, lte, desc, sql } from "drizzle-orm";
import { db, accountsTable, transactionsTable, investmentsTable, categoriesTable } from "@workspace/db";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

const NISAB_GOLD_SAR = 85 * 258;
const ZAKAT_RATE = 0.025;

router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split("T")[0];
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  const [accounts, investments, monthlyTxs, recentRows] = await Promise.all([
    db.select().from(accountsTable).where(eq(accountsTable.userId, userId)),
    db.select().from(investmentsTable).where(eq(investmentsTable.userId, userId)),
    db.select().from(transactionsTable).where(
      and(
        eq(transactionsTable.userId, userId),
        gte(transactionsTable.date, startOfMonth),
        lte(transactionsTable.date, endOfMonth)
      )
    ),
    db.select({
      transaction: transactionsTable,
      account: accountsTable,
      category: categoriesTable,
    })
      .from(transactionsTable)
      .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(eq(transactionsTable.userId, userId))
      .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
      .limit(5),
  ]);

  const netWorth = accounts.reduce((sum, a) => sum + parseFloat(a.balance), 0);
  const totalInvestments = investments.reduce((sum, i) => {
    return sum + parseFloat(i.quantity) * parseFloat(i.currentPrice);
  }, 0);

  const monthlyIncome = monthlyTxs
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const monthlyExpenses = monthlyTxs
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + parseFloat(t.amount), 0);

  const totalWealth = netWorth + totalInvestments;
  const zakatDue = totalWealth >= NISAB_GOLD_SAR ? totalWealth * ZAKAT_RATE : 0;

  const categories = await db.select().from(categoriesTable);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const spendingMap = new Map<number, number>();
  for (const tx of monthlyTxs) {
    if (tx.type === "expense") {
      const existing = spendingMap.get(tx.categoryId) ?? 0;
      spendingMap.set(tx.categoryId, existing + parseFloat(tx.amount));
    }
  }

  const spendingByCategory = Array.from(spendingMap.entries()).map(([catId, amount]) => {
    const cat = categoryMap.get(catId);
    return {
      categoryId: catId,
      categoryName: cat?.name ?? "Other",
      categoryNameAr: cat?.nameAr ?? "",
      amount,
      color: cat?.color ?? "#6B7280",
    };
  });

  const recentTransactions = recentRows.map(({ transaction, account, category }) => ({
    ...transaction,
    amount: parseFloat(transaction.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  }));

  res.json({
    netWorth,
    totalInvestments,
    monthlyIncome,
    monthlyExpenses,
    zakatDue,
    recentTransactions,
    spendingByCategory,
  });
});

router.get("/dashboard/monthly-trends", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1).toISOString().split("T")[0];
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split("T")[0];

  const arMonths = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];

  const rows = await db
    .select({
      yearMonth: sql<string>`to_char(${transactionsTable.date}::date, 'YYYY-MM')`,
      type: transactionsTable.type,
      total: sql<number>`sum(${transactionsTable.amount}::numeric)`,
    })
    .from(transactionsTable)
    .where(and(
      eq(transactionsTable.userId, userId),
      gte(transactionsTable.date, sixMonthsAgo),
      lte(transactionsTable.date, endOfMonth)
    ))
    .groupBy(sql`to_char(${transactionsTable.date}::date, 'YYYY-MM')`, transactionsTable.type);

  const byMonth = new Map<string, { income: number; expenses: number }>();
  for (const row of rows) {
    const entry = byMonth.get(row.yearMonth) ?? { income: 0, expenses: 0 };
    if (row.type === "income") entry.income = Number(row.total);
    else if (row.type === "expense") entry.expenses = Number(row.total);
    byMonth.set(row.yearMonth, entry);
  }

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const data = byMonth.get(key) ?? { income: 0, expenses: 0 };
    months.push({
      month: d.toLocaleString("en-US", { month: "short", year: "numeric" }),
      monthAr: `${arMonths[d.getMonth()]} ${d.getFullYear()}`,
      ...data,
    });
  }

  res.json(months);
});

export default router;
