import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, transactionsTable, accountsTable, categoriesTable } from "@workspace/db";
import {
  CreateTransactionBody,
  UpdateTransactionBody,
  GetTransactionParams,
  UpdateTransactionParams,
  DeleteTransactionParams,
  GetTransactionsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/transactions", async (req, res): Promise<void> => {
  const query = GetTransactionsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { categoryId, accountId, type, limit } = query.data;

  const conditions = [];
  if (categoryId != null) conditions.push(eq(transactionsTable.categoryId, categoryId));
  if (accountId != null) conditions.push(eq(transactionsTable.accountId, accountId));
  if (type != null) conditions.push(eq(transactionsTable.type, type));

  const rows = await db
    .select({
      transaction: transactionsTable,
      account: accountsTable,
      category: categoriesTable,
    })
    .from(transactionsTable)
    .leftJoin(accountsTable, eq(transactionsTable.accountId, accountsTable.id))
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(transactionsTable.date), desc(transactionsTable.createdAt))
    .limit(limit ?? 50);

  const mapped = rows.map(({ transaction, account, category }) => ({
    ...transaction,
    amount: parseFloat(transaction.amount),
    account: account ? { ...account, balance: parseFloat(account.balance) } : null,
    category,
  }));

  res.json(mapped);
});

router.post("/transactions", async (req, res): Promise<void> => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [tx] = await db.insert(transactionsTable).values({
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

router.get("/transactions/:id", async (req, res): Promise<void> => {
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
    .where(eq(transactionsTable.id, params.data.id));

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

router.put("/transactions/:id", async (req, res): Promise<void> => {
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
  const [tx] = await db.update(transactionsTable).set({
    accountId: data.accountId,
    categoryId: data.categoryId,
    type: data.type,
    amount: String(data.amount),
    description: data.description,
    descriptionAr: data.descriptionAr,
    date: data.date instanceof Date ? data.date.toISOString().split("T")[0] : data.date,
  }).where(eq(transactionsTable.id, params.data.id)).returning();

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

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const params = DeleteTransactionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(transactionsTable).where(eq(transactionsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
