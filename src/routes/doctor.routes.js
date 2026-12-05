import { Router } from "express";
import {
  createDoctor,
  getDoctorFilters,
  listDoctors,
  getDoctorById,
  getDoctorPatients,
  addPatientToDoctor,
  deleteDoctorPatient,
} from "../controllers/doctor.controller.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import {
  createDoctorSchema,
  listDoctorsQuerySchema,
  createDoctorPatientSchema,
  listDoctorPatientsQuerySchema,
} from "../validators/doctor.validator.js";

const router = Router();

// All doctor routes require authenticated admin
router.use(requireAuth, requireAdmin);

router.get("/filters", getDoctorFilters);
router.get("/", validate({ query: listDoctorsQuerySchema }), listDoctors);
router.post("/", validate({ body: createDoctorSchema }), createDoctor);
router.get("/:id", getDoctorById);
router.get(
  "/:id/patients",
  validate({ query: listDoctorPatientsQuerySchema }),
  getDoctorPatients
);
router.post(
  "/:id/patients",
  validate({ body: createDoctorPatientSchema }),
  addPatientToDoctor
);
router.delete("/:id/patients/:patientId", deleteDoctorPatient);

export default router;
