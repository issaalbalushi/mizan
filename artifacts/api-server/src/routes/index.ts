import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import accountsRouter from "./accounts";
import categoriesRouter from "./categories";
import transactionsRouter from "./transactions";
import investmentsRouter from "./investments";
import zakatRouter from "./zakat";
import productsRouter from "./products";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(accountsRouter);
router.use(categoriesRouter);
router.use(transactionsRouter);
router.use(investmentsRouter);
router.use(zakatRouter);
router.use(productsRouter);

export default router;
