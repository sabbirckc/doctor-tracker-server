import { Router } from "express";
import { getDashboardStats } from "../controllers/dashboard.controller.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { dashboardStatsQuerySchema } from "../validators/dashboard.validator.js";

const router = Router();

router.use(requireAuth, requireAdmin);
router.get(
  "/stats",
  validate({ query: dashboardStatsQuerySchema }),
  getDashboardStats
);

export default router;
