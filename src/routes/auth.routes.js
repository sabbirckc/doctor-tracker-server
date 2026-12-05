import { Router } from "express";
import { login, logout, getMe } from "../controllers/auth.controller.js";
import { validate } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { loginSchema } from "../validators/auth.validator.js";

const router = Router();

router.post("/login", validate({ body: loginSchema }), login);
router.post("/logout", logout);
router.get("/me", requireAuth, requireAdmin, getMe);

export default router;
