import mongoose from "mongoose";

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing in .env");
  }

  await mongoose.connect(uri, {
    dbName: "doctor-tracker",
  });

  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}
