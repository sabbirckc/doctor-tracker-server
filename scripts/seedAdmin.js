import "dotenv/config";
import bcrypt from "bcryptjs";
import { connectDB, closeDB } from "../src/config/db.js";
import { getUserCollection, ensureUserIndexes } from "../src/models/User.js";

const DEFAULT_ADMIN = {
  name: "Admin User",
  email: "admin@doctortracker.com",
  password: "Admin@123",
  role: "admin",
};

async function seedAdmin() {
  try {
    await connectDB();
    await ensureUserIndexes();

    const users = getUserCollection();
    const existing = await users.findOne({ email: DEFAULT_ADMIN.email });

    if (existing) {
      console.log(`Admin already exists: ${DEFAULT_ADMIN.email}`);
    } else {
      const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, 10);
      await users.insertOne({
        name: DEFAULT_ADMIN.name,
        email: DEFAULT_ADMIN.email,
        password: hashedPassword,
        role: DEFAULT_ADMIN.role,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log(`Admin user created: ${DEFAULT_ADMIN.email}`);
    }
  } catch (error) {
    console.error("Failed to seed admin:", error.message);
    process.exitCode = 1;
  } finally {
    await closeDB();
  }
}

seedAdmin();
