import { Router, type IRouter } from "express";
import { db, zakatRecordsTable } from "@workspace/db";
import { CalculateZakatBody, SaveZakatRecordBody } from "@workspace/api-zod";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

// Nisab: gold standard — 85g × current gold price (SAR ~258/g) ≈ SAR 21,925
// This is the standard used by most contemporary scholars and Islamic finance institutions
const NISAB_GOLD_GRAMS = 85;
const GOLD_PRICE_SAR_PER_GRAM = 258;        // approximate current SAR market rate
const NISAB_GOLD_SAR = NISAB_GOLD_GRAMS * GOLD_PRICE_SAR_PER_GRAM; // ≈ 21,925 SAR
const ZAKAT_RATE = 0.025;

router.post("/zakat/calculate", async (req, res): Promise<void> => {
  const parsed = CalculateZakatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;

  const gold = input.gold ?? 0;
  const silver = input.silver ?? 0;
  const cash = input.cash ?? 0;
  const receivables = input.receivables ?? 0;
  const tradeGoods = input.tradeGoods ?? 0;
  const investments = input.investments ?? 0;
  const otherAssets = input.otherAssets ?? 0;
  const liabilities = input.liabilities ?? 0;

  const totalZakatableAssets = gold + silver + cash + receivables + tradeGoods + investments + otherAssets;
  const netZakatableWealth = Math.max(0, totalZakatableAssets - liabilities);

  // Use gold nisab (85g × current gold price), the standard used by most Islamic finance institutions
  const nisabType = "gold" as const;
  const nisabThreshold = NISAB_GOLD_SAR;
  const isAboveNisab = netZakatableWealth >= nisabThreshold;
  const zakatDue = isAboveNisab ? netZakatableWealth * ZAKAT_RATE : 0;

  const result = {
    totalZakatableAssets,
    totalLiabilities: liabilities,
    netZakatableWealth,
    nisabThreshold,
    nisabType,
    isAboveNisab,
    zakatDue,
    zakatRate: ZAKAT_RATE,
    currency: input.currency ?? "SAR",
    breakdown: {
      gold,
      silver,
      cash,
      receivables,
      tradeGoods,
      investments,
      otherAssets,
    },
  };

  res.json(result);
});

router.get("/zakat/records", async (_req, res): Promise<void> => {
  const records = await db.select().from(zakatRecordsTable).orderBy(desc(zakatRecordsTable.createdAt));
  res.json(records);
});

router.post("/zakat/records", async (req, res): Promise<void> => {
  const parsed = SaveZakatRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [record] = await db.insert(zakatRecordsTable).values({
    zakatYear: data.zakatYear,
    inputs: data.inputs,
    result: data.result,
    notes: data.notes,
  }).returning();
  res.status(201).json(record);
});

export default router;
