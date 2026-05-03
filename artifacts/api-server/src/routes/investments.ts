import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, investmentsTable } from "@workspace/db";
import {
  CreateInvestmentBody,
  UpdateInvestmentBody,
  UpdateInvestmentParams,
  DeleteInvestmentParams,
  GetInvestmentParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

function mapInvestment(inv: typeof investmentsTable.$inferSelect) {
  const qty = parseFloat(inv.quantity);
  const purchase = parseFloat(inv.purchasePrice);
  const current = parseFloat(inv.currentPrice);
  const totalValue = qty * current;
  const gainLoss = (current - purchase) * qty;
  const gainLossPercent = purchase > 0 ? ((current - purchase) / purchase) * 100 : 0;
  return {
    ...inv,
    quantity: qty,
    purchasePrice: purchase,
    currentPrice: current,
    totalValue,
    gainLoss,
    gainLossPercent,
  };
}

router.get("/investments", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const investments = await db.select().from(investmentsTable)
    .where(eq(investmentsTable.userId, userId))
    .orderBy(investmentsTable.createdAt);
  res.json(investments.map(mapInvestment));
});

router.get("/investments/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = GetInvestmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [inv] = await db.select().from(investmentsTable)
    .where(and(eq(investmentsTable.id, params.data.id), eq(investmentsTable.userId, userId)));
  if (!inv) {
    res.status(404).json({ error: "Investment not found" });
    return;
  }
  res.json(mapInvestment(inv));
});

router.post("/investments", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const parsed = CreateInvestmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [inv] = await db.insert(investmentsTable).values({
    userId,
    name: data.name,
    nameAr: data.nameAr ?? "",
    type: data.type,
    quantity: String(data.quantity),
    purchasePrice: String(data.purchasePrice),
    currentPrice: String(data.currentPrice),
    currency: data.currency ?? "SAR",
    institution: data.institution,
    notes: data.notes,
  }).returning();
  res.status(201).json(mapInvestment(inv));
});

router.put("/investments/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = UpdateInvestmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateInvestmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [inv] = await db.update(investmentsTable).set({
    name: data.name,
    nameAr: data.nameAr ?? "",
    type: data.type,
    quantity: String(data.quantity),
    purchasePrice: String(data.purchasePrice),
    currentPrice: String(data.currentPrice),
    currency: data.currency ?? "SAR",
    institution: data.institution,
    notes: data.notes,
  }).where(and(eq(investmentsTable.id, params.data.id), eq(investmentsTable.userId, userId))).returning();
  if (!inv) {
    res.status(404).json({ error: "Investment not found" });
    return;
  }
  res.json(mapInvestment(inv));
});

router.delete("/investments/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const params = DeleteInvestmentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [inv] = await db.select().from(investmentsTable)
    .where(and(eq(investmentsTable.id, params.data.id), eq(investmentsTable.userId, userId)));
  if (!inv) {
    res.status(404).json({ error: "Investment not found" });
    return;
  }
  await db.delete(investmentsTable).where(eq(investmentsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
