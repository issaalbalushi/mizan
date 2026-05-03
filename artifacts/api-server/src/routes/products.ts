import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, halalProductsTable } from "@workspace/db";
import { GetHalalProductsQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/products", requireAuth, async (req, res): Promise<void> => {
  const query = GetHalalProductsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let dbQuery = db.select().from(halalProductsTable).where(eq(halalProductsTable.isActive, true));

  const products = await dbQuery.orderBy(halalProductsTable.id);

  const filtered = query.data.type
    ? products.filter((p) => p.type === query.data.type)
    : products;

  const mapped = filtered.map((p) => ({
    ...p,
    minimumInvestment: p.minimumInvestment ? parseFloat(p.minimumInvestment) : null,
  }));

  res.json(mapped);
});

export default router;
