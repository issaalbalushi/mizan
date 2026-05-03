import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, accountsTable, transactionsTable } from "@workspace/db";
import {
  CreateAccountBody,
  UpdateAccountBody,
  GetAccountParams,
  UpdateAccountParams,
  DeleteAccountParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/accounts", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const accounts = await db.select().from(accountsTable)
    .where(eq(accountsTable.userId, userId))
    .orderBy(accountsTable.createdAt);
  const mapped = accounts.map((a) => ({
    ...a,
    balance: parseFloat(a.balance),
  }));
  res.json(mapped);
});

router.post("/accounts", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const parsed = CreateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [account] = await db.insert(accountsTable).values({
    userId,
    name: data.name,
    nameAr: data.nameAr ?? "",
    type: data.type,
    currency: data.currency ?? "SAR",
    balance: String(data.balance ?? 0),
    institution: data.institution,
    notes: data.notes,
  }).returning();
  res.status(201).json({ ...account, balance: parseFloat(account.balance) });
});

router.get("/accounts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = GetAccountParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [account] = await db.select().from(accountsTable)
    .where(and(eq(accountsTable.id, params.data.id), eq(accountsTable.userId, userId)));
  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }
  res.json({ ...account, balance: parseFloat(account.balance) });
});

router.put("/accounts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = UpdateAccountParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateAccountBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [account] = await db.update(accountsTable).set({
    name: data.name,
    nameAr: data.nameAr ?? "",
    type: data.type,
    currency: data.currency ?? "SAR",
    balance: String(data.balance ?? 0),
    institution: data.institution,
    notes: data.notes,
  }).where(and(eq(accountsTable.id, params.data.id), eq(accountsTable.userId, userId))).returning();
  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }
  res.json({ ...account, balance: parseFloat(account.balance) });
});

router.delete("/accounts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = DeleteAccountParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [account] = await db.select().from(accountsTable)
    .where(and(eq(accountsTable.id, params.data.id), eq(accountsTable.userId, userId)));
  if (!account) {
    res.status(404).json({ error: "Account not found" });
    return;
  }
  await db.delete(transactionsTable).where(eq(transactionsTable.accountId, params.data.id));
  await db.delete(accountsTable).where(eq(accountsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
