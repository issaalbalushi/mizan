import { Router, type IRouter } from "express";
import { db, zakatRecordsTable } from "@workspace/db";
import { CalculateZakatBody, SaveZakatRecordBody } from "@workspace/api-zod";
import { desc, eq } from "drizzle-orm";
import { getLiveGoldPrice } from "../lib/goldPrice";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();
const ZAKAT_RATE = 0.025;

const GCC_USD_PEGS: Record<string, number> = {
  SAR: 3.75, AED: 3.6725, KWD: 0.3067, BHD: 0.376, QAR: 3.64, OMR: 0.3845,
};

async function getNisabInCurrency(currency: string): Promise<number> {
  const priceData = await getLiveGoldPrice();
  const sarNisab = priceData.nisabByCurrency["SAR"] ?? 21925;
  if (currency === "SAR") return sarNisab;
  const usdNisab = sarNisab / GCC_USD_PEGS.SAR;
  return Math.round(usdNisab * (GCC_USD_PEGS[currency] ?? GCC_USD_PEGS.SAR));
}

router.get("/zakat/gold-price", async (_req, res): Promise<void> => {
  const data = await getLiveGoldPrice();
  res.json(data);
});

router.post("/zakat/calculate", requireAuth, async (req, res): Promise<void> => {
  const parsed = CalculateZakatBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const input = parsed.data;
  const currency = input.currency ?? "SAR";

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

  const nisabThreshold = await getNisabInCurrency(currency);
  const nisabType = "gold" as const;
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
    currency,
    breakdown: { gold, silver, cash, receivables, tradeGoods, investments, otherAssets },
  };

  res.json(result);
});

router.get("/zakat/records", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const records = await db.select().from(zakatRecordsTable)
    .where(eq(zakatRecordsTable.userId, userId))
    .orderBy(desc(zakatRecordsTable.createdAt));
  res.json(records);
});

router.post("/zakat/records", requireAuth, async (req, res): Promise<void> => {
  const userId = req.userId;
  const parsed = SaveZakatRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [record] = await db.insert(zakatRecordsTable).values({
    userId,
    zakatYear: data.zakatYear,
    inputs: data.inputs,
    result: data.result,
    notes: data.notes,
  }).returning();
  res.status(201).json(record);
});

export default router;
