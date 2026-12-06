import "dotenv/config";
import app from "./src/app.js";
import { connectDB } from "./src/config/db.js";
import { ensureUserIndexes } from "./src/models/User.js";
import { ensureDoctorIndexes } from "./src/models/Doctor.js";
import { ensurePatientIndexes } from "./src/models/Patient.js";

const PORT = process.env.PORT || 8000;

async function startServer() {
  try {
    await connectDB();
    await Promise.all([
      ensureUserIndexes(),
      ensureDoctorIndexes(),
      ensurePatientIndexes(),
    ]);
    console.log("MongoDB indexes ensured");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
