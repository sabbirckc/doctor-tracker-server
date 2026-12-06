import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { connectDB, isDBConnected } from "./config/db.js";
import { ensureUserIndexes } from "./models/User.js";
import { ensureDoctorIndexes } from "./models/Doctor.js";
import { ensurePatientIndexes } from "./models/Patient.js";
import { notFound, errorHandler } from "./middlewares/errorHandler.js";
import authRoutes from "./routes/auth.routes.js";
import doctorRoutes from "./routes/doctor.routes.js";
import patientRoutes from "./routes/patient.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";

const app = express();

const CLIENT_URL = process.env.CLIENT_URL;

if (!CLIENT_URL) {
  throw new Error("CLIENT_URL is missing in .env");
}

app.use(helmet());
app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

let indexesPromise = null;

async function ensureDatabaseReady(req, res, next) {
  try {
    await connectDB();
    if (!indexesPromise) {
      indexesPromise = Promise.all([
        ensureUserIndexes(),
        ensureDoctorIndexes(),
        ensurePatientIndexes(),
      ]).catch((err) => {
        indexesPromise = null;
        throw err;
      });
    }
    await indexesPromise;
    next();
  } catch (error) {
    next(error);
  }
}

app.use(ensureDatabaseReady);

// Health check routes
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Doctor Tracker API is running",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server is healthy",
    database: isDBConnected() ? "connected" : "disconnected",
  });
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/dashboard", dashboardRoutes);

// 404 & centralized error handling
app.use(notFound);
app.use(errorHandler);

export default app;
