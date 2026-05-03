import { Router, type IRouter } from "express";
import { db, zakatRecordsTable } from "@workspace/db";
import { CalculateZakatBody, SaveZakatRecordBody } from "@workspace/api-zod";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

// Nisab based on silver (595g × ~2.5 SAR/g ≈ 1,487 SAR) is more common for cash
// Using gold nisab: 85g × current gold price. We fix gold at ~300 SAR/g → nisab ≈ 25,500 SAR
// We use both methods and default to the lower one (silver), as majority of scholars use silver for cash zakat
const NISAB_GOLD_SAR = 25500;   // 85g gold @ ~300 SAR/g
const NISAB_SILVER_SAR = 1487;  // 595g silver @ ~2.5 SAR/g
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

  // Use silver nisab (more inclusive, preferred by majority of scholars for cash/assets)
  const nisabType = "silver" as const;
  const nisabThreshold = NISAB_SILVER_SAR;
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
