import { Router } from "express";
import {
  getPatientFilters,
  listPatients,
  updatePatient,
  deletePatient,
} from "../controllers/patient.controller.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  listPatientsQuerySchema,
  updatePatientSchema,
} from "../validators/patient.validator.js";

const router = Router();

// All patient routes require authenticated admin
router.use(requireAuth, requireAdmin);

router.get("/filters", getPatientFilters);
router.get("/", validate({ query: listPatientsQuerySchema }), listPatients);
router.patch("/:id", validate({ body: updatePatientSchema }), updatePatient);
router.delete("/:id", deletePatient);

export default router;
