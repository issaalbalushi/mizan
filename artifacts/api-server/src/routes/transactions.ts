import express, { Router, type IRouter } from "express";
import { eq, and, desc, count } from "drizzle-orm";
import { db, transactionsTable, accountsTable, categoriesTable } from "@workspace/db";
import {
  CreateTransactionBody,
  UpdateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  DeleteTransactionParams,
  GetTransactionsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/transactions", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const query = GetTransactionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { categoryId, accountId, type, page, limit } = query.data;
  const pageSize = limit ?? 20;
  const pageIndex = page ?? 0;
  const offset = pageIndex * pageSize;

  const conditions = [eq(transactionsTable.userId, userId)];
  if (categoryId != null) conditions.push(eq(transactionsTable.categoryId, categoryId));
  if (accountId != null) conditions.push(eq(transactionsTable.accountId, accountId));
  if (type != null) conditions.push(eq(transactionsTable.type, type));

  const whereClause = and(...conditions);

  const [totalResult, rows] = await Promise.all([
    db.select({ total: count() }).from(transactionsTable).where(whereClause),
    db
      .select({
        transaction: transactionsTable,
        account: accountsTable,
        category: categoriesTable,
      })
      .from(transactionsTable)
      .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
      .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
      .where(whereClause)
      .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
      .limit(pageSize)
      .offset(offset),
  ]);

  const items = rows.map(({ transaction, account, category }) => ({
    ...transaction,
    amount: parseFloat(transaction.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  }));

  res.json({ items, total: Number(totalResult[0].total), page: pageIndex, limit: pageSize });
});

router.post("/transactions", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;

  const [ownerAccount] = await db.select().from(accountsTable)
    .where(and(eq(accountsTable.id, data.accountId), eq(accountsTable.userId, userId)));
  if (!ownerAccount) {
    res.status(403).json({ error: "Account not found or access denied" });
    return;
  }

  const [tx] = await db.insert(transactionsTable).values({
    userId,
    accountId: data.accountId,
    categoryId: data.categoryId,
    type: data.type,
    amount: String(data.amount),
    description: data.description,
    descriptionAr: data.descriptionAr,
    date: data.date instanceof Date ? data.date.toISOString().split("T")[0] : data.date,
  }).returning();

  const [account] = await db.select().from(accountsTable).where(eq(accountsTable.id, tx.accountId));
  const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, tx.categoryId));

  res.status(201).json({
    ...tx,
    amount: parseFloat(tx.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  });
});

router.get("/transactions/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = GetTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select({
      transaction: transactionsTable,
      account: accountsTable,
      category: categoriesTable,
    })
    .from(transactionsTable)
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(and(eq(transactionsTable.id, params.data.id), eq(transactionsTable.userId, userId)));

  if (!row) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  const { transaction, account, category } = row;
  res.json({
    ...transaction,
    amount: parseFloat(transaction.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  });
});

router.put("/transactions/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = UpdateTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;

  const [ownerAccount] = await db.select().from(accountsTable)
    .where(and(eq(accountsTable.id, data.accountId), eq(accountsTable.userId, userId)));
  if (!ownerAccount) {
    res.status(403).json({ error: "Account not found or access denied" });
    return;
  }

  const [tx] = await db.update(transactionsTable).set({
    accountId: data.accountId,
    categoryId: data.categoryId,
    type: data.type,
    amount: String(data.amount),
    description: data.description,
    descriptionAr: data.descriptionAr,
    date: data.date instanceof Date ? data.date.toISOString().split("T")[0] : data.date,
  }).where(and(eq(transactionsTable.id, params.data.id), eq(transactionsTable.userId, userId))).returning();

  if (!tx) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  const [account] = await db.select().from(accountsTable).where(eq(accountsTable.id, tx.accountId));
  const [category] = await db.select().from(categoriesTable).where(eq(categoriesTable.id, tx.categoryId));

  res.json({
    ...tx,
    amount: parseFloat(tx.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  });
});

router.delete("/transactions/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = DeleteTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(transactionsTable)
    .where(and(eq(transactionsTable.id, params.data.id), eq(transactionsTable.userId, userId)));
  res.sendStatus(204);
});

function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

router.post("/transactions/import", requireAuth, express.text({ type: ["text/csv", "text/plain", "application/octet-stream"] }), async (req, res): Promise<void> => {
  const userId = req.userId;
  const accountId = parseInt(String(req.query["accountId"] ?? ""), 10);
  if (!accountId || isNaN(accountId)) {
    res.status(400).json({ error: "accountId query parameter is required" });
    return;
  }

  const [account] = await db.select().from(accountsTable)
    .where(and(eq(accountsTable.id, accountId), eq(accountsTable.userId, userId)));
  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }

  const csvText: string = typeof req.body === "string" ? req.body : "";
  const lines = csvText.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) {
    res.status(400).json({ error: "CSV must have a header row and at least one data row" });
    return;
  }

  const headers = parseCsvRow(lines[0]).map(h => h.toLowerCase().replace(/\s+/g, ""));
  const colIndex = (names: string[]) => names.map(n => headers.indexOf(n)).find(i => i >= 0) ?? -1;

  const dateIdx = colIndex(["date", "تاريخ"]);
  const descIdx = colIndex(["description", "memo", "note", "details", "وصف"]);
  const amountIdx = colIndex(["amount", "مبلغ"]);
  const typeIdx = colIndex(["type", "نوع"]);
  const categoryIdx = colIndex(["category", "فئة"]);

  if (dateIdx === -1 || amountIdx === -1) {
    res.status(400).json({ error: "CSV must have at least 'date' and 'amount' columns" });
    return;
  }

  const allCategories = await db.select().from(categoriesTable);
  const findCategory = (name: string) => {
    const lower = name.toLowerCase();
    return allCategories.find(c => c.name.toLowerCase() === lower || c.nameAr === name);
  };
  const defaultCategory = allCategories.find(c => c.name === "Other") ?? allCategories[0];

  const imported: typeof transactionsTable.$inferInsert[] = [];
  const errors: string[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    if (cols.every(c => !c)) continue;

    const rawAmount = parseFloat((cols[amountIdx] ?? "0").replace(/[^0-9.\-]/g, ""));
    if (isNaN(rawAmount)) {
      errors.push(`Row ${i + 1}: invalid amount "${cols[amountIdx]}"`);
      continue;
    }

    const amount = Math.abs(rawAmount);
    const rawType = typeIdx >= 0 ? (cols[typeIdx] ?? "").toLowerCase() : "";
    const type = rawType === "income" || rawType === "دخل" ? "income" : rawType === "expense" || rawType === "مصروف" ? "expense" : rawAmount >= 0 ? "income" : "expense";

    const rawDate = cols[dateIdx] ?? "";
    const parsedDate = new Date(rawDate);
    const dateStr = isNaN(parsedDate.getTime()) ? new Date().toISOString().split("T")[0] : parsedDate.toISOString().split("T")[0];

    const description = descIdx >= 0 ? (cols[descIdx] ?? `Import row ${i}`) : `Import row ${i}`;
    const categoryName = categoryIdx >= 0 ? (cols[categoryIdx] ?? "") : "";
    const category = (categoryName ? findCategory(categoryName) : null) ?? defaultCategory;

    imported.push({
      userId,
      accountId,
      categoryId: category?.id ?? defaultCategory?.id ?? allCategories[0]!.id,
      type: type as "income" | "expense",
      amount: String(amount),
      description,
      date: dateStr,
    });
  }

  if (imported.length === 0) {
    res.status(400).json({ error: "No valid rows to import", details: errors });
    return;
  }

  await db.insert(transactionsTable).values(imported);
  res.json({ imported: imported.length, skipped: errors.length, errors: errors.slice(0, 10) });
});

export default router;
